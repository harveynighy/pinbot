# Architecture decision records

An architecture decision record (ADR) explains one significant
technical decision: what we chose, why, and what we gave up.
They help new contributors understand why PinBot is built the way
it is, and stop old debates being reopened without new reasons.

## When to write one

Write an ADR for a decision that is hard to reverse or affects
many parts of PinBot, such as a language, a database, a library
the whole app depends on, or a security model. Small choices
belong in code review, not here.

## How to write one

- Copy the headings from an existing ADR.
- Number it with the next free number, e.g. `002-job-queue.md`.
- Open a pull request so the decision can be discussed.

An ADR isn't edited once accepted. If a decision changes, write a
new ADR and mark the old one **Superseded by ADR-00X**.

## Index

| ADR | Decision | Status |
| --- | --- | --- |
| [001](001-tech-stack.md) | Tech stack: Rust backend, TypeScript frontend | Accepted |
| [002](002-generated-types.md) | Generate the TypeScript types with ts-rs | Accepted |
