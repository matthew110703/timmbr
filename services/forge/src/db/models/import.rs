use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ImportMode {
    #[serde(rename = "CREATE_ONLY")]
    CreateOnly,
    #[serde(rename = "UPDATE_ONLY")]
    UpdateOnly,
    #[serde(rename = "UPSERT")]
    Upsert,
}

impl ImportMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::CreateOnly => "CREATE_ONLY",
            Self::UpdateOnly => "UPDATE_ONLY",
            Self::Upsert => "UPSERT",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_uppercase().as_str() {
            "CREATE_ONLY" | "CREATE" => Some(Self::CreateOnly),
            "UPDATE_ONLY" | "UPDATE" => Some(Self::UpdateOnly),
            "UPSERT" => Some(Self::Upsert),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ImageAction {
    #[serde(rename = "KEEP")]
    Keep,
    #[serde(rename = "REPLACE")]
    Replace,
    #[serde(rename = "APPEND")]
    Append,
}

impl ImageAction {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Keep => "KEEP",
            Self::Replace => "REPLACE",
            Self::Append => "APPEND",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s.to_uppercase().trim() {
            "REPLACE" => Self::Replace,
            "APPEND" => Self::Append,
            _ => Self::Keep,
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductImport {
    pub id: Uuid,
    pub job_id: Option<Uuid>,
    pub file_name: String,
    pub file_key: String,
    pub file_hash: String,
    pub file_format: String,
    pub mode: String,
    pub default_status: String,
    pub default_inventory: i32,
    pub status: String,
    pub total_groups: i32,
    pub processed_groups: i32,
    pub successful_groups: i32,
    pub failed_groups: i32,
    pub warning_count: i32,
    pub error_report_key: Option<String>,
    pub created_by: String,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductImportGroup {
    pub id: Uuid,
    pub import_id: Uuid,
    pub group_index: i32,
    pub external_ref: Option<String>,
    pub slug: String,
    pub title: String,
    pub status: String,
    pub action: String,
    pub row_count: i32,
    pub product_id: Option<String>,
    pub error_message: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductImportIssue {
    pub id: Uuid,
    pub import_id: Uuid,
    pub group_id: Option<Uuid>,
    pub row_number: i32,
    pub level: String, // ERROR or WARNING
    pub code: String,
    pub message: String,
    pub suggestion: Option<String>,
    pub field: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductImportAsset {
    pub id: Uuid,
    pub import_id: Uuid,
    pub group_id: Option<Uuid>,
    pub source_url: String,
    pub target_scope: String, // PRODUCT or VARIANT
    pub target_identifier: String,
    pub status: String,
    pub storage_key: Option<String>,
    pub file_size: Option<i32>,
    pub mime_type: Option<String>,
    pub error_message: Option<String>,
    pub attempt_count: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductExternalReference {
    pub id: Uuid,
    pub source: String,
    pub external_id: String,
    pub product_id: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
