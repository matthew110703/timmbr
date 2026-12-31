use crate::config::DatabaseConfig;
use crate::error::{ForgeError, ForgeResult};
use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;
use tracing::info;

/// Processing tables owned by `@timmbr/core` Prisma migrations (ADR-0004).
/// Forge verifies these tables exist at startup without executing runtime DDL
/// that could drift from Prisma's migration history.
pub const REQUIRED_PROCESSING_TABLES: &[&str] = &[
    "processing_jobs",
    "processing_outbox",
    "product_imports",
    "product_import_groups",
    "product_import_issues",
    "product_import_assets",
    "product_external_references",
];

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

/// Read-only verification that Core Prisma migrations have created all required
/// processing tables before Forge starts polling jobs.
pub async fn run_migrations(pool: &PgPool) -> ForgeResult<()> {
    let mut missing = Vec::new();

    for table in REQUIRED_PROCESSING_TABLES {
        let qualified = format!("public.{table}");
        let exists: Option<String> = sqlx::query_scalar("SELECT to_regclass($1)::text")
            .bind(&qualified)
            .fetch_one(pool)
            .await
            .map_err(ForgeError::Database)?;

        if exists.is_none() {
            missing.push(*table);
        }
    }

    if !missing.is_empty() {
        return Err(ForgeError::Config(format!(
            "Missing Prisma-managed processing table(s): {}. Run `pnpm --filter @timmbr/core exec prisma migrate deploy` first (see ADR-0004).",
            missing.join(", ")
        )));
    }

    info!(
        table_count = REQUIRED_PROCESSING_TABLES.len(),
        "Verified all Prisma-managed processing tables exist"
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_required_processing_tables_manifest() {
        assert_eq!(REQUIRED_PROCESSING_TABLES.len(), 7);
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"processing_jobs"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"processing_outbox"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"product_imports"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"product_import_groups"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"product_import_issues"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"product_import_assets"));
        assert!(REQUIRED_PROCESSING_TABLES.contains(&"product_external_references"));
    }
}
