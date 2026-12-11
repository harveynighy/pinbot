// SPDX-License-Identifier: AGPL-3.0-only
//! Types shared by the PinBot server and the web apps.
//!
//! Any type that crosses the API boundary derives [`ts_rs::TS`] and is
//! exported to `web/shared-types/src/generated` when `cargo test` runs.
//! CI fails if the checked-in TypeScript is out of date.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

pub mod pins;

pub use pins::{LiveEvent, NewPin, Pin, PinValidationError, PinsQuery};

/// The server's version, taken from the workspace at build time.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Where to get PinBot's source code. AGPL-3.0 section 13 requires that
/// people using PinBot over a network can get the source, so the app links here.
pub const SOURCE_URL: &str = "https://github.com/harveynighy/pinbot";

/// Response body of `GET /api/health`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub struct Health {
    /// Always `"ok"` when the server can answer.
    pub status: HealthStatus,
    /// The running PinBot version.
    pub version: String,
    /// Link to the source code of the running version.
    pub source_url: String,
}

/// Overall health of the server.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "snake_case")]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub enum HealthStatus {
    Ok,
}

/// The body of every error response from the API.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub struct ApiError {
    /// A stable, machine-readable code, such as `"invalid_comment"`.
    pub code: String,
    /// A sentence for people, safe to show in the UI.
    pub message: String,
}

impl Health {
    #[must_use]
    pub fn ok() -> Self {
        Self {
            status: HealthStatus::Ok,
            version: VERSION.to_owned(),
            source_url: SOURCE_URL.to_owned(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn health_serialises_in_snake_case() {
        let json = serde_json::to_value(Health::ok()).unwrap();
        assert_eq!(json["status"], "ok");
        assert_eq!(json["version"], VERSION);
        assert_eq!(json["source_url"], SOURCE_URL);
    }
}
