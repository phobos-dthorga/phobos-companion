//! Why something could not be read. The window turns the code into words.

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum FailureCode {
    PythonMissing,
    KitMissing,
    ToolFailed,
    Unreadable,
    ListUnreadable,
    Refused,
    WriteFailed,
    /// The person stopped it (0.205.0).
    Stopped,
    /// A reading went on far past its usual time, and was ended (0.205.0, `watched`).
    TookTooLong,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Failure {
    pub code: FailureCode,
    pub detail: String,
}

impl Failure {
    pub fn new(code: FailureCode, detail: impl Into<String>) -> Self {
        Self { code, detail: detail.into() }
    }

    /// The host would not do what the window asked, with the reason in words.
    pub fn refused(detail: impl Into<String>) -> Self {
        Self::new(FailureCode::Refused, detail)
    }
}
