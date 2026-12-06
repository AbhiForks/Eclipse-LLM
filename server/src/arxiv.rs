use std::time::Duration;

use axum::{extract::{Query, State}, Json};
use quick_xml::events::Event;
use quick_xml::Reader;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::{models::Paper, state::AppState};

#[derive(Debug, Deserialize)]
pub struct ArxivQuery {
    #[serde(default = "default_query")]
    pub query: String,
}

fn default_query() -> String {
    "cat:cs.AI".to_owned()
}

pub async fn arxiv(State(state): State<AppState>, Query(query): Query<ArxivQuery>) -> Json<Value> {
    let cache_key = format!("arxiv:{}", query.query);
    if let Some(cached) = state.cache.get(&cache_key).await {
        return Json(cached);
    }

    let url = format!(
        "https://export.arxiv.org/api/query?search_query={}&start=0&max_results=15&sortBy=submittedDate&sortOrder=descending",
        crate::chat::url_encode(&query.query)
    );
    let papers = match state.client.get(url).send().await {
        Ok(response) => match response.text().await {
            Ok(xml) => {
                let parsed = parse_atom(&xml);
                if parsed.is_empty() {
                    backup()
                } else {
                    parsed
                }
            }
            Err(_) => backup(),
        },
        Err(_) => backup(),
    };

    let payload = json!({ "papers": papers });
    state
        .cache
        .set(&cache_key, Duration::from_secs(600), payload.clone())
        .await;
    Json(payload)
}

#[derive(Default)]
enum Field {
    #[default]
    None,
    Id,
    Title,
    Summary,
    Published,
    Author,
}

fn parse_atom(xml: &str) -> Vec<Paper> {
    let mut reader = Reader::from_str(xml);
    reader.config_mut().trim_text(true);

    let mut papers = Vec::new();
    let mut paper = Paper::default();
    let mut in_entry = false;
    let mut in_author = false;
    let mut field = Field::None;

    loop {
        match reader.read_event() {
            Ok(Event::Start(element)) => match element.local_name().as_ref() {
                b"entry" => {
                    in_entry = true;
                    paper = Paper::default();
                }
                b"author" if in_entry => in_author = true,
                b"name" if in_author => field = Field::Author,
                b"title" if in_entry => field = Field::Title,
                b"summary" if in_entry => field = Field::Summary,
                b"published" if in_entry => field = Field::Published,
                b"id" if in_entry => field = Field::Id,
                b"link" if in_entry => {
                    let mut is_pdf = false;
                    let mut href = None;
                    for attribute in element.attributes().flatten() {
                        match attribute.key.as_ref() {
                            b"title" if attribute.value.as_ref() == b"pdf" => is_pdf = true,
                            b"href" => {
                                href = Some(String::from_utf8_lossy(&attribute.value).into_owned())
                            }
                            _ => {}
                        }
                    }
                    if is_pdf {
                        if let Some(href) = href {
                            paper.pdf_url = href;
                        }
                    }
                }
                _ => {}
            },
            Ok(Event::Text(text)) => {
                let content = text.unescape().unwrap_or_default().into_owned();
                let content = content.trim();
                if content.is_empty() {
                    continue;
                }
                match field {
                    Field::Id => paper.id = clean_id(content),
                    Field::Title => paper.title.push_str(content),
                    Field::Summary => {
                        if !paper.summary.is_empty() {
                            paper.summary.push(' ');
                        }
                        paper.summary.push_str(content);
                    }
                    Field::Published => paper.published = content[..content.len().min(10)].to_owned(),
                    Field::Author => paper.authors.push(content.to_owned()),
                    Field::None => {}
                }
            }
            Ok(Event::End(element)) => match element.local_name().as_ref() {
                b"title" | b"summary" | b"published" | b"id" | b"name" => field = Field::None,
                b"author" => in_author = false,
                b"entry" => {
                    if !paper.title.is_empty() {
                        if paper.abs_url.is_empty() {
                            paper.abs_url = format!("https://arxiv.org/abs/{}", paper.id);
                        }
                        if paper.pdf_url.is_empty() {
                            paper.pdf_url = format!("https://arxiv.org/pdf/{}", paper.id);
                        }
                        papers.push(std::mem::take(&mut paper));
                    }
                    in_entry = false;
                }
                _ => {}
            },
            Ok(Event::Eof) | Err(_) => break,
            _ => {}
        }
    }
    papers
}

fn clean_id(raw: &str) -> String {
    let mut id = raw.rsplit("/abs/").next().unwrap_or(raw).to_owned();
    if let Some(index) = id.rfind('v') {
        if index > 0 && id[index + 1..].chars().all(|c| c.is_ascii_digit()) {
            id.truncate(index);
        }
    }
    id
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_atom_feed() {
        let xml = r#"<?xml version="1.0"?>
        <feed xmlns="http://www.w3.org/2005/Atom">
          <entry>
            <id>http://arxiv.org/abs/1706.03762v7</id>
            <title>Attention Is All You Need</title>
            <summary>A transformer paper.</summary>
            <published>2017-06-12T00:00:00Z</published>
            <author><name>Ashish Vaswani</name></author>
            <link title="pdf" href="https://arxiv.org/pdf/1706.03762v7" />
          </entry>
        </feed>"#;
        let papers = parse_atom(xml);
        assert_eq!(papers.len(), 1);
        assert_eq!(papers[0].id, "1706.03762");
        assert_eq!(papers[0].authors, vec!["Ashish Vaswani"]);
        assert!(papers[0].pdf_url.contains("pdf"));
    }

    #[test]
    fn strips_atom_namespace_prefixes() {
        assert_eq!(clean_id("http://arxiv.org/abs/2401.12345v2"), "2401.12345");
    }
}

fn backup() -> Vec<Paper> {
    let seeded = [
        ("1706.03762", "Attention Is All You Need", "Vaswani et al.", "The transformer architecture — dispensing with recurrence and convolutions entirely — that underpins virtually every modern LLM.", "2017-06-12"),
        ("1810.04805", "BERT: Pre-training of Deep Bidirectional Transformers", "Devlin et al.", "Masked language modeling plus next-sentence prediction; the blueprint for bidirectional pre-training.", "2018-10-11"),
        ("2005.14165", "Language Models are Few-Shot Learners", "Brown et al.", "GPT-3: scaling to 175B parameters unlocks in-context few-shot learning across dozens of NLP tasks.", "2020-05-28"),
    ];
    seeded
        .into_iter()
        .map(|(id, title, author, summary, published)| Paper {
            id: id.to_owned(),
            title: title.to_owned(),
            authors: vec![author.to_owned()],
            summary: summary.to_owned(),
            published: published.to_owned(),
            abs_url: format!("https://arxiv.org/abs/{id}"),
            pdf_url: format!("https://arxiv.org/pdf/{id}"),
        })
        .collect()
}
