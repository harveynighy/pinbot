# Contributing to PinBot

Thanks for helping. A few things to know before you open a pull request.

## Licence and sign-off

PinBot is licensed under AGPL-3.0-only, and contributions are accepted under the same licence
(inbound = outbound). There's no CLA. Instead, every commit must carry a
[Developer Certificate of Origin](https://developercertificate.org/) sign-off:

```bash
git commit -s -m "Explain what changed"
```

This adds a `Signed-off-by: Your Name <you@example.com>` line, which says you wrote the change
or otherwise have the right to submit it under the project's licence. A check on every pull
request makes sure each commit has one. To sign off commits you've already made:
`git rebase --signoff main`.

## Before you open a pull request

- Run the checks listed in the [README](README.md#developing). CI runs the same ones.
- Keep pull requests to one change, and link the issue or ticket it relates to.
- If you change a Rust type used by the web apps, commit the regenerated TypeScript.
- Don't add telemetry, external fonts or third-party scripts: PinBot never calls home.
- Never use raw HTML injection (`innerHTML`, `dangerouslySetInnerHTML`); the linter blocks it.

## Code style

Rust is formatted with `rustfmt` and must pass `clippy` with warnings as errors. TypeScript is
formatted with Prettier and linted with ESLint. New files start with an SPDX header:

```rust
// SPDX-License-Identifier: AGPL-3.0-only
```
