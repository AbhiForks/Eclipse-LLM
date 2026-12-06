mod arxiv;
mod cache;
mod chat;
mod config;
mod models;
mod news;
mod state;
mod store;
mod util;

use std::{net::SocketAddr, sync::Arc};

use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use tower_http::{
    cors::{Any, CorsLayer},
    services::{ServeDir, ServeFile},
};

use crate::{
    arxiv::arxiv,
    cache::Cache,
    chat::chat,
    config::Config,
    models::Conversation,
    news::news,
    state::AppState,
    store::Store,
};

#[tokio::main]
async fn main() {
    let config = Config::from_env();
    let port = config.port;
    let description = config.describe();

    let state = AppState {
        config: Arc::new(config),
        cache: Arc::new(Cache::new()),
        store: Arc::new(Store::new("server/data/conversations.json").await),
        client: reqwest::Client::new(),
    };

    let api = Router::new()
        .route("/health", get(health))
        .route("/config", get(get_config))
        .route("/chat", post(chat))
        .route("/news", get(news))
        .route("/arxiv", get(arxiv))
        .route(
            "/conversations",
            get(list_conversations).post(create_conversation),
        )
        .route(
            "/conversations/{id}",
            get(get_conversation)
                .patch(update_conversation)
                .delete(delete_conversation),
        )
        .with_state(state.clone());

    // In production the same binary serves the built Vite app.
    let static_files = ServeDir::new("dist").not_found_service(ServeFile::new("dist/index.html"));
    let app = Router::new()
        .nest("/api", api)
        .fallback_service(static_files)
        .layer(
            CorsLayer::new()
                .allow_origin(Any)
                .allow_methods(Any)
                .allow_headers(Any),
        );

    let address = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(address)
        .await
        .expect("could not bind API port");
    println!("Eclipse API on http://{address}  [{description}]");
    axum::serve(listener, app).await.expect("server failed");
}

async fn health() -> Json<Value> {
    Json(json!({ "ok": true }))
}

async fn get_config(State(state): State<AppState>) -> Json<Value> {
    Json(json!({
        "demo": state.config.gemini_key.is_none(),
        "gemini": state.config.gemini_key.is_some(),
        "news": state.config.news_key.is_some(),
    }))
}

async fn list_conversations(State(state): State<AppState>) -> Json<Value> {
    Json(serde_json::to_value(state.store.list().await).unwrap_or_default())
}

async fn create_conversation(
    State(state): State<AppState>,
    Json(conversation): Json<Conversation>,
) -> Json<Value> {
    let mut conversation = conversation;
    if conversation.id.is_empty() {
        conversation.id = util::new_id();
    }
    let now = util::now_iso();
    if conversation.created_at.is_empty() {
        conversation.created_at = now.clone();
    }
    conversation.updated_at = now;
    Json(serde_json::to_value(state.store.upsert(conversation).await).unwrap_or_default())
}

async fn get_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Response {
    match state.store.get(&id).await {
        Some(conversation) => Json(conversation).into_response(),
        None => (
            StatusCode::NOT_FOUND,
            Json(json!({ "error": "conversation not found" })),
        )
            .into_response(),
    }
}

async fn update_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(mut conversation): Json<Conversation>,
) -> Response {
    if state.store.get(&id).await.is_none() {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({ "error": "conversation not found" })),
        )
            .into_response();
    }
    conversation.id = id;
    conversation.updated_at = util::now_iso();
    Json(state.store.upsert(conversation).await).into_response()
}

async fn delete_conversation(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> StatusCode {
    if state.store.delete(&id).await {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}
