// SPDX-License-Identifier: AGPL-3.0-only
//! Pins: a comment attached to an element on a web page.

use serde::{Deserialize, Serialize};
use time::OffsetDateTime;
use ts_rs::TS;
use uuid::Uuid;

/// Longest page address we store, in characters.
pub const MAX_PAGE_URL_CHARS: usize = 2048;
/// Longest CSS selector we store, in characters.
pub const MAX_SELECTOR_CHARS: usize = 1024;
/// Longest comment we store, in characters.
pub const MAX_COMMENT_CHARS: usize = 5000;

/// A saved pin.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub struct Pin {
    #[ts(type = "string")]
    pub id: Uuid,
    /// The page the pin is on, without its `#fragment`.
    pub page_url: String,
    /// A CSS selector for the element the pin is attached to.
    pub selector: String,
    pub comment: String,
    /// When the pin was made, in RFC 3339 format.
    #[serde(with = "time::serde::rfc3339")]
    #[ts(type = "string")]
    pub created_at: OffsetDateTime,
}

/// Request body of `POST /api/pins`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub struct NewPin {
    pub page_url: String,
    pub selector: String,
    pub comment: String,
}

/// Query string of `GET /api/pins` and `GET /api/pins/live`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub struct PinsQuery {
    /// Only pins on this page.
    pub url: String,
}

/// A message the server sends over the `GET /api/pins/live` WebSocket.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
#[ts(export, export_to = "../../../web/shared-types/src/generated/")]
pub enum LiveEvent {
    PinCreated { pin: Pin },
}

/// Why a [`NewPin`] was refused.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PinValidationError {
    InvalidPageUrl,
    InvalidSelector,
    InvalidComment,
}

impl PinValidationError {
    /// The [`crate::ApiError`] code for this error.
    #[must_use]
    pub fn code(self) -> &'static str {
        match self {
            Self::InvalidPageUrl => "invalid_page_url",
            Self::InvalidSelector => "invalid_selector",
            Self::InvalidComment => "invalid_comment",
        }
    }

    /// A sentence for people.
    #[must_use]
    pub fn message(self) -> &'static str {
        match self {
            Self::InvalidPageUrl => {
                "The page address must start with http:// or https:// and be at most 2048 characters."
            }
            Self::InvalidSelector => "The element selector must be 1 to 1024 characters.",
            Self::InvalidComment => "The comment must be 1 to 5000 characters and not only spaces.",
        }
    }
}

/// Checks a page address: `http` or `https`, no control characters, not too long.
pub fn validate_page_url(url: &str) -> Result<(), PinValidationError> {
    let lower = url.get(..8).unwrap_or(url).to_ascii_lowercase();
    let has_scheme = lower.starts_with("http://") || lower.starts_with("https://");
    let has_host = url
        .split_once("://")
        .is_some_and(|(_, rest)| !rest.is_empty() && !rest.starts_with('/'));
    if has_scheme
        && has_host
        && url.chars().count() <= MAX_PAGE_URL_CHARS
        && !url.chars().any(char::is_control)
    {
        Ok(())
    } else {
        Err(PinValidationError::InvalidPageUrl)
    }
}

impl NewPin {
    /// Trims the comment and checks every field. Call before storing.
    pub fn validated(mut self) -> Result<Self, PinValidationError> {
        validate_page_url(&self.page_url)?;
        let selector_len = self.selector.chars().count();
        if selector_len == 0
            || selector_len > MAX_SELECTOR_CHARS
            || self.selector.chars().any(char::is_control)
        {
            return Err(PinValidationError::InvalidSelector);
        }
        self.comment = self.comment.trim().to_owned();
        let comment_len = self.comment.chars().count();
        if comment_len == 0 || comment_len > MAX_COMMENT_CHARS {
            return Err(PinValidationError::InvalidComment);
        }
        Ok(self)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn new_pin() -> NewPin {
        NewPin {
            page_url: "https://example.com/pricing".into(),
            selector: "main > h1".into(),
            comment: "  Make this bigger  ".into(),
        }
    }

    #[test]
    fn valid_pin_has_its_comment_trimmed() {
        assert_eq!(new_pin().validated().unwrap().comment, "Make this bigger");
    }

    #[test]
    fn page_url_must_be_http_with_a_host() {
        for bad in [
            "",
            "javascript:alert(1)",
            "file:///etc/passwd",
            "https://",
            "http:///path",
            "https://example.com/\n",
        ] {
            let pin = NewPin {
                page_url: bad.into(),
                ..new_pin()
            };
            assert_eq!(
                pin.validated(),
                Err(PinValidationError::InvalidPageUrl),
                "{bad:?}"
            );
        }
        let long = format!("https://example.com/{}", "a".repeat(MAX_PAGE_URL_CHARS));
        let pin = NewPin {
            page_url: long,
            ..new_pin()
        };
        assert_eq!(pin.validated(), Err(PinValidationError::InvalidPageUrl));
        let upper = NewPin {
            page_url: "HTTPS://Example.com".into(),
            ..new_pin()
        };
        assert!(upper.validated().is_ok());
    }

    #[test]
    fn selector_and_comment_lengths_are_checked() {
        let pin = NewPin {
            selector: String::new(),
            ..new_pin()
        };
        assert_eq!(pin.validated(), Err(PinValidationError::InvalidSelector));
        let pin = NewPin {
            comment: "   ".into(),
            ..new_pin()
        };
        assert_eq!(pin.validated(), Err(PinValidationError::InvalidComment));
        let pin = NewPin {
            comment: "é".repeat(MAX_COMMENT_CHARS),
            ..new_pin()
        };
        assert!(
            pin.validated().is_ok(),
            "the limit counts characters, not bytes"
        );
        let pin = NewPin {
            comment: "a".repeat(MAX_COMMENT_CHARS + 1),
            ..new_pin()
        };
        assert_eq!(pin.validated(), Err(PinValidationError::InvalidComment));
    }

    #[test]
    fn live_events_are_tagged() {
        let pin = Pin {
            id: Uuid::nil(),
            page_url: "https://example.com/".into(),
            selector: "h1".into(),
            comment: "Hi".into(),
            created_at: OffsetDateTime::UNIX_EPOCH,
        };
        let json = serde_json::to_value(LiveEvent::PinCreated { pin }).unwrap();
        assert_eq!(json["type"], "pin_created");
        assert_eq!(json["pin"]["created_at"], "1970-01-01T00:00:00Z");
    }
}
