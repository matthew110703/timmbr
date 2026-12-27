use crate::config::AppConfig;
use crate::db::models::job::ProcessingJob;
use crate::error::ForgeResult;
use crate::queue::StreamJobMessage;
use crate::workloads::{ProductImportHandler, WorkerContext, WorkloadHandler};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Semaphore;
use tokio::time::sleep;
use tracing::{debug, error, info, warn};

pub struct JobWorker {
    ctx: WorkerContext,
    shutdown: Arc<AtomicBool>,
    semaphore: Arc<Semaphore>,
    import_handler: Arc<ProductImportHandler>,
}

impl JobWorker {
    pub fn new(ctx: WorkerContext, shutdown: Arc<AtomicBool>) -> Self {
        let max_concurrency = ctx.config.limits.max_concurrent_imports;
        let semaphore = Arc::new(Semaphore::new(max_concurrency));

        Self {
            ctx,
            shutdown,
            semaphore,
            import_handler: Arc::new(ProductImportHandler),
        }
    }

    pub async fn run_loop(&self) {
        info!(
            worker_id = %self.ctx.config.redis.consumer_name,
            group = %self.ctx.config.redis.consumer_group,
            max_concurrency = self.ctx.config.limits.max_concurrent_imports,
            "Started background job worker loop"
        );

        while !self.shutdown.load(Ordering::Relaxed) {
            // Check available concurrency permit before pulling
            let permit = match self.semaphore.clone().try_acquire_owned() {
                Ok(p) => p,
                Err(_) => {
                    // All worker slots are busy; wait briefly and check shutdown
                    sleep(Duration::from_millis(500)).await;
                    continue;
                }
            };

            // First check if any pending/stalled jobs are ready to be claimed (idle > lease_duration)
            let min_idle_ms = (self.ctx.config.limits.lease_duration_secs * 1000) as u64;
            let claimed_messages = match self.ctx.queue.autoclaim_jobs(min_idle_ms, 1).await {
                Ok(msgs) if !msgs.is_empty() => msgs,
                _ => vec![],
            };

            let next_msg = if !claimed_messages.is_empty() {
                claimed_messages.into_iter().next()
            } else {
                // Otherwise read new messages from Redis Streams
                match self.ctx.queue.read_jobs(1, 2000).await {
                    Ok(messages) if !messages.is_empty() => messages.into_iter().next(),
                    Ok(_) => None,
                    Err(e) => {
                        warn!(error = %e, "Error reading from Redis Streams; retrying in 2s");
                        sleep(Duration::from_secs(2)).await;
                        None
                    }
                }
            };

            if let Some(msg) = next_msg {
                let ctx = self.ctx.clone();
                let handler = self.import_handler.clone();

                tokio::spawn(async move {
                    let _permit = permit;
                    Self::process_stream_job(ctx, handler, msg).await;
                });
            } else {
                drop(permit);
            }
        }

        info!("Worker loop shutting down gracefully");
    }

    async fn process_stream_job(
        ctx: WorkerContext,
        handler: Arc<ProductImportHandler>,
        msg: StreamJobMessage,
    ) {
        let job_id = msg.job_id;
        let worker_name = ctx.config.redis.consumer_name.clone();
        let lease_duration = ctx.config.limits.lease_duration_secs;

        info!(job_id = %job_id, job_type = %msg.job_type, "Processing stream message");

        // 1. Fetch job record from DB
        let job = match ctx.job_repo.get_job(job_id).await {
            Ok(Some(j)) => j,
            Ok(None) => {
                warn!(job_id = %job_id, "Job not found in database; acknowledging and skipping");
                let _ = ctx.queue.ack_job(&msg.message_id).await;
                return;
            }
            Err(e) => {
                error!(job_id = %job_id, error = %e, "Failed to fetch job record from database");
                return;
            }
        };

        // 2. Claim job and acquire lease
        match ctx
            .job_repo
            .claim_job(job_id, &worker_name, lease_duration)
            .await
        {
            Ok(true) => {
                debug!(job_id = %job_id, worker = %worker_name, "Successfully claimed job lease");
            }
            Ok(false) => {
                debug!(job_id = %job_id, "Job already claimed or not in claimable state; acknowledging");
                let _ = ctx.queue.ack_job(&msg.message_id).await;
                return;
            }
            Err(e) => {
                error!(job_id = %job_id, error = %e, "Failed to claim job");
                return;
            }
        }

        // 3. Start background heartbeat task to keep lease alive
        let heartbeat_stop = Arc::new(AtomicBool::new(false));
        let hb_stop_clone = heartbeat_stop.clone();
        let hb_ctx = ctx.clone();
        let hb_worker_name = worker_name.clone();
        let hb_interval = ctx.config.limits.heartbeat_interval_secs;

        let heartbeat_task = tokio::spawn(async move {
            while !hb_stop_clone.load(Ordering::Relaxed) {
                sleep(Duration::from_secs(hb_interval)).await;
                if hb_stop_clone.load(Ordering::Relaxed) {
                    break;
                }
                if let Err(e) = hb_ctx
                    .job_repo
                    .heartbeat(job_id, &hb_worker_name, lease_duration)
                    .await
                {
                    warn!(job_id = %job_id, error = %e, "Heartbeat lease renewal failed");
                }
            }
        });

        // 4. Execute workload
        let execution_result = handler.execute(&ctx, &job).await;

        // Stop heartbeat task
        heartbeat_stop.store(true, Ordering::Relaxed);
        let _ = heartbeat_task.await;

        // 5. Update job status and acknowledge message
        match execution_result {
            Ok(res) => {
                let _ = ctx
                    .job_repo
                    .complete_job(job_id, &res.final_status, res.details.as_deref())
                    .await;
                let _ = ctx.queue.ack_job(&msg.message_id).await;
                info!(job_id = %job_id, status = %res.final_status, "Job execution finished successfully");
            }
            Err(e) => {
                let err_details = format!("Job execution failed: {e}");
                error!(job_id = %job_id, error = %err_details);

                match ctx.job_repo.record_retry(job_id, &err_details).await {
                    Ok(current_retries) => {
                        if current_retries >= job.max_retries {
                            error!(
                                job_id = %job_id,
                                retries = current_retries,
                                max = job.max_retries,
                                "Job exhausted maximum retries"
                            );
                            let _ = ctx
                                .job_repo
                                .complete_job(job_id, "FAILED", Some(&err_details))
                                .await;
                            let _ = ctx
                                .queue
                                .send_to_dead_letter(job_id, &err_details, &job.payload)
                                .await;
                            let _ = ctx.queue.ack_job(&msg.message_id).await;
                        } else {
                            warn!(
                                job_id = %job_id,
                                retries = current_retries,
                                max = job.max_retries,
                                "Job recorded for retry"
                            );
                            // Do not ACK message yet; after lease duration expires, XAUTOCLAIM will redeliver it cleanly
                        }
                    }
                    Err(db_err) => {
                        error!(job_id = %job_id, error = %db_err, "Failed to record job retry in database");
                    }
                }
            }
        }
    }
}
