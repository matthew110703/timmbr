use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[allow(non_camel_case_types, dead_code, clippy::upper_case_acronyms)]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum JobPriority {
    LOW,
    NORMAL,
    HIGH,
}

impl JobPriority {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::LOW => "LOW",
            Self::NORMAL => "NORMAL",
            Self::HIGH => "HIGH",
        }
    }
}

#[allow(non_camel_case_types, dead_code, clippy::upper_case_acronyms)]
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum JobStatus {
    QUEUED,
    PROCESSING,
    CANCELLING,
    CANCELLED,
    COMPLETED,
    COMPLETED_WITH_ERRORS,
    FAILED,
}

impl JobStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::QUEUED => "QUEUED",
            Self::PROCESSING => "PROCESSING",
            Self::CANCELLING => "CANCELLING",
            Self::CANCELLED => "CANCELLED",
            Self::COMPLETED => "COMPLETED",
            Self::COMPLETED_WITH_ERRORS => "COMPLETED_WITH_ERRORS",
            Self::FAILED => "FAILED",
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProcessingJob {
    pub id: Uuid,
    pub job_type: String,
    pub priority: String,
    pub status: String,
    pub payload: serde_json::Value,
    pub retry_count: i32,
    pub max_retries: i32,
    pub scheduled_at: Option<DateTime<Utc>>,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,
    pub lease_expires_at: Option<DateTime<Utc>>,
    pub worker_id: Option<String>,
    pub error_details: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProcessingOutbox {
    pub id: Uuid,
    pub event_type: String,
    pub stream_name: String,
    pub payload: serde_json::Value,
    pub status: String,
    pub retry_count: i32,
    pub last_error: Option<String>,
    pub published_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}
