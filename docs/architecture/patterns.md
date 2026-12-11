# Server and widget patterns

These are the patterns the walking skeleton (KAN-55) settled on. New code should follow them;
if one stops fitting, change it here first. They are part of
[ADR-001: Tech stack](../adr/001-tech-stack.md).

## Project structure

```text
crates/core/src/            types that cross the API, and checks that need no database
  lib.rs                    Health, ApiError
  pins.rs                   Pin, NewPin, PinsQuery, LiveEvent, validation
crates/server/src/
  main.rs                   read config, connect, migrate, start the listener, serve
  lib.rs                    app(state, config) -> Router: every route in one place
  config.rs                 Config::from_env()
  state.rs                  AppState
  error.rs                  AppError
  pins/mod.rs               routes(), handlers and their SQL
  pins/live.rs              the WebSocket feed and the LISTEN task
crates/server/migrations/   SQL migrations, run at start-up
.sqlx/                      query metadata so builds need no database
```

- **One module per feature** (`pins`, later `projects`, `tickets` …). A feature module owns its
  routes (`routes() -> Router<AppState>`), handlers and SQL. `lib.rs` merges them.
- **SQL lives next to the handler that runs it**, written with `sqlx::query!` / `query_as!` so
  PostgreSQL checks it at compile time. Add a repository layer only once two features share
  queries.
- **API types live in `pinbot-core`** and derive `ts_rs::TS`, so the widget and dashboard use the
  same shapes. `cargo test` regenerates `web/shared-types/src/generated`.
- **Validation that needs no database lives in `pinbot-core`** next to the type (`NewPin::validated`),
  so it is unit-tested without a server. The database repeats the limits as `CHECK` constraints.

## Application state

`AppState` is a small `Clone` struct of handles, passed to handlers with axum's `State`:

```rust
pub struct AppState {
    pub db: PgPool,
    pub new_pins: broadcast::Sender<Pin>,
}
```

- No globals and no `lazy_static`; anything shared goes in `AppState`.
- Settings are read once into `Config` in `main` and passed to what needs them. Handlers don't
  read environment variables.
- `app(state, &config)` builds the whole router without binding a port, so tests call it
  directly with `tower::ServiceExt::oneshot`.

## Error handling

- Handlers return `Result<T, AppError>` and use `?`.
- `AppError` has one variant per kind of response: `Validation` (422) and `Internal` (500) so
  far. Add `NotFound`, `Unauthorised` and so on as features need them.
- Every error response has the same body, `ApiError { code, message }`. `code` is stable and
  machine-readable (`invalid_comment`); `message` is a sentence safe to show people.
- Internal errors are logged with `tracing::error!` and never sent to the client.
- `main` returns an `ExitCode` and logs start-up failures (bad config, no database) in one line.

## Database

- Migrations are plain SQL in `crates/server/migrations`, named `YYYYMMDDNNNNNN_what.sql`, and
  run by the server at start-up (`sqlx::migrate!`). Never edit one that has been merged.
- After changing a query, run `cargo sqlx prepare --workspace -- --all-targets` with a database
  and commit `.sqlx`. CI checks it is up to date and builds with `SQLX_OFFLINE=true`.
- Tests that touch the database use `#[sqlx::test]`, which gives each test its own fresh
  database with the migrations applied.

## Live updates

- A change that other people should see is announced with `pg_notify` **inside the same
  transaction**, so nothing is announced unless it was saved.
- The payload is just the id. One `LISTEN` task per server process loads the row and publishes
  it on a `tokio::sync::broadcast` channel in `AppState`; each WebSocket filters what its page
  needs. Because it goes through PostgreSQL, this works with more than one server replica.
- Messages to the browser are a tagged enum (`LiveEvent`, `{"type": "pin_created", ...}`) so new
  kinds can be added without breaking old widgets.
- A WebSocket that falls behind is closed; the widget reconnects and reloads, so it never shows a
  partial list.

## Widget

- Everything renders inside an open Shadow DOM, so the host page's CSS can't reach it.
- The widget talks to the server it was loaded from (`document.currentScript.src`), so a site
  only needs the one `<script>` tag.
- No raw HTML: Preact renders text, and ESLint blocks `innerHTML` and friends.
- Preact 11 doesn't add `px` to numbers in `style` objects: write units explicitly.
- Pins are anchored with a simple CSS selector for now (nearest unique id, then
  `:nth-of-type`). More robust anchoring is its own story.

## Not settled yet

- Authentication, and so which origins may call the API: the skeleton has no auth and serves
  the demo page from the same origin. Before the widget runs on real client sites, the API needs
  CORS rules and a per-project key (KAN-29 and the accounts epic).
- Embedding the web assets in the binary (`rust-embed`): the server serves them from directories
  for now (`PINBOT_WIDGET_DIR`, `PINBOT_DEMO_DIR`), which the Docker image sets.
