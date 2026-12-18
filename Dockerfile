# syntax=docker/dockerfile:1

# Build stage: compile the pinbot binary.
FROM rust:1.100.0-slim-trixie AS build
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY .cargo .cargo
COPY crates crates
# The cache mounts keep downloaded crates and build output between local builds.
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/src/target \
    cargo build --release --locked --bin pinbot \
    && cp target/release/pinbot /pinbot

# Runtime stage: just the binary on a minimal image, with no shell or
# package manager, running as a non-root user.
FROM gcr.io/distroless/cc-debian13:nonroot@sha256:147226966a55b5d45e282d5c504872f2b0abcc2ef2a3a7eba44f8e175f872bdd
COPY --from=build /pinbot /usr/local/bin/pinbot
USER nonroot
ENTRYPOINT ["/usr/local/bin/pinbot"]
