use serde::Serialize;
use std::fmt;

/// Structured error returned to the frontend. It never contains the engine
/// bearer token or full response bodies.
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CmdError {
    pub code: String,
    pub message: String,
    pub request_id: Option<String>,
    pub retryable: bool,
    pub details: Option<serde_json::Value>,
}

impl CmdError {
    pub fn new(code: &str, message: impl Into<String>) -> Self {
        Self {
            code: code.to_string(),
            message: message.into(),
            request_id: None,
            retryable: is_retryable(code),
            details: None,
        }
    }

    pub fn with_request_id(mut self, request_id: Option<String>) -> Self {
        self.request_id = request_id;
        self
    }

    pub fn with_details(mut self, details: Option<serde_json::Value>) -> Self {
        self.details = details;
        self
    }
}

pub fn is_retryable(code: &str) -> bool {
    matches!(
        code,
        "ENGINE_UNAVAILABLE"
            | "ENGINE_TIMEOUT"
            | "ENGINE_TRANSPORT"
            | "ENGINE_STATE_MISSING"
            | "ENGINE_STATE_INVALID"
            | "UI_BRIDGE_ERROR"
    )
}

impl fmt::Display for CmdError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}: {}", self.code, self.message)
    }
}

impl std::error::Error for CmdError {}
