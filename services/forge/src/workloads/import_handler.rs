use crate::db::models::import::{ImportMode, ProductImportIssue};
use crate::db::models::job::ProcessingJob;
use crate::db::repos::catalog_repo::{ProductGroupWriteParams, VariantWriteParams};
use crate::error::{ForgeError, ForgeResult};
use crate::importer::media::MediaProcessor;
use crate::importer::parser::{CsvParser, XlsxParser};
use crate::importer::report::ErrorReportGenerator;
use crate::importer::validator::ImportValidator;
use crate::storage::StorageKeys;
use crate::workloads::{WorkerContext, WorkloadExecutionResult, WorkloadHandler};
use async_trait::async_trait;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use tracing::{debug, error, info, warn};
use uuid::Uuid;

pub struct ProductImportHandler;

#[async_trait]
impl WorkloadHandler for ProductImportHandler {
    fn job_type(&self) -> &'static str {
        "PRODUCT_IMPORT"
    }

    async fn execute(
        &self,
        ctx: &WorkerContext,
        job: &ProcessingJob,
    ) -> ForgeResult<WorkloadExecutionResult> {
        info!(job_id = %job.id, "Starting execution of Product Import workload");

        // 1. Resolve import_id from payload
        let import_id_str = job
            .payload
            .get("import_id")
            .and_then(|v| v.as_str())
            .ok_or_else(|| {
                ForgeError::Validation("Job payload missing required 'import_id'".to_string())
            })?;

        let import_id = Uuid::parse_str(import_id_str).map_err(|e| {
            ForgeError::Validation(format!("Invalid UUID for import_id '{import_id_str}': {e}"))
        })?;

        let import_record = ctx
            .import_repo
            .get_import(import_id)
            .await?
            .ok_or_else(|| {
                ForgeError::Validation(format!("ProductImport record {import_id} not found"))
            })?;

        // 2. Mark import status as PROCESSING
        ctx.import_repo
            .set_import_status(import_id, "PROCESSING")
            .await?;

        // 3. Download source file from private import bucket
        info!(
            import_id = %import_id,
            bucket = %ctx.storage.config().import_bucket,
            key = %import_record.file_key,
            "Downloading import file from private storage"
        );

        let file_bytes = match ctx
            .storage
            .get_object(&ctx.storage.config().import_bucket, &import_record.file_key)
            .await
        {
            Ok(bytes) => bytes,
            Err(e) => {
                let err_msg = format!("Failed to download import file: {e}");
                error!(error = %err_msg);
                ctx.import_repo
                    .finish_import(import_id, "FAILED", None)
                    .await?;
                return Err(ForgeError::Storage(err_msg));
            }
        };

        // 4. Verify file hash for integrity and duplicate warning
        let mut hasher = Sha256::new();
        hasher.update(&file_bytes);
        let computed_hash = hex::encode(hasher.finalize());
        if computed_hash != import_record.file_hash {
            warn!(
                stored = %import_record.file_hash,
                computed = %computed_hash,
                "File hash mismatch detected; proceeding with actual file content"
            );
        }

        // 5. Parse rows according to format
        let raw_rows = match import_record.file_format.to_uppercase().as_str() {
            "CSV" => CsvParser::parse(&file_bytes)?,
            "XLSX" | "XLS" => XlsxParser::parse(&file_bytes)?,
            other => {
                let err_msg = format!("Unsupported file format: {other}");
                ctx.import_repo
                    .finish_import(import_id, "FAILED", None)
                    .await?;
                return Err(ForgeError::Validation(err_msg));
            }
        };

        info!(import_id = %import_id, total_rows = raw_rows.len(), "Parsed raw import rows");

        // 6. Validate rows and group into product units
        let import_mode = ImportMode::from_str(&import_record.mode).unwrap_or(ImportMode::Upsert);
        let validation = ImportValidator::validate_rows(
            import_id,
            &raw_rows,
            import_mode,
            &import_record.default_status,
            import_record.default_inventory,
            &ctx.config.limits,
            &ctx.catalog_repo,
        )
        .await?;

        ctx.import_repo
            .set_total_groups(import_id, validation.total_groups as i32)
            .await?;

        // Persist validation issues
        let mut slug_by_group = HashMap::new();
        let mut ref_by_group = HashMap::new();

        for invalid in &validation.invalid_groups {
            let gid = ctx
                .import_repo
                .insert_group(
                    import_id,
                    invalid.group_index as i32,
                    invalid.external_ref.as_deref(),
                    &invalid.slug,
                    &invalid.title,
                    invalid.row_numbers.len() as i32,
                )
                .await?;

            slug_by_group.insert(gid, invalid.slug.clone());
            ref_by_group.insert(gid, invalid.external_ref.clone());

            let first_error = invalid
                .issues
                .iter()
                .find(|i| i.level == "ERROR")
                .map(|i| i.message.clone())
                .unwrap_or_else(|| "Validation failed".to_string());

            ctx.import_repo
                .update_group_status(gid, "INVALID", "SKIPPED", None, Some(&first_error))
                .await?;

            for mut issue in invalid.issues.clone() {
                issue.group_id = Some(gid);
                ctx.import_repo
                    .add_issue(
                        import_id,
                        Some(gid),
                        issue.row_number,
                        &issue.level,
                        &issue.code,
                        &issue.message,
                        issue.suggestion.as_deref(),
                        issue.field.as_deref(),
                    )
                    .await?;
            }
        }

        let media_processor = MediaProcessor::new(ctx.storage.clone(), ctx.config.limits.clone());

        let mut successful_groups = 0;
        let mut failed_groups = validation.invalid_groups.len();
        let mut total_warnings = validation.warning_count;

        // 7. Execute valid groups in batches
        let batch_size = ctx.config.limits.batch_size;
        let valid_groups = validation.valid_groups;

        for chunk in valid_groups.chunks(batch_size) {
            // Cooperative cancellation check
            if ctx.job_repo.is_cancelling(job.id).await? {
                info!(job_id = %job.id, import_id = %import_id, "Cooperative cancellation detected, aborting further processing");
                ctx.import_repo
                    .finish_import(import_id, "CANCELLED", None)
                    .await?;
                return Ok(WorkloadExecutionResult {
                    final_status: "CANCELLED".to_string(),
                    details: Some("Import execution cancelled by user request".to_string()),
                });
            }

            for group in chunk {
                let group_id = ctx
                    .import_repo
                    .insert_group(
                        import_id,
                        group.group_index as i32,
                        group.external_ref.as_deref(),
                        &group.slug,
                        &group.title,
                        group.row_numbers.len() as i32,
                    )
                    .await?;

                slug_by_group.insert(group_id, group.slug.clone());
                ref_by_group.insert(group_id, group.external_ref.clone());

                ctx.import_repo
                    .update_group_status(group_id, "PROCESSING", "PENDING", None, None)
                    .await?;

                // Download & upload product images safely
                let (product_uploaded_keys, product_img_issues) = media_processor
                    .process_images(
                        import_id,
                        Some(group_id),
                        group.row_numbers[0],
                        "PRODUCT",
                        &group.slug,
                        &group.product_image_urls,
                        &ctx.import_repo,
                    )
                    .await;

                for issue in &product_img_issues {
                    total_warnings += 1;
                    let _ = ctx
                        .import_repo
                        .add_issue(
                            import_id,
                            Some(group_id),
                            issue.row_number,
                            &issue.level,
                            &issue.code,
                            &issue.message,
                            issue.suggestion.as_deref(),
                            issue.field.as_deref(),
                        )
                        .await;
                }

                // Download & upload variant images
                let mut variant_params = Vec::new();
                let mut all_uploaded_variant_keys = Vec::new();

                for v in &group.variants {
                    let (var_img_keys, var_img_issues) = media_processor
                        .process_images(
                            import_id,
                            Some(group_id),
                            v.row_number,
                            "VARIANT",
                            &v.sku,
                            &v.image_urls,
                            &ctx.import_repo,
                        )
                        .await;

                    all_uploaded_variant_keys.extend(var_img_keys.clone());
                    for issue in &var_img_issues {
                        total_warnings += 1;
                        let _ = ctx
                            .import_repo
                            .add_issue(
                                import_id,
                                Some(group_id),
                                issue.row_number,
                                &issue.level,
                                &issue.code,
                                &issue.message,
                                issue.suggestion.as_deref(),
                                issue.field.as_deref(),
                            )
                            .await;
                    }

                    variant_params.push(VariantWriteParams {
                        sku: v.sku.clone(),
                        price: v.price,
                        compare_at_price: v.compare_at_price,
                        currency: v.currency.clone(),
                        status: v.status.clone(),
                        is_default: v.is_default,
                        inventory: v.inventory,
                        default_inventory: v.default_inventory,
                        uploaded_images: var_img_keys,
                        attributes: v.attributes.clone(),
                    });
                }

                let write_params = ProductGroupWriteParams {
                    import_id,
                    admin_id: import_record.created_by.clone(),
                    mode: import_mode,
                    external_ref: group.external_ref.clone(),
                    slug: group.slug.clone(),
                    title: group.title.clone(),
                    description: group.description.clone(),
                    short_description: group.short_description.clone(),
                    status: group.status.clone(),
                    hsn_code: group.hsn_code.clone(),
                    gst_rate: group.gst_rate,
                    brand_id: group.brand_id.clone(),
                    category_id: group.category_id.clone(),
                    image_action: group.image_action,
                    product_uploaded_images: product_uploaded_keys.clone(),
                    product_attributes: group.product_attributes.clone(),
                    variants: variant_params,
                };

                // Execute isolated transaction for this product group
                match ctx.catalog_repo.execute_product_group(write_params).await {
                    Ok(product_id) => {
                        successful_groups += 1;
                        let action = match import_mode {
                            ImportMode::CreateOnly => "CREATE",
                            ImportMode::UpdateOnly => "UPDATE",
                            ImportMode::Upsert => "UPSERT",
                        };

                        ctx.import_repo
                            .update_group_status(
                                group_id,
                                "COMPLETED",
                                action,
                                Some(&product_id),
                                None,
                            )
                            .await?;

                        // Invalidate storefront catalog cache via Redis Pub/Sub
                        if let Err(e) = ctx
                            .queue
                            .publish_cache_invalidation(&product_id, &group.slug)
                            .await
                        {
                            warn!(error = %e, product_id = %product_id, "Failed to publish cache invalidation event");
                        }
                    }
                    Err(e) => {
                        failed_groups += 1;
                        let err_msg = format!("Database execution error: {e}");
                        error!(error = %err_msg, group = %group.slug);

                        ctx.import_repo
                            .update_group_status(
                                group_id,
                                "FAILED",
                                "SKIPPED",
                                None,
                                Some(&err_msg),
                            )
                            .await?;

                        ctx.import_repo
                            .add_issue(
                                import_id,
                                Some(group_id),
                                group.row_numbers[0] as i32,
                                "ERROR",
                                "DATABASE_EXECUTION_ERROR",
                                &err_msg,
                                Some("Check database constraints or variant details"),
                                None,
                            )
                            .await?;

                        // Clean up uploaded orphaned assets from permanent media bucket
                        let mut orphaned_keys = product_uploaded_keys;
                        orphaned_keys.extend(all_uploaded_variant_keys);
                        ctx.storage
                            .cleanup_orphaned_assets(
                                &ctx.storage.config().media_bucket,
                                &orphaned_keys,
                            )
                            .await;
                    }
                }

                // Update intermediate progress
                let processed_groups = successful_groups + failed_groups;
                let _ = ctx
                    .import_repo
                    .update_progress(
                        import_id,
                        processed_groups as i32,
                        successful_groups as i32,
                        failed_groups as i32,
                        total_warnings as i32,
                    )
                    .await;
            }
        }

        // 8. Generate error report if there are issues
        let all_issues = ctx.import_repo.get_all_issues(import_id).await?;
        let mut error_report_key = None;

        if !all_issues.is_empty() {
            let report_csv =
                ErrorReportGenerator::generate_csv(&all_issues, &slug_by_group, &ref_by_group)?;
            let rep_key = StorageKeys::error_report_key(import_id);

            match ctx
                .storage
                .put_object(
                    &ctx.storage.config().import_bucket,
                    &rep_key,
                    report_csv,
                    "text/csv",
                )
                .await
            {
                Ok(_) => {
                    info!(key = %rep_key, "Uploaded error report to private import bucket");
                    error_report_key = Some(rep_key);
                }
                Err(e) => {
                    warn!(error = %e, "Failed to upload error report to private storage");
                }
            }
        }

        // 9. Determine final status
        let final_status = if successful_groups == 0 && failed_groups > 0 {
            "FAILED"
        } else if failed_groups > 0 || total_warnings > 0 {
            "COMPLETED_WITH_ERRORS"
        } else {
            "COMPLETED"
        };

        ctx.import_repo
            .finish_import(import_id, final_status, error_report_key.as_deref())
            .await?;

        info!(
            import_id = %import_id,
            final_status = %final_status,
            successful = successful_groups,
            failed = failed_groups,
            warnings = total_warnings,
            "Product import workload completed"
        );

        Ok(WorkloadExecutionResult {
            final_status: final_status.to_string(),
            details: Some(format!(
                "Successful: {successful_groups}, Failed: {failed_groups}, Warnings: {total_warnings}"
            )),
        })
    }
}
