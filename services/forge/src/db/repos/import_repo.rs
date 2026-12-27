use crate::db::models::import::{
    ProductExternalReference, ProductImport, ProductImportAsset, ProductImportGroup,
    ProductImportIssue,
};
use crate::error::{ForgeError, ForgeResult};
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(Clone)]
pub struct ImportRepository {
    pool: PgPool,
}

impl ImportRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub async fn get_import(&self, id: Uuid) -> ForgeResult<Option<ProductImport>> {
        let import = sqlx::query_as::<_, ProductImport>(
            r#"
            SELECT id, job_id, file_name, file_key, file_hash, file_format, mode,
                   default_status, default_inventory, status, total_groups,
                   processed_groups, successful_groups, failed_groups, warning_count,
                   error_report_key, created_by, started_at, completed_at,
                   created_at, updated_at
            FROM product_imports
            WHERE id = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(import)
    }

    pub async fn set_import_status(&self, id: Uuid, status: &str) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_imports
            SET status = $2,
                started_at = CASE WHEN started_at IS NULL AND $2 = 'PROCESSING' THEN $3 ELSE started_at END,
                updated_at = $3
            WHERE id = $1
            "#,
        )
        .bind(id)
        .bind(status)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    pub async fn set_total_groups(&self, id: Uuid, total_groups: i32) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_imports
            SET total_groups = $2,
                updated_at = $3
            WHERE id = $1
            "#,
        )
        .bind(id)
        .bind(total_groups)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    pub async fn update_progress(
        &self,
        id: Uuid,
        processed: i32,
        successful: i32,
        failed: i32,
        warnings: i32,
    ) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_imports
            SET processed_groups = $2,
                successful_groups = $3,
                failed_groups = $4,
                warning_count = $5,
                updated_at = $6
            WHERE id = $1
            "#,
        )
        .bind(id)
        .bind(processed)
        .bind(successful)
        .bind(failed)
        .bind(warnings)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    pub async fn finish_import(
        &self,
        id: Uuid,
        status: &str,
        error_report_key: Option<&str>,
    ) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_imports
            SET status = $2,
                error_report_key = COALESCE($3, error_report_key),
                completed_at = $4,
                updated_at = $4
            WHERE id = $1
            "#,
        )
        .bind(id)
        .bind(status)
        .bind(error_report_key)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    pub async fn insert_group(
        &self,
        import_id: Uuid,
        group_index: i32,
        external_ref: Option<&str>,
        slug: &str,
        title: &str,
        row_count: i32,
    ) -> ForgeResult<Uuid> {
        let id = Uuid::new_v4();
        let now = Utc::now();

        sqlx::query(
            r#"
            INSERT INTO product_import_groups (
                id, import_id, group_index, external_ref, slug, title, status, action, row_count, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', 'SKIPPED', $7, $8, $8)
            ON CONFLICT (import_id, group_index) DO UPDATE
            SET external_ref = EXCLUDED.external_ref,
                slug = EXCLUDED.slug,
                title = EXCLUDED.title,
                row_count = EXCLUDED.row_count,
                updated_at = EXCLUDED.updated_at
            "#,
        )
        .bind(id)
        .bind(import_id)
        .bind(group_index)
        .bind(external_ref)
        .bind(slug)
        .bind(title)
        .bind(row_count)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(id)
    }

    pub async fn update_group_status(
        &self,
        group_id: Uuid,
        status: &str,
        action: &str,
        product_id: Option<&str>,
        error_message: Option<&str>,
    ) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_import_groups
            SET status = $2,
                action = $3,
                product_id = $4,
                error_message = $5,
                updated_at = $6
            WHERE id = $1
            "#,
        )
        .bind(group_id)
        .bind(status)
        .bind(action)
        .bind(product_id)
        .bind(error_message)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn add_issue(
        &self,
        import_id: Uuid,
        group_id: Option<Uuid>,
        row_number: i32,
        level: &str,
        code: &str,
        message: &str,
        suggestion: Option<&str>,
        field: Option<&str>,
    ) -> ForgeResult<()> {
        let id = Uuid::new_v4();
        let now = Utc::now();

        sqlx::query(
            r#"
            INSERT INTO product_import_issues (
                id, import_id, group_id, row_number, level, code, message, suggestion, field, created_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            "#,
        )
        .bind(id)
        .bind(import_id)
        .bind(group_id)
        .bind(row_number)
        .bind(level)
        .bind(code)
        .bind(message)
        .bind(suggestion)
        .bind(field)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }

    pub async fn get_all_issues(&self, import_id: Uuid) -> ForgeResult<Vec<ProductImportIssue>> {
        let issues = sqlx::query_as::<_, ProductImportIssue>(
            r#"
            SELECT id, import_id, group_id, row_number, level, code, message, suggestion, field, created_at
            FROM product_import_issues
            WHERE import_id = $1
            ORDER BY row_number ASC, created_at ASC
            "#,
        )
        .bind(import_id)
        .fetch_all(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(issues)
    }

    pub async fn record_asset(
        &self,
        import_id: Uuid,
        group_id: Option<Uuid>,
        source_url: &str,
        target_scope: &str,
        target_identifier: &str,
    ) -> ForgeResult<Uuid> {
        let id = Uuid::new_v4();
        let now = Utc::now();

        sqlx::query(
            r#"
            INSERT INTO product_import_assets (
                id, import_id, group_id, source_url, target_scope, target_identifier, status, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7, $7)
            "#,
        )
        .bind(id)
        .bind(import_id)
        .bind(group_id)
        .bind(source_url)
        .bind(target_scope)
        .bind(target_identifier)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(id)
    }

    pub async fn update_asset_status(
        &self,
        asset_id: Uuid,
        status: &str,
        storage_key: Option<&str>,
        file_size: Option<i32>,
        mime_type: Option<&str>,
        error_message: Option<&str>,
    ) -> ForgeResult<()> {
        let now = Utc::now();
        sqlx::query(
            r#"
            UPDATE product_import_assets
            SET status = $2,
                storage_key = $3,
                file_size = $4,
                mime_type = $5,
                error_message = $6,
                updated_at = $7
            WHERE id = $1
            "#,
        )
        .bind(asset_id)
        .bind(status)
        .bind(storage_key)
        .bind(file_size)
        .bind(mime_type)
        .bind(error_message)
        .bind(now)
        .execute(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(())
    }
}
