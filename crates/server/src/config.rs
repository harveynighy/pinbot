// SPDX-License-Identifier: AGPL-3.0-only
//! Settings, read from environment variables once at start-up.

use std::path::PathBuf;

#[derive(Debug, Clone)]
pub struct Config {
    /// `DATABASE_URL`: the PostgreSQL connection string. Required.
    pub database_url: String,
    /// `PINBOT_PORT`, default 8080.
    pub port: u16,
    /// `PINBOT_WIDGET_DIR`: the built widget, served at `/widget/`.
    pub widget_dir: PathBuf,
    /// `PINBOT_DEMO_DIR`: the demo page, served at `/demo/`.
    pub demo_dir: PathBuf,
}

impl Config {
    /// Reads the settings from the environment.
    pub fn from_env() -> Result<Self, String> {
        Self::from_lookup(|name| std::env::var(name).ok())
    }

    /// Reads the settings through `get`, so tests needn't touch the real environment.
    pub fn from_lookup(get: impl Fn(&str) -> Option<String>) -> Result<Self, String> {
        let database_url = get("DATABASE_URL")
            .filter(|v| !v.is_empty())
            .ok_or("DATABASE_URL must be set, e.g. postgres://pinbot:pinbot@localhost/pinbot")?;
        let port = match get("PINBOT_PORT") {
            None => 8080,
            Some(p) => p
                .parse()
                .map_err(|_| format!("PINBOT_PORT must be a port number, not {p:?}"))?,
        };
        Ok(Self {
            database_url,
            port,
            widget_dir: get("PINBOT_WIDGET_DIR")
                .map_or_else(|| "web/widget/dist".into(), PathBuf::from),
            demo_dir: get("PINBOT_DEMO_DIR").map_or_else(|| "web/demo".into(), PathBuf::from),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn needs_a_database_url_and_has_defaults() {
        assert!(Config::from_lookup(|_| None).is_err());
        let config =
            Config::from_lookup(|n| (n == "DATABASE_URL").then(|| "postgres://x".into())).unwrap();
        assert_eq!(config.port, 8080);
        assert_eq!(config.widget_dir, PathBuf::from("web/widget/dist"));
    }

    #[test]
    fn rejects_a_bad_port() {
        let err = Config::from_lookup(|n| match n {
            "DATABASE_URL" => Some("postgres://x".into()),
            "PINBOT_PORT" => Some("eighty".into()),
            _ => None,
        })
        .unwrap_err();
        assert!(err.contains("PINBOT_PORT"));
    }
}
