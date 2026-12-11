// SPDX-License-Identifier: AGPL-3.0-only
//! The live feed: new pins pushed to open pages over a WebSocket.
//!
//! `create` sends the new pin's id with `pg_notify`. One [`listen`] task per
//! server process turns those notifications into [`Pin`]s on the
//! [`AppState::new_pins`] broadcast channel, and each WebSocket forwards the
//! pins for its page. Going through the database means every server process
//! sees every pin, so the feed keeps working with more than one replica.

use std::time::Duration;

use axum::extract::ws::{Message, WebSocket};
use axum::extract::{Query, State, WebSocketUpgrade};
use axum::response::Response;
use pinbot_core::{LiveEvent, Pin, PinsQuery};
use sqlx::postgres::PgListener;
use tokio::sync::broadcast::error::RecvError;
use uuid::Uuid;

use super::CHANNEL;
use crate::{AppError, AppState};

/// `GET /api/pins/live?url=`: upgrades to a WebSocket that receives a
/// [`LiveEvent`] for each new pin on that page. Messages from the client are ignored.
pub async fn subscribe(
    State(state): State<AppState>,
    Query(query): Query<PinsQuery>,
    ws: WebSocketUpgrade,
) -> Result<Response, AppError> {
    pinbot_core::pins::validate_page_url(&query.url)?;
    Ok(ws
        .max_message_size(1024)
        .on_upgrade(move |socket| forward(socket, state, query.url)))
}

async fn forward(mut socket: WebSocket, state: AppState, page_url: String) {
    let mut new_pins = state.new_pins.subscribe();
    loop {
        tokio::select! {
            pin = new_pins.recv() => match pin {
                Ok(pin) if pin.page_url == page_url => {
                    let event = LiveEvent::PinCreated { pin };
                    let Ok(json) = serde_json::to_string(&event) else { continue };
                    if socket.send(Message::Text(json.into())).await.is_err() {
                        break;
                    }
                }
                Ok(_) => {}
                // Too far behind to catch up: close, and the widget reloads its pins.
                Err(RecvError::Lagged(_) | RecvError::Closed) => break,
            },
            incoming = socket.recv() => match incoming {
                Some(Ok(Message::Close(_)) | Err(_)) | None => break,
                Some(Ok(_)) => {}
            },
        }
    }
}

/// Runs for the life of the server: listens for new pin ids and publishes
/// the pins on [`AppState::new_pins`]. Reconnects if the database goes away.
pub async fn listen(state: AppState) {
    loop {
        if let Err(e) = listen_once(&state).await {
            tracing::warn!(error = %e, "pin listener stopped; reconnecting in 2s");
        }
        tokio::time::sleep(Duration::from_secs(2)).await;
    }
}

async fn listen_once(state: &AppState) -> Result<(), sqlx::Error> {
    let mut listener = PgListener::connect_with(&state.db).await?;
    listener.listen(CHANNEL).await?;
    tracing::info!(channel = CHANNEL, "listening for new pins");
    loop {
        let notification = listener.recv().await?;
        let Ok(id) = Uuid::parse_str(notification.payload()) else {
            tracing::warn!(
                payload = notification.payload(),
                "ignored a malformed pin id"
            );
            continue;
        };
        let pin = sqlx::query_as!(
            Pin,
            "SELECT id, page_url, selector, comment, created_at FROM pins WHERE id = $1",
            id
        )
        .fetch_optional(&state.db)
        .await?;
        if let Some(pin) = pin {
            // An error only means no one is subscribed right now.
            let _ = state.new_pins.send(pin);
        }
    }
}
