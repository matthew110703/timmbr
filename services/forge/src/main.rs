#![allow(dead_code, unused_imports)]

mod config;
mod db;
mod error;
mod importer;
mod queue;
mod runner;
mod server;
mod storage;
mod workloads;

use config::AppConfig;
use db::pool::{create_pg_pool, run_migrations};
use db::repos::{CatalogRepository, ImportRepository, JobRepository};
use error::ForgeResult;
use queue::QueueService;
use runner::{JobWorker, LeaseRecoveryManager};
use server::start_http_server;
use server::state::AppState;
use storage::StorageService;
use workloads::WorkerContext;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tracing::{error, info};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

#[tokio::main]
async fn main() -> ForgeResult<()> {
    // 1. Initialize configuration
    let config = Arc::new(AppConfig::load_from_env()?);

    // 2. Initialize structured logging
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new(&config.server.log_level));

    if config.server.log_format == "json" {
        tracing_subscriber::registry()
            .with(filter)
            .with(tracing_subscriber::fmt::layer().json())
            .init();
    } else {
        tracing_subscriber::registry()
            .with(filter)
            .with(tracing_subscriber::fmt::layer().pretty())
            .init();
    }

    info!(
        service = "timmbr-forge",
        version = env!("CARGO_PKG_VERSION"),
        port = config.server.port,
        "Starting Timmbr Forge background processing service"
    );

    // 3. Connect to PostgreSQL
    let pg_pool = match create_pg_pool(&config.database).await {
        Ok(pool) => pool,
        Err(e) => {
            error!(error = %e, "Failed to connect to PostgreSQL; verify DATABASE_URL and running postgres instance");
            return Err(e);
        }
    };

    // Run processing tables verification/migration
    if let Err(e) = run_migrations(&pg_pool).await {
        error!(error = %e, "Failed to verify or initialize processing database tables");
        return Err(e);
    }

    // 4. Connect to Redis and ensure consumer group exists
    let queue = match QueueService::new(config.redis.clone()).await {
        Ok(q) => q,
        Err(e) => {
            error!(error = %e, "Failed to initialize Redis queue service; verify REDIS_URL");
            return Err(e);
        }
    };

    // 5. Initialize S3 / R2 storage client
    let storage = StorageService::new(config.storage.clone()).await;

    // 6. Build repositories and worker context
    let job_repo = JobRepository::new(pg_pool.clone());
    let import_repo = ImportRepository::new(pg_pool.clone());
    let catalog_repo = CatalogRepository::new(pg_pool.clone());

    let ctx = WorkerContext {
        config: config.clone(),
        job_repo,
        import_repo,
        catalog_repo,
        storage,
        queue,
    };

    // 7. Setup graceful shutdown synchronization
    let shutdown_flag = Arc::new(AtomicBool::new(false));

    // Handle Ctrl+C signal
    let shutdown_signal = shutdown_flag.clone();
    tokio::spawn(async move {
        match tokio::signal::ctrl_c().await {
            Ok(()) => {
                info!("Received shutdown signal (Ctrl+C), initiating graceful shutdown");
                shutdown_signal.store(true, Ordering::Relaxed);
            }
            Err(err) => {
                error!(error = %err, "Failed to listen for shutdown signal");
            }
        }
    });

    // 8. Start background components
    let worker = JobWorker::new(ctx.clone(), shutdown_flag.clone());
    let recovery = LeaseRecoveryManager::new(ctx.clone(), shutdown_flag.clone());
    let app_state = AppState::new(ctx.clone());

    // Spawn worker loop
    let worker_handle = tokio::spawn(async move {
        worker.run_loop().await;
    });

    // Spawn lease recovery scanner
    let recovery_handle = tokio::spawn(async move {
        recovery.run_loop().await;
    });

    // Spawn internal HTTP server
    let server_handle = tokio::spawn(async move {
        if let Err(e) = start_http_server(app_state, shutdown_flag).await {
            error!(error = %e, "Internal HTTP server encountered an error");
        }
    });

    // Await all services
    let _ = tokio::join!(worker_handle, recovery_handle, server_handle);

    info!("Timmbr Forge service shut down cleanly");
    Ok(())
}
