// SPDX-License-Identifier: AGPL-3.0-only
//! The PinBot HTTP server.
//!
//! Layout (see `docs/architecture/patterns.md`):
//! - [`config`]: settings read from the environment once, at start-up.
//! - [`state`]: [`AppState`], shared by every handler through axum's `State`.
//! - [`error`]: [`AppError`], the one error type handlers return.
//! - [`pins`]: the pins routes, their queries and the live feed.

pub mod config;
pub mod error;
pub mod pins;
pub mod state;

use axum::http::{HeaderValue, header};
use axum::{Json, Router, routing::get};
use pinbot_core::Health;
use tower_http::services::ServeDir;
use tower_http::set_header::SetResponseHeaderLayer;
use tower_http::trace::TraceLayer;

pub use config::Config;
pub use error::AppError;
pub use state::AppState;

/// Builds the application's router. Kept separate from `main` so tests can
/// call it without binding a port.
pub fn app(state: AppState, config: &Config) -> Router {
    Router::new()
        .route("/api/health", get(health))
        .merge(pins::routes())
        .nest_service("/widget", ServeDir::new(&config.widget_dir))
        .nest_service("/demo", ServeDir::new(&config.demo_dir))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

async fn health() -> Json<Health> {
    Json(Health::ok())
}
