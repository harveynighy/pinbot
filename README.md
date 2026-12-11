# PinBot

PinBot is an open-source, self-hosted tool for collecting visual feedback on websites. Reviewers
click any part of a page, leave a note, and the team gets a ticket with a screenshot and the
browser details on a Kanban board.

> **Status:** early development. Nothing here is ready to run in production yet. The first usable
> release is v0.1 ("Pin & triage").

## What's in this repository

| Path               | What it is                                                         |
| ------------------ | ------------------------------------------------------------------ |
| `crates/core`      | Rust types shared by the server and, as TypeScript, the web apps   |
| `crates/server`    | The PinBot server (Axum), built as a single `pinbot` binary        |
| `web/widget`       | The feedback widget that runs on client sites (Preact, Shadow DOM) |
| `web/dashboard`    | The team's dashboard (React + Vite)                                |
| `web/shared-types` | TypeScript types generated from `crates/core` by ts-rs             |
| `e2e`              | End-to-end tests (Playwright)                                      |
| `web/demo`         | A demo page the server shows at `/demo/`                           |
| `docs`             | Architecture decision records and patterns                         |

Why it's built this way: [ADR-001: Tech stack](docs/adr/001-tech-stack.md).

## Trying it

You need Docker.

```bash
docker compose up --build
```

Then open <http://localhost:8080/demo/>, click **Leave feedback**, and click anything on the page
to pin a comment to it. Open the same page in a second tab to see new pins arrive live.

## Developing

You need Rust (stable), Node.js 22, pnpm 10 (`corepack enable` sets it up) and PostgreSQL 16.
The easiest way to get the database is `docker compose up -d db`, which listens on
`localhost:5432` with user, password and database all `pinbot`.

```bash
export DATABASE_URL=postgres://pinbot:pinbot@localhost:5432/pinbot
pnpm install
pnpm --filter @pinbot/widget build    # the server serves web/widget/dist
cargo run --bin pinbot                # server on http://localhost:8080, demo at /demo/
pnpm --filter @pinbot/widget dev      # widget playground with hot reload, talks to :8080
pnpm --filter @pinbot/dashboard dev   # dashboard on http://localhost:5173, talks to :8080
```

The server reads these settings from the environment:

| Variable            | Default           | What it is                             |
| ------------------- | ----------------- | -------------------------------------- |
| `DATABASE_URL`      | (required)        | PostgreSQL connection string           |
| `PINBOT_PORT`       | `8080`            | Port to listen on                      |
| `PINBOT_WIDGET_DIR` | `web/widget/dist` | The built widget, served at `/widget/` |
| `PINBOT_DEMO_DIR`   | `web/demo`        | The demo page, served at `/demo/`      |
| `RUST_LOG`          | `info`            | Log filter                             |

Checks that CI runs:

```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace     # needs DATABASE_URL; also regenerates web/shared-types/src/generated
cargo sqlx prepare --workspace --check -- --all-targets
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm e2e                   # starts the server itself; needs the database
```

If you change a SQL query, run `cargo sqlx prepare --workspace -- --all-targets` and commit
`.sqlx` (install the tool with `cargo install sqlx-cli --no-default-features --features
postgres,rustls`). How the code is organised: [Server and widget patterns](docs/architecture/patterns.md).

If you change a Rust type that the web apps use, run `cargo test` and commit the files it
regenerates in `web/shared-types/src/generated`. CI fails if they're out of date.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Every commit needs a DCO sign-off (`git commit -s`).
To report a security problem, see [SECURITY.md](SECURITY.md); please don't open a public issue.

## Licence

PinBot is licensed under the [GNU Affero General Public License v3.0 only](LICENSE)
(`AGPL-3.0-only`). You can use, self-host and change it freely, including in a company. If you
offer a modified PinBot to others over a network, you must make your changes available under the
same licence.

The PinBot name and logo are not covered by the licence; a trademark policy will follow.
