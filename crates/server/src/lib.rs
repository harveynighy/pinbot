// SPDX-License-Identifier: AGPL-3.0-only
//! The PinBot HTTP server.

use axum::{Json, Router, routing::get};
use pinbot_core::Health;

/// Builds the application's router. Kept separate from `main` so tests can
/// call it without binding a port.
pub fn app() -> Router {
    Router::new().route("/api/health", get(health))
}

async fn health() -> Json<Health> {
    Json(Health::ok())
}
