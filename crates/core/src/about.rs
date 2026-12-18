//! Facts about this PinBot server, shown on the dashboard's About page.

use serde::Serialize;
use ts_rs::TS;

/// The version of PinBot that's running, and where to get its source code.
///
/// AGPL-3.0 section 13 says people who use PinBot over a network must be
/// able to get its source, so the dashboard links to `source_url`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct About {
    pub version: String,
    pub source_url: String,
}

impl About {
    /// The facts for this build of PinBot.
    pub fn current() -> Self {
        Self {
            version: crate::VERSION.to_owned(),
            source_url: env!("CARGO_PKG_REPOSITORY").to_owned(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn current_points_at_the_source_code() {
        let about = About::current();
        assert_eq!(about.source_url, "https://github.com/harveynighy/pinbot");
        assert_eq!(about.version, crate::VERSION);
    }
}
