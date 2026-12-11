# syntax=docker/dockerfile:1
# Builds the PinBot server as a small, non-root image.
# The server serves the built widget and the demo page from /srv/pinbot.

FROM node:22-bookworm-slim AS web
WORKDIR /src
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY web ./web
COPY e2e/package.json ./e2e/package.json
RUN pnpm install --frozen-lockfile && pnpm build

FROM rust:1-bookworm AS server
WORKDIR /src
# Check SQL queries against the committed .sqlx data: no database at build time.
ENV SQLX_OFFLINE=true
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
COPY .sqlx ./.sqlx
COPY crates ./crates
RUN cargo build --release --locked --bin pinbot

FROM gcr.io/distroless/cc-debian12:nonroot
COPY --from=server /src/target/release/pinbot /usr/local/bin/pinbot
COPY --from=web /src/web/dashboard/dist /srv/pinbot/dashboard
COPY --from=web /src/web/widget/dist /srv/pinbot/widget
COPY web/demo /srv/pinbot/demo
ENV PINBOT_PORT=8080 \
    PINBOT_WIDGET_DIR=/srv/pinbot/widget \
    PINBOT_DEMO_DIR=/srv/pinbot/demo
EXPOSE 8080
USER nonroot
ENTRYPOINT ["/usr/local/bin/pinbot"]
