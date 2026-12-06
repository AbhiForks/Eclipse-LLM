use std::{collections::HashMap, time::{Duration, Instant}};

use serde_json::Value;
use tokio::sync::Mutex;

/// Small in-process TTL cache — avoids hammering HN, NewsAPI and arXiv.
pub struct Cache {
    entries: Mutex<HashMap<String, (Instant, Value)>>,
}

impl Cache {
    pub fn new() -> Self {
        Self {
            entries: Mutex::new(HashMap::new()),
        }
    }

    pub async fn get(&self, key: &str) -> Option<Value> {
        let entries = self.entries.lock().await;
        entries.get(key).and_then(|(expires, value)| {
            if *expires > Instant::now() {
                Some(value.clone())
            } else {
                None
            }
        })
    }

    pub async fn set(&self, key: &str, ttl: Duration, value: Value) {
        let mut entries = self.entries.lock().await;
        if entries.len() > 64 {
            let now = Instant::now();
            entries.retain(|_, (expires, _)| *expires > now);
        }
        entries.insert(key.to_owned(), (Instant::now() + ttl, value));
    }
}
