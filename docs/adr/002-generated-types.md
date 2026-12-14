# ADR-002: Generate the TypeScript types with ts-rs

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

The dashboard and widget talk to the Rust server in JSON. If a Rust
struct and the TypeScript type that describes it drift apart, the bug
only shows up when the app runs. [ADR-001](001-tech-stack.md) decided
to generate the TypeScript types from Rust, and left open whether to
use `ts-rs` or `specta`.

## Decision

We use **ts-rs**.

- A struct that crosses the API derives `TS` and is marked
  `#[ts(export)]`.
- Running `cargo test` writes its TypeScript type to
  `web/shared-types/src/generated/`. These files are committed, and
  `web/shared-types/src/index.ts` re-exports each one.
- JSON field names are camelCase (`sourceUrl`), set with
  `#[serde(rename_all = "camelCase")]`. ts-rs follows serde's
  attributes, so the TypeScript matches the JSON.
- CI regenerates the types from scratch and fails if they differ from
  the committed files.

## Consequences

### Good

- Adding a type is one derive and one attribute.
- A change to a Rust struct shows up as a change to the TypeScript in
  the same pull request, and the TypeScript compiler then finds every
  place in the dashboard and widget that needs updating.

### Bad

- The types are written by `cargo test`, which is easy to forget.
  The CI check catches it.
- Each new type needs a line in `index.ts`.
- ts-rs only generates types, not functions to call the API. The
  public API (KAN-41) will still be described with OpenAPI.

## Alternatives rejected

- **specta:** more flexible (it can export a whole set of types at
  once, in more formats), but a larger API that is still changing.
- **Writing the TypeScript types by hand:** they would drift from Rust.
- **Generating a full API client from OpenAPI:** more tooling than we
  need now; we may revisit it with KAN-41.
