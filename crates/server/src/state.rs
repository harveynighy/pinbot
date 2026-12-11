// SPDX-License-Identifier: AGPL-3.0-only
//! State shared by every request.

use pinbot_core::Pin;
use sqlx::PgPool;
use tokio::sync::broadcast;

/// Cheap to clone: each field is a handle.
#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    /// New pins from any server instance, fed by the database's
    /// `LISTEN pins_created` (see [`crate::pins::live::listen`]).
    pub new_pins: broadcast::Sender<Pin>,
}

impl AppState {
    #[must_use]
    pub fn new(db: PgPool) -> Self {
        // A slow WebSocket client that falls this far behind misses pins and
        // is told to reload (see `pins::live`).
        let (new_pins, _) = broadcast::channel(256);
        Self { db, new_pins }
    }
}
