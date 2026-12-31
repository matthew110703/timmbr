use crate::workloads::WorkerContext;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::time::sleep;
use tracing::{info, warn};

pub struct LeaseRecoveryManager {
    ctx: WorkerContext,
    shutdown: Arc<AtomicBool>,
}

impl LeaseRecoveryManager {
    pub fn new(ctx: WorkerContext, shutdown: Arc<AtomicBool>) -> Self {
        Self { ctx, shutdown }
    }

    pub async fn run_loop(&self) {
        let interval_secs = self.ctx.config.limits.claim_check_interval_secs;
        info!(
            interval = %interval_secs,
            "Started background lease recovery scanner"
        );

        while !self.shutdown.load(Ordering::Relaxed) {
            sleep(Duration::from_secs(interval_secs)).await;
            if self.shutdown.load(Ordering::Relaxed) {
                break;
            }

            match self.ctx.job_repo.find_expired_leases(10).await {
                Ok(expired_jobs) => {
                    for job in expired_jobs {
                        warn!(
                            job_id = %job.id,
                            worker = ?job.worker_id,
                            lease_expires = ?job.lease_expires_at,
                            "Detected abandoned job with expired lease"
                        );

                        // Increment retry count atomically ONLY if still PROCESSING with expired lease
                        match self
                            .ctx
                            .job_repo
                            .record_expired_lease_retry(
                                job.id,
                                "Lease expired; requeued by recovery scanner",
                            )
                            .await
                        {
                            Ok(Some(retries)) if retries >= job.max_retries => {
                                warn!(job_id = %job.id, retries = retries, "Abandoned job exhausted max retries");
                                let _ = self
                                    .ctx
                                    .job_repo
                                    .complete_job(
                                        job.id,
                                        "FAILED",
                                        Some("Lease expired and max retries exhausted"),
                                    )
                                    .await;
                                let _ = self
                                    .ctx
                                    .queue
                                    .send_to_dead_letter(
                                        job.id,
                                        "Lease expired; retries exhausted",
                                        &job.payload,
                                    )
                                    .await;
                            }
                            Ok(Some(retries)) => {
                                info!(job_id = %job.id, retries = retries, "Abandoned job lease reset to QUEUED");
                            }
                            Ok(None) => {
                                info!(job_id = %job.id, "Skipped lease recovery; job was renewed or already completed");
                            }
                            Err(e) => {
                                warn!(job_id = %job.id, error = %e, "Failed to record retry on abandoned job");
                            }
                        }
                    }
                }
                Err(e) => {
                    warn!(error = %e, "Failed to query expired job leases");
                }
            }
        }

        info!("Lease recovery scanner shutting down gracefully");
    }
}
