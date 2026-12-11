// SPDX-License-Identifier: AGPL-3.0-only
//! API tests. Each `#[sqlx::test]` gets its own fresh database with the
//! migrations applied, so set `DATABASE_URL` to a server where the user can
//! create databases.

use std::time::Duration;

use axum::Router;
use axum::body::Body;
use axum::http::{Request, StatusCode, header};
use futures_util::StreamExt;
use http_body_util::BodyExt;
use pinbot_server::{AppState, Config};
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

fn config() -> Config {
    Config::from_lookup(|name| (name == "DATABASE_URL").then(|| "unused".into())).unwrap()
}

fn app(db: PgPool) -> Router {
    pinbot_server::app(AppState::new(db), &config())
}

async fn send(app: Router, request: Request<Body>) -> (StatusCode, Value) {
    let response = app.oneshot(request).await.unwrap();
    let status = response.status();
    let body = response.into_body().collect().await.unwrap().to_bytes();
    let json = if body.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&body).unwrap()
    };
    (status, json)
}

fn post_pin(body: &Value) -> Request<Body> {
    Request::post("/api/pins")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(body.to_string()))
        .unwrap()
}

fn get(uri: &str) -> Request<Body> {
    Request::get(uri).body(Body::empty()).unwrap()
}

#[sqlx::test]
async fn health_returns_ok_and_version(db: PgPool) {
    let (status, json) = send(app(db), get("/api/health")).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(json["status"], "ok");
    assert_eq!(json["version"], pinbot_core::VERSION);
}

#[sqlx::test]
async fn unknown_route_is_not_found(db: PgPool) {
    let response = app(db).oneshot(get("/nope")).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[sqlx::test]
async fn a_pin_is_saved_and_listed_for_its_page_only(db: PgPool) {
    let page = "https://example.com/pricing";
    let (status, created) = send(
        app(db.clone()),
        post_pin(
            &json!({ "page_url": page, "selector": "main > h1", "comment": " Bigger, please " }),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::CREATED);
    assert_eq!(created["comment"], "Bigger, please");
    assert_eq!(created["selector"], "main > h1");

    send(
        app(db.clone()),
        post_pin(
            &json!({ "page_url": "https://example.com/other", "selector": "p", "comment": "x" }),
        ),
    )
    .await;

    let (status, pins) = send(
        app(db),
        get("/api/pins?url=https%3A%2F%2Fexample.com%2Fpricing"),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(pins, json!([created]));
}

#[sqlx::test]
async fn invalid_pins_are_refused_with_a_code(db: PgPool) {
    let (status, json) = send(
        app(db.clone()),
        post_pin(&json!({ "page_url": "javascript:alert(1)", "selector": "h1", "comment": "x" })),
    )
    .await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(json["code"], "invalid_page_url");

    let (status, json) = send(
        app(db.clone()),
        post_pin(&json!({ "page_url": "https://example.com/", "selector": "h1", "comment": "  " })),
    )
    .await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(json["code"], "invalid_comment");

    let (status, _) = send(app(db), get("/api/pins?url=ftp%3A%2F%2Fexample.com")).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
}

#[sqlx::test]
async fn new_pins_reach_open_pages_live(db: PgPool) {
    let state = AppState::new(db);
    tokio::spawn(pinbot_server::pins::live::listen(state.clone()));
    let router = pinbot_server::app(state.clone(), &config());
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, router.clone()).await });

    let page = "https://example.com/live";
    let url = format!("ws://{addr}/api/pins/live?url=https%3A%2F%2Fexample.com%2Flive");
    let (mut socket, _) = tokio_tungstenite::connect_async(url).await.unwrap();
    // Wait until the listener is subscribed, so the notification isn't missed.
    tokio::time::timeout(Duration::from_secs(5), async {
        while state.new_pins.receiver_count() == 0 {
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
    })
    .await
    .unwrap();
    tokio::time::sleep(Duration::from_millis(200)).await;

    let app = || pinbot_server::app(state.clone(), &config());
    // A pin on another page must not be sent.
    send(app(), post_pin(&json!({ "page_url": "https://example.com/elsewhere", "selector": "p", "comment": "no" }))).await;
    let (_, created) = send(
        app(),
        post_pin(&json!({ "page_url": page, "selector": "h1", "comment": "yes" })),
    )
    .await;

    let message = tokio::time::timeout(Duration::from_secs(5), socket.next())
        .await
        .expect("no live event within 5s")
        .unwrap()
        .unwrap();
    let event: Value = serde_json::from_str(message.to_text().unwrap()).unwrap();
    assert_eq!(event, json!({ "type": "pin_created", "pin": created }));
}
