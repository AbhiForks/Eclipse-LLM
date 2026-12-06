use std::time::Duration;

use axum::{extract::{Query, State}, Json};
use futures_util::stream::{self, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{models::NewsItem, state::AppState, util};

const PAGE_SIZE: usize = 10;
const HN: &str = "https://hacker-news.firebaseio.com/v0";

#[derive(Debug, Deserialize)]
pub struct NewsQuery {
    #[serde(default = "default_category")]
    pub category: String,
    #[serde(default = "default_page")]
    pub page: u32,
}

fn default_category() -> String {
    "tech".to_owned()
}

fn default_page() -> u32 {
    1
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsResponse {
    pub items: Vec<NewsItem>,
    pub has_more: bool,
}

pub async fn news(State(state): State<AppState>, Query(query): Query<NewsQuery>) -> Json<Value> {
    let page = query.page.max(1);
    let cache_key = format!("news:{}:{}", query.category, page);
    if let Some(cached) = state.cache.get(&cache_key).await {
        return Json(cached);
    }

    let response = if query.category == "tech" {
        fetch_hacker_news(&state, page).await
    } else {
        fetch_newsapi(&state, &query.category, page).await
    };

    let payload = serde_json::to_value(response).unwrap_or(Value::Null);
    let ttl = if query.category == "tech" {
        Duration::from_secs(60)
    } else {
        Duration::from_secs(300)
    };
    state.cache.set(&cache_key, ttl, payload.clone()).await;
    Json(payload)
}

async fn fetch_hacker_news(state: &AppState, page: u32) -> NewsResponse {
    let Ok(response) = state
        .client
        .get(format!("{HN}/topstories.json"))
        .send()
        .await
    else {
        return backup("tech");
    };
    let Ok(ids) = response.json::<Vec<u64>>().await else {
        return backup("tech");
    };

    let total = ids.len();
    let slice: Vec<u64> = ids
        .into_iter()
        .skip(((page - 1) as usize) * PAGE_SIZE)
        .take(PAGE_SIZE)
        .collect();

    let items = stream::iter(slice)
        .map(|id| {
            let client = state.client.clone();
            async move {
                let Ok(response) = client.get(format!("{HN}/item/{id}.json")).send().await else {
                    return None;
                };
                response.json::<Value>().await.ok()
            }
        })
        .buffer_unordered(PAGE_SIZE)
        .collect::<Vec<_>>()
        .await;

    let mut news = Vec::new();
    for value in items.into_iter().flatten() {
        let Some(title) = value.get("title").and_then(Value::as_str) else {
            continue;
        };
        let id = value.get("id").and_then(Value::as_u64).unwrap_or(0);
        let score = value.get("score").and_then(Value::as_u64).unwrap_or(0);
        let by = value.get("by").and_then(Value::as_str).unwrap_or("someone");
        let comments = value
            .get("descendants")
            .and_then(Value::as_u64)
            .unwrap_or(0);
        let time = value.get("time").and_then(Value::as_i64).unwrap_or(0);
        let url = value
            .get("url")
            .and_then(Value::as_str)
            .filter(|url| !url.is_empty())
            .map(str::to_owned)
            .unwrap_or_else(|| format!("https://news.ycombinator.com/item?id={id}"));

        news.push(NewsItem {
            id: format!("hn-{id}"),
            title: title.to_owned(),
            description: format!(
                "▲ {score} points · by {by} · {comments} comments — discuss on Hacker News"
            ),
            source: "Hacker News".to_owned(),
            author: Some(by.to_owned()),
            image_url: String::new(),
            date: util::relative_from_unix(time),
            category: "technology".to_owned(),
            url,
            comment_count: Some(comments),
        });
    }

    if news.is_empty() {
        return backup("tech");
    }
    NewsResponse {
        has_more: total > (page as usize) * PAGE_SIZE,
        items: news,
    }
}

async fn fetch_newsapi(state: &AppState, category: &str, page: u32) -> NewsResponse {
    let Some(key) = state.config.news_key.clone() else {
        return backup(category);
    };

    let category_param = match category {
        "tech" => "technology",
        "finance" => "business",
        "arts" => "entertainment",
        "sports" => "sports",
        _ => "",
    };
    let category_query = if category_param.is_empty() {
        String::new()
    } else {
        format!("&category={category_param}")
    };
    let url = format!(
        "https://newsapi.org/v2/top-headlines?apiKey={}&language=en&page={page}&pageSize={PAGE_SIZE}{category_query}",
        crate::chat::url_encode(&key)
    );

    let Ok(response) = state.client.get(url).send().await else {
        return backup(category);
    };
    let Ok(data) = response.json::<Value>().await else {
        return backup(category);
    };
    if data.get("status").and_then(Value::as_str) != Some("ok") {
        return backup(category);
    }

    let total = data
        .get("totalResults")
        .and_then(Value::as_u64)
        .unwrap_or_default();
    let mut items = Vec::new();
    if let Some(articles) = data.get("articles").and_then(Value::as_array) {
        for (index, article) in articles.iter().enumerate() {
            let title = article
                .get("title")
                .and_then(Value::as_str)
                .unwrap_or("Untitled story");
            let url = article
                .get("url")
                .and_then(Value::as_str)
                .filter(|url| !url.is_empty())
                .map(str::to_owned)
                .unwrap_or_else(|| google_news_url(category));
            items.push(NewsItem {
                id: format!("{category}-{page}-{index}"),
                title: title.to_owned(),
                description: article
                    .get("description")
                    .and_then(Value::as_str)
                    .unwrap_or("Open the source for the full story.")
                    .to_owned(),
                source: article
                    .get("source")
                    .and_then(|s| s.get("name"))
                    .and_then(Value::as_str)
                    .unwrap_or("Unknown source")
                    .to_owned(),
                author: article
                    .get("author")
                    .and_then(Value::as_str)
                    .map(str::to_owned),
                image_url: article
                    .get("urlToImage")
                    .and_then(Value::as_str)
                    .filter(|url| url.starts_with("https://"))
                    .map(str::to_owned)
                    .unwrap_or_default(),
                date: article
                    .get("publishedAt")
                    .and_then(Value::as_str)
                    .map(util::short_date)
                    .unwrap_or_else(|| "Recently".to_owned()),
                category: category_param.to_owned(),
                url,
                comment_count: None,
            });
        }
    }

    if items.is_empty() {
        return backup(category);
    }
    NewsResponse {
        has_more: (page as u64) * (PAGE_SIZE as u64) < total,
        items,
    }
}

fn google_news_url(category: &str) -> String {
    match category {
        "tech" | "for-you" => "https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB",
        "finance" => "https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB",
        "arts" => "https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNREpxYW5RU0FtVnVHZ0pWVXlnQVAB",
        "sports" => "https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp1ZEdvU0FtVnVHZ0pWVXlnQVAB",
        _ => "https://news.google.com/topstories",
    }
    .to_owned()
}

/// Used when no key is configured or an upstream call fails.
fn backup(category: &str) -> NewsResponse {
    let link = google_news_url(category);
    let mut items = vec![NewsItem {
        id: format!("{category}-offline-1"),
        title: "Live feed unavailable — open Google News".to_owned(),
        description: "The Rust gateway is running without a NewsAPI key. Hacker News stays live under the Hacker News tab; use this link for other categories.".to_owned(),
        source: "Eclipse".to_owned(),
        author: None,
        image_url: String::new(),
        date: "now".to_owned(),
        category: category.to_owned(),
        url: link.clone(),
        comment_count: None,
    }];

    if category == "tech" || category == "for-you" || category == "top" {
        items.push(NewsItem {
            id: "hn-offline-1".to_owned(),
            title: "Browse Hacker News front page".to_owned(),
            description: "Free, keyless, and cached by the Rust gateway.".to_owned(),
            source: "Hacker News".to_owned(),
            author: None,
            image_url: String::new(),
            date: "now".to_owned(),
            category: "technology".to_owned(),
            url: "https://news.ycombinator.com".to_owned(),
            comment_count: None,
        });
    }
    NewsResponse {
        has_more: false,
        items,
    }
}
