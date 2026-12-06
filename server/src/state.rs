use std::sync::Arc;

use crate::{cache::Cache, config::Config, store::Store};

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Config>,
    pub cache: Arc<Cache>,
    pub store: Arc<Store>,
    pub client: reqwest::Client,
}
