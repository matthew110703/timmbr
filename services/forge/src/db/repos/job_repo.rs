use crate::db::models::job::ProcessingJob;
use crate::error::{ForgeError, ForgeResult};
use chrono::{Duration, Utc};
use sqlx::PgPool;
use tracing::debug;
use uuid::Uuid;

#[derive(Clone)]
pub struct JobRepository {
    pool: PgPool,
}

impl JobRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub async fn get_job(&self, id: Uuid) -> ForgeResult<Option<ProcessingJob>> {
        let job = sqlx::query_as::<_, ProcessingJob>(
            r#"
            SELECT id, job_type, priority, status, payload, retry_count, max_retries,
                   scheduled_at, started_at, completed_at, lease_expires_at, worker_id,
                   error_details, created_at, updated_at
            FROM processing_jobs
            WHERE id = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(job)
    }

    /// Claim job for worker with lease expiry
    pub async fn claim_job(
        &self,
        id: Uuid,
        worker_id: &str,
        lease_duration_secs: i64,
    ) -> ForgeResult<bool> {
        let now = Utc::now();
        let lease_expires = now + Duration::seconds(lease_duration_secs);

        let rows_affected = sqlx::query(
            r#"
            UPDATE processing_jobs
            SET status = 'PROCESSING',
                worker_id = $2,
                started_at = COALESCE(started_at, $3),
                lease_expires_at = $4,
                updated_at = $3
            WHERE id = $1 AND (status = 'QUEUED' OR (status = 'PROCESSING' AND lease_expires_at < $3))
            "#,
        )
        .bind(id)
        .bind(worker_id)
        .bind(now)
        .bind(lease_expires)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?
        .rows_affected();

        Ok(rows_affected > 0)
    }

    /// Heartbeat: renew lease
    pub async fn heartbeat(
        &self,
        id: Uuid,
        worker_id: &str,
        lease_duration_secs: i64,
    ) -> ForgeResult<bool> {
        let now = Utc::now();
        let lease_expires = now + Duration::seconds(lease_duration_secs);

        let rows_affected = sqlx::query(
            r#"
            UPDATE processing_jobs
            SET lease_expires_at = $3,
                updated_at = $2
            WHERE id = $1 AND worker_id = $4 AND status = 'PROCESSING'
            "#,
        )
        .bind(id)
        .bind(now)
        .bind(lease_expires)
        .bind(worker_id)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?
        .rows_affected();

        debug!(job_id = %id, renewed = (rows_affected > 0), "Heartbeat lease renewed");
        Ok(rows_affected > 0)
    }

    /// Check if job status transitioned to CANCELLING or CANCELLED
    pub async fn is_cancelling(&self, id: Uuid) -> ForgeResult<bool> {
        let record = sqlx::query_scalar::<_, String>(
            r#"
            SELECT status FROM processing_jobs WHERE id = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        match record {
            Some(s) => Ok(s == "CANCELLING" || s == "CANCELLED"),
            None => Ok(false),
        }
    }

    /// Record retry attempt for an expired lease ONLY if the job is still PROCESSING
    /// with an expired lease (prevents clobbering renewed or completed jobs).
    pub async fn record_expired_lease_retry(
        &self,
        id: Uuid,
        error_details: &str,
    ) -> ForgeResult<Option<i32>> {
        let now = Utc::now();
        let retry_count: Option<i32> = sqlx::query_scalar(
            r#"
            UPDATE processing_jobs
            SET status = 'QUEUED',
                retry_count = retry_count + 1,
                lease_expires_at = NULL,
                error_details = $2,
                updated_at = $3
            WHERE id = $1
              AND status = 'PROCESSING'
              AND lease_expires_at < $3
            RETURNING retry_count
            "#,
        )
        .bind(id)
        .bind(error_details)
        .bind(now)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(retry_count)
    }

    /// Record retry attempt: increments retry_count atomically and resets status to QUEUED
    pub async fn record_retry(&self, id: Uuid, error_details: &str) -> ForgeResult<i32> {
        let now = Utc::now();
        let retry_count: i32 = sqlx::query_scalar(
            r#"
            UPDATE processing_jobs
            SET status = 'QUEUED',
                retry_count = retry_count + 1,
                lease_expires_at = NULL,
                error_details = $2,
                updated_at = $3
            WHERE id = $1
            RETURNING retry_count
            "#,
        )
        .bind(id)
        .bind(error_details)
        .bind(now)
        .fetch_one(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(retry_count)
    }

    /// Complete job
    pub async fn complete_job(
        &self,
        id: Uuid,
        status: &str,
        error_details: Option<&str>,
    ) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE processing_jobs
            SET status = $2,
                completed_at = $3,
                lease_expires_at = NULL,
                error_details = $4,
                updated_at = $3
            WHERE id = $1
            "#,
        )
        .bind(id)
        .bind(status)
        .bind(now)
        .bind(error_details)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    /// Find jobs whose lease expired (abandoned workers)
    pub async fn find_expired_leases(&self, limit: i64) -> ForgeResult<Vec<ProcessingJob>> {
        let now = Utc::now();
        let jobs = sqlx::query_as::<_, ProcessingJob>(
            r#"
            SELECT id, job_type, priority, status, payload, retry_count, max_retries,
                   scheduled_at, started_at, completed_at, lease_expires_at, worker_id,
                   error_details, created_at, updated_at
            FROM processing_jobs
            WHERE status = 'PROCESSING' AND lease_expires_at < $1
            LIMIT $2
            "#,
        )
        .bind(now)
        .bind(limit)
        .fetch_all(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(jobs)
    }
}
