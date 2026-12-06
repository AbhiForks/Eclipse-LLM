use std::{convert::Infallible, time::Duration};

use axum::{
    extract::State,
    response::sse::{Event, Sse},
    Json,
};
use futures_util::StreamExt;
use serde_json::{json, Value};
use tokio::sync::mpsc;
use tokio_stream::wrappers::UnboundedReceiverStream;

use crate::{models::ChatRequest, state::AppState};

type ChatStream = Sse<UnboundedReceiverStream<Result<Event, Infallible>>>;

/// POST /api/chat — Server-Sent Events with real Gemini streaming when a key
/// is configured, and a chunked offline demo response otherwise.
pub async fn chat(State(state): State<AppState>, Json(req): Json<ChatRequest>) -> ChatStream {
    let (tx, rx) = mpsc::unbounded_channel();
    let key = state.config.gemini_key.clone();
    let message = req.message.clone();
    let history = req.history.clone();
    let client = state.client.clone();

    tokio::spawn(async move {
        let mut full = String::new();
        let mut live = false;

        if let Some(key) = key {
            let contents: Vec<Value> = history
                .iter()
                .rev()
                .take(12)
                .rev()
                .map(|m| {
                    json!({
                        "role": if m.role == "user" { "user" } else { "model" },
                        "parts": [{ "text": m.content }],
                    })
                })
                .chain(std::iter::once(json!({
                    "role": "user",
                    "parts": [{ "text": message }],
                })))
                .collect();

            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse&key={}",
                url_encode(&key)
            );

            if let Ok(response) = client
                .post(&url)
                .json(&json!({ "contents": contents }))
                .send()
                .await
            {
                if response.status().is_success() {
                    live = true;
                    let mut bytes = response.bytes_stream();
                    let mut buffer = String::new();
                    while let Some(chunk) = bytes.next().await {
                        let Ok(chunk) = chunk else {
                            live = false;
                            break;
                        };
                        buffer.push_str(&String::from_utf8_lossy(&chunk));
                        while let Some(index) = buffer.find("\n\n") {
                            let line = buffer[..index].to_string();
                            buffer = buffer[index + 2..].to_string();
                            let Some(data) = line.strip_prefix("data:") else {
                                continue;
                            };
                            let Ok(value) = serde_json::from_str::<Value>(data.trim()) else {
                                continue;
                            };
                            if let Some(text) = extract_text(&value) {
                                if !text.is_empty() {
                                    full.push_str(&text);
                                    let _ = tx.send(Ok(Event::default().data(
                                        json!({ "delta": text }).to_string(),
                                    )));
                                }
                            }
                        }
                    }
                }
            }
        }

        if !live || full.is_empty() {
            full.clear();
            for chunk in chunked(&mock_reply(&message)) {
                full.push_str(&chunk);
                let _ = tx.send(Ok(Event::default().data(json!({ "delta": chunk }).to_string())));
                tokio::time::sleep(Duration::from_millis(18)).await;
            }
        }

        let _ = tx.send(Ok(Event::default().data(
            json!({ "text": full }).to_string(),
        )));
        let _ = tx.send(Ok(Event::default().data("[DONE]")));
    });

    Sse::new(UnboundedReceiverStream::new(rx))
}

pub(crate) fn url_encode(value: &str) -> String {
    value
        .bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

fn extract_text(value: &Value) -> Option<String> {
    value
        .get("candidates")?
        .as_array()?
        .first()?
        .get("content")?
        .get("parts")?
        .as_array()?
        .iter()
        .filter_map(|part| part.get("text").and_then(Value::as_str))
        .collect::<String>()
        .into()
}

/// Offline responder — deliberately transparent about demo mode.
fn mock_reply(message: &str) -> String {
    let lower = message.to_ascii_lowercase();
    if lower.contains("who are you") {
        "I'm Eclipse, an AI assistant built by Abhilash. I'm answering from the offline demo responder right now — set GEMINI_API_KEY on the Rust gateway for live answers.".to_owned()
    } else if lower.contains("hello") || lower.contains("hi") {
        "👋 Hello! I'm Eclipse. This reply came from the built-in offline demo responder. Add a Gemini key to the Rust gateway to chat live.".to_owned()
    } else if lower.contains("help") {
        "I can explain topics, draft text, brainstorm ideas, and reason through problems. This session is in offline demo mode; configure GEMINI_API_KEY on the Rust gateway to unlock live Gemini answers.".to_owned()
    } else {
        format!(
            "You said: “{}”\n\nI'm Eclipse's offline demo responder. The Rust gateway is running without a Gemini key, so I can't answer live yet. Set GEMINI_API_KEY in server/.env and restart it to enable real streaming responses.",
            message.trim()
        )
    }
}

fn chunked(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut current = String::new();
    for word in text.split_inclusive(' ') {
        current.push_str(word);
        if current.chars().count() >= 4 {
            out.push(std::mem::take(&mut current));
        }
    }
    if !current.is_empty() {
        out.push(current);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn chunks_preserve_text() {
        let source = "Hello from the Rust gateway. Streaming works!";
        assert_eq!(chunked(source).concat(), source);
    }

    #[test]
    fn keys_are_url_encoded() {
        assert_eq!(url_encode("a b+c"), "a%20b%2Bc");
    }

    #[test]
    fn mock_reply_is_transparent() {
        assert!(mock_reply("hello").contains("offline"));
        assert!(mock_reply("tell me about stars").contains("You said"));
    }
}
