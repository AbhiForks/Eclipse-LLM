use std::{collections::HashMap, env, fs, path::Path};

/// Runtime configuration. Keys are server-side only — never shipped to the browser.
pub struct Config {
    pub gemini_key: Option<String>,
    pub news_key: Option<String>,
    pub port: u16,
}

fn placeholder(value: &str) -> bool {
    let lower = value.to_ascii_lowercase();
    value.is_empty()
        || lower.contains("your_")
        || lower.contains("example")
        || lower.contains("xxx")
        || lower.contains("placeholder")
}

/// Minimal .env loader so the gateway needs no dotenv dependency.
/// Looks in `server/.env` first, then the current directory.
fn load_dotenv() -> HashMap<String, String> {
    let mut vars = HashMap::new();
    for path in [Path::new("server/.env"), Path::new(".env")] {
        let Ok(contents) = fs::read_to_string(path) else {
            continue;
        };
        for line in contents.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            if let Some((key, value)) = line.split_once('=') {
                let value = value.trim().trim_matches('"').trim_matches('\'');
                vars.entry(key.trim().to_owned()).or_insert_with(|| value.to_owned());
            }
        }
    }
    vars
}

impl Config {
    pub fn from_env() -> Self {
        let file = load_dotenv();
        let get = |key: &str| env::var(key).ok().or_else(|| file.get(key).cloned());

        let key = |name: &str| get(name).filter(|v| !placeholder(v));
        let port = get("PORT")
            .and_then(|v| v.parse().ok())
            .unwrap_or(3001);

        Self {
            gemini_key: key("GEMINI_API_KEY"),
            news_key: key("NEWSAPI_KEY"),
            port,
        }
    }

    pub fn describe(&self) -> String {
        format!(
            "gemini={} news={} arxiv=always",
            if self.gemini_key.is_some() { "live" } else { "demo" },
            if self.news_key.is_some() { "live" } else { "demo" },
        )
    }
}
