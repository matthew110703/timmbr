use crate::config::DatabaseConfig;
use crate::error::{ForgeError, ForgeResult};
use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;
use tracing::info;

pub async fn create_pg_pool(config: &DatabaseConfig) -> ForgeResult<PgPool> {
    let pool = PgPoolOptions::new()
        .max_connections(config.max_connections)
        .min_connections(config.min_connections)
        .acquire_timeout(Duration::from_secs(config.acquire_timeout_secs))
        .connect(&config.url)
        .await
        .map_err(ForgeError::Database)?;

    info!(
        max_connections = config.max_connections,
        min_connections = config.min_connections,
        "Connected to PostgreSQL database pool"
    );

    Ok(pool)
}

pub async fn run_migrations(pool: &PgPool) -> ForgeResult<()> {
    // Run embedded migrations if needed or ensure tables exist
    let migration_sql = include_str!("../../migrations/20261104000000_init_processing_tables.sql");
    sqlx::raw_sql(migration_sql)
        .execute(pool)
        .await
        .map_err(ForgeError::Database)?;

    info!("Executed processing tables verification/migration");
    Ok(())
}
