pub mod import_handler;

use crate::config::AppConfig;
use crate::db::models::job::ProcessingJob;
use crate::db::repos::{CatalogRepository, ImportRepository, JobRepository};
use crate::error::ForgeResult;
use crate::queue::QueueService;
use crate::storage::StorageService;
use async_trait::async_trait;
use std::sync::Arc;

#[derive(Clone)]
pub struct WorkerContext {
    pub config: Arc<AppConfig>,
    pub job_repo: JobRepository,
    pub import_repo: ImportRepository,
    pub catalog_repo: CatalogRepository,
    pub storage: StorageService,
    pub queue: QueueService,
}

#[derive(Debug, Clone)]
pub struct WorkloadExecutionResult {
    pub final_status: String,
    pub details: Option<String>,
}

#[async_trait]
pub trait WorkloadHandler: Send + Sync {
    fn job_type(&self) -> &'static str;

    async fn execute(
        &self,
        ctx: &WorkerContext,
        job: &ProcessingJob,
    ) -> ForgeResult<WorkloadExecutionResult>;
}

pub use import_handler::ProductImportHandler;
