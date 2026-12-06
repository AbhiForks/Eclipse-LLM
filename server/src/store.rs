use std::{collections::HashMap, path::PathBuf};

use serde_json::Value;
use tokio::sync::Mutex;

use crate::models::Conversation;

/// JSON-file conversation store. Zero native dependencies, atomic writes,
/// and a single async lock keep it simple and correct for a single-user app.
pub struct Store {
    path: PathBuf,
    conversations: Mutex<HashMap<String, Conversation>>,
}

impl Store {
    pub async fn new(path: impl Into<PathBuf>) -> Self {
        let path = path.into();
        let conversations = if let Ok(bytes) = tokio::fs::read(&path).await {
            serde_json::from_slice::<Vec<Conversation>>(&bytes)
                .unwrap_or_default()
                .into_iter()
                .map(|c| (c.id.clone(), c))
                .collect()
        } else {
            HashMap::new()
        };
        Self {
            path,
            conversations: Mutex::new(conversations),
        }
    }

    pub async fn list(&self) -> Vec<Conversation> {
        let mut items: Vec<_> = self.conversations.lock().await.values().cloned().collect();
        items.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        items
    }

    pub async fn get(&self, id: &str) -> Option<Conversation> {
        self.conversations.lock().await.get(id).cloned()
    }

    pub async fn upsert(&self, conversation: Conversation) -> Conversation {
        let mut data = self.conversations.lock().await;
        data.insert(conversation.id.clone(), conversation.clone());
        let values: Vec<&Conversation> = data.values().collect();
        self.persist(&values).await;
        conversation
    }

    pub async fn delete(&self, id: &str) -> bool {
        let mut data = self.conversations.lock().await;
        let removed = data.remove(id).is_some();
        if removed {
            let values: Vec<&Conversation> = data.values().collect();
            self.persist(&values).await;
        }
        removed
    }

    async fn persist(&self, values: &[&Conversation]) {
        let json = serde_json::to_vec_pretty(&Value::Array(
            values.iter().map(|c| serde_json::to_value(c).unwrap()).collect(),
        ))
        .unwrap_or_default();

        if let Some(parent) = self.path.parent() {
            let _ = tokio::fs::create_dir_all(parent).await;
        }
        let tmp = self.path.with_extension("tmp");
        if tokio::fs::write(&tmp, json).await.is_ok() {
            let _ = tokio::fs::rename(tmp, &self.path).await;
        }
    }
}
