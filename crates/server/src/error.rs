// SPDX-License-Identifier: AGPL-3.0-only
//! The one error type every handler returns.
//!
//! Handlers return `Result<T, AppError>` and use `?`. Each variant maps to a
//! status code and an [`ApiError`] body. Internal details (database errors)
//! are logged, never sent to the client.

use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use pinbot_core::{ApiError, PinValidationError};

#[derive(Debug)]
pub enum AppError {
    /// The request was understood but its contents were refused (422).
    Validation(PinValidationError),
    /// Something went wrong on our side (500). The cause is logged.
    Internal(Box<dyn std::error::Error + Send + Sync>),
}

impl From<PinValidationError> for AppError {
    fn from(e: PinValidationError) -> Self {
        Self::Validation(e)
    }
}

impl From<sqlx::Error> for AppError {
    fn from(e: sqlx::Error) -> Self {
        Self::Internal(Box::new(e))
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, body) = match self {
            Self::Validation(e) => (
                StatusCode::UNPROCESSABLE_ENTITY,
                ApiError {
                    code: e.code().into(),
                    message: e.message().into(),
                },
            ),
            Self::Internal(e) => {
                tracing::error!(error = %e, "request failed");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    ApiError {
                        code: "internal".into(),
                        message: "Something went wrong on the server. Please try again.".into(),
                    },
                )
            }
        };
        (status, Json(body)).into_response()
    }
}
