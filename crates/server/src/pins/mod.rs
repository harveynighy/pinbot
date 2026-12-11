// SPDX-License-Identifier: AGPL-3.0-only
//! `POST /api/pins`, `GET /api/pins?url=` and the live feed.

pub mod live;

use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use pinbot_core::{NewPin, Pin, PinsQuery};

use crate::{AppError, AppState};

/// The database channel new pin ids are sent on.
pub const CHANNEL: &str = "pins_created";

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/pins", get(list).post(create))
        .route("/api/pins/live", get(live::subscribe))
}

async fn list(
    State(state): State<AppState>,
    Query(query): Query<PinsQuery>,
) -> Result<Json<Vec<Pin>>, AppError> {
    pinbot_core::pins::validate_page_url(&query.url)?;
    let pins = sqlx::query_as!(
        Pin,
        "SELECT id, page_url, selector, comment, created_at
         FROM pins WHERE page_url = $1 ORDER BY created_at, id",
        query.url
    )
    .fetch_all(&state.db)
    .await?;
    Ok(Json(pins))
}

async fn create(
    State(state): State<AppState>,
    Json(new_pin): Json<NewPin>,
) -> Result<(StatusCode, Json<Pin>), AppError> {
    let new_pin = new_pin.validated()?;
    let mut tx = state.db.begin().await?;
    let pin = sqlx::query_as!(
        Pin,
        "INSERT INTO pins (page_url, selector, comment) VALUES ($1, $2, $3)
         RETURNING id, page_url, selector, comment, created_at",
        new_pin.page_url,
        new_pin.selector,
        new_pin.comment
    )
    .fetch_one(&mut *tx)
    .await?;
    // Sent when the transaction commits, to every server listening.
    sqlx::query!("SELECT pg_notify($1, $2)", CHANNEL, pin.id.to_string())
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(pin)))
}
