# ADR-001: Tech stack

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

PinBot is self-hosted, so it has to be easy and cheap to run: few
moving parts, little memory, and simple upgrades. It also fetches
and rewrites pages from client websites for the review canvas, so
it parses untrusted HTML from the internet and must do that safely.

## Decision

PinBot has a Rust backend and a TypeScript frontend, stores its data
in PostgreSQL, and ships as a single binary.

### Backend (Rust)

- **Web and API:** Axum on Tokio.
- **Database:** PostgreSQL through SQLx, with queries checked at
  compile time and `sqlx migrate` for migrations.
- **Background jobs:** a queue stored in Postgres, with no Redis.
  *Open:* Apalis, or a small worker of our own using
  `SELECT … FOR UPDATE SKIP LOCKED`. Decided when first needed.
- **Live updates:** WebSockets in Axum, fed by Postgres
  `LISTEN`/`NOTIFY`.
- **Review proxy:** `lol_html` (a streaming HTML rewriter) with
  `reqwest`, guarded against server-side request forgery (KAN-29).
- **File storage:** the `object_store` crate, for local disk or
  S3-compatible storage.
- **Accounts:** argon2 password hashing and cookie sessions; the
  `openidconnect` crate for single sign-on (KAN-22).
- **Email:** `lettre`.
- **AI features:** `async-openai` or `rig` (KAN-46).
- **Shared types:** TypeScript types are generated from Rust structs,
  and the API is described with OpenAPI through `utoipa`.
  *Open:* `ts-rs` or `specta`. Decided when first needed.

### Frontend (TypeScript)

- **Dashboard:** React and Vite, with TanStack Router and Query,
  and shadcn/ui components.
- **Widget:** Preact inside a Shadow DOM, built in Vite library mode,
  and kept under about 60 KB gzipped.
- **PDFs:** PDF.js. **Screenshots:** modern-screenshot or
  html-to-image.

### Packaging

- One binary, with the dashboard and widget files built in
  (`rust-embed`).
- A minimal Docker image (distroless or scratch) for amd64 and arm64.
- Docker Compose runs PinBot and Postgres, with MinIO as an option
  for file storage.

## Consequences

### Good

- Small and simple to self-host: one binary, aiming for about 30 MB
  of memory.
- `lol_html` is the best tool we found for rewriting HTML in the
  review proxy.
- Rust's memory safety matters for a service that fetches and parses
  untrusted pages.

### Bad

- Building the first version is slower than using TypeScript
  everywhere.
- Contributors need to know both Rust and TypeScript.

We reduce these by generating the TypeScript types from Rust, and by
building one thin end-to-end slice first (KAN-55) to prove the stack
works together.

## Alternatives rejected

- **TypeScript everywhere:** a bigger footprint and no simple
  single-binary story.
- **Go:** similar benefits, but Rust has the better tools for the
  proxy, and the maintainers prefer it.
- **Elixir, Laravel or Rails:** heavier to self-host, and further
  from the single-binary goal.
- **SQLite support at launch:** not for now; we may revisit it.
