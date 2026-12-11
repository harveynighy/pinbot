# ADR-001: Tech stack

- **Status:** Accepted
- **Date:** 2026-12-09
- **Ticket:** KAN-12

## Context

PinBot is a self-hosted visual feedback tool. Self-hosters want something small and easy to run.
The server will fetch and rewrite untrusted web pages (the review proxy, KAN-29), so memory
safety and good HTML tooling matter. The widget runs on other people's sites, so it has to be
tiny and must not clash with the host page.

## Decision

A **Rust** backend and a **TypeScript** frontend on **PostgreSQL**, shipped as a **single binary**.

### Backend (Rust)

| Concern                    | Choice                                                                |
| -------------------------- | --------------------------------------------------------------------- |
| Web and API                | Axum on Tokio                                                         |
| Database                   | PostgreSQL via SQLx (queries checked at compile time); `sqlx migrate` |
| Background jobs            | A Postgres-backed queue (Apalis, or a `SKIP LOCKED` worker); no Redis |
| Realtime                   | WebSockets in Axum, fed by Postgres `LISTEN/NOTIFY`                   |
| Review proxy               | `lol_html` (streaming HTML rewriter) and `reqwest`, with SSRF guards  |
| File storage               | `object_store` (local disk or S3-compatible)                          |
| Auth                       | argon2id password hashing, cookie sessions; `openidconnect` for SSO   |
| Email                      | `lettre`                                                              |
| Types shared with frontend | `ts-rs` generates TypeScript from Rust structs; OpenAPI via `utoipa`  |

### Frontend (TypeScript)

| Part      | Choice                                                                     |
| --------- | -------------------------------------------------------------------------- |
| Dashboard | React and Vite, TanStack Router and Query                                  |
| Widget    | Preact inside Shadow DOM, built in Vite library mode, under ~60 KB gzipped |
| Other     | PDF.js for PDFs; modern-screenshot / html-to-image for screenshots         |

### Packaging

One `pinbot` binary that embeds the dashboard and widget (`rust-embed`), in a distroless Docker
image for amd64 and arm64. Docker Compose runs PinBot and Postgres, with MinIO optional.

## Architecture

```mermaid
flowchart LR
  subgraph Client site
    W[Widget<br/>Preact, Shadow DOM]
  end
  subgraph Team's browser
    D[Dashboard<br/>React]
  end
  subgraph PinBot binary
    API[Axum API<br/>+ WebSockets]
    J[Job worker<br/>emails, cleanup]
    P[Review proxy<br/>lol_html]
  end
  DB[(PostgreSQL)]
  S[(Files<br/>disk or S3)]
  M[SMTP server]

  W -- share token / team pass --> API
  D -- session cookie --> API
  API <--> DB
  J <--> DB
  API --> S
  J --> M
  P -. fetches .-> Ext[Client pages]
```

## Repository layout

A Cargo workspace (`crates/core`, `crates/server`, more crates as needed) and a pnpm workspace
(`web/dashboard`, `web/widget`, `web/shared-types`, `e2e`). Types that cross the API are defined
once in Rust and exported to `web/shared-types`; CI fails if the generated files are stale.

## Why

- A small footprint (~30 MB RAM) and a single binary are what self-hosters ask for.
- `lol_html` is the best tool for the proxy's HTML rewriting.
- Memory safety for a service that fetches and parses untrusted pages.

## Trade-offs we accept

- Building the first version is slower than with TypeScript everywhere.
- Contributors need both Rust and TypeScript.
- We reduce both by generating TypeScript types from Rust, and by building a thin end-to-end
  slice first (KAN-55) so the patterns are set before the bigger features.

## Rejected

- **TypeScript everywhere:** a bigger footprint and a weaker single-binary story.
- **Go:** similar benefits, but Rust has better tooling for the proxy, and the maintainer prefers it.
- **Elixir, Laravel, Rails:** heavier to self-host for this kind of tool.
- **SQLite at launch:** may be revisited later.

## Patterns

The walking skeleton (KAN-55) settled the patterns for error handling, application state, module
structure, migrations and live updates. They're written up in
[Server and widget patterns](../architecture/patterns.md).
