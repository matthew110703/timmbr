use crate::config::ProcessingLimits;
use crate::db::models::import::ProductImportIssue;
use crate::db::repos::import_repo::ImportRepository;
use crate::error::ForgeResult;
use crate::importer::media::downloader::SsrfSafeDownloader;
use crate::storage::{StorageKeys, StorageService};
use std::sync::Arc;
use tracing::{debug, warn};
use uuid::Uuid;

pub struct MediaProcessor {
    downloader: SsrfSafeDownloader,
    storage: StorageService,
    limits: ProcessingLimits,
}

impl MediaProcessor {
    pub fn new(storage: StorageService, limits: ProcessingLimits) -> Self {
        let downloader = SsrfSafeDownloader::new(
            limits.max_image_size_bytes,
            limits.image_download_timeout_secs,
        );

        Self {
            downloader,
            storage,
            limits,
        }
    }

    /// Process a batch of image URLs for a target scope (PRODUCT or VARIANT)
    #[allow(clippy::too_many_arguments)]
    pub async fn process_images(
        &self,
        import_id: Uuid,
        group_id: Option<Uuid>,
        row_number: usize,
        target_scope: &str,
        target_identifier: &str,
        urls: &[String],
        import_repo: &ImportRepository,
    ) -> (Vec<String>, Vec<ProductImportIssue>) {
        let mut storage_keys = Vec::new();
        let mut issues = Vec::new();

        for url in urls {
            if url.trim().is_empty() {
                continue;
            }

            // 1. Record asset in DB
            let asset_id = match import_repo
                .record_asset(import_id, group_id, url, target_scope, target_identifier)
                .await
            {
                Ok(id) => Some(id),
                Err(e) => {
                    warn!(error = %e, url = %url, "Failed to record asset entity");
                    None
                }
            };

            // 2. Download with SSRF safety & magic byte sniffing
            match self.downloader.download(url).await {
                Ok((bytes, ext)) => {
                    let key = StorageKeys::product_media_key(ext);
                    let content_type = match ext {
                        "jpg" => "image/jpeg",
                        "png" => "image/png",
                        "webp" => "image/webp",
                        "avif" => "image/avif",
                        "gif" => "image/gif",
                        _ => "application/octet-stream",
                    };

                    // 3. Upload to permanent media bucket
                    match self
                        .storage
                        .put_object(
                            &self.storage.config().media_bucket,
                            &key,
                            bytes.to_vec(),
                            content_type,
                        )
                        .await
                    {
                        Ok(_) => {
                            if let Some(aid) = asset_id {
                                let _ = import_repo
                                    .update_asset_status(
                                        aid,
                                        "UPLOADED",
                                        Some(&key),
                                        Some(bytes.len() as i32),
                                        Some(content_type),
                                        None,
                                    )
                                    .await;
                            }
                            storage_keys.push(key);
                        }
                        Err(e) => {
                            let err_msg = format!("Failed to upload image from '{url}' to R2: {e}");
                            warn!(error = %err_msg);
                            if let Some(aid) = asset_id {
                                let _ = import_repo
                                    .update_asset_status(
                                        aid,
                                        "FAILED",
                                        None,
                                        None,
                                        None,
                                        Some(&err_msg),
                                    )
                                    .await;
                            }
                            issues.push(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id,
                                row_number: row_number as i32,
                                level: "WARNING".to_string(),
                                code: "IMAGE_UPLOAD_FAILED".to_string(),
                                message: err_msg,
                                suggestion: Some(
                                    "Check storage credentials and permissions".to_string(),
                                ),
                                field: Some(format!("{target_scope}_image_urls")),
                                created_at: chrono::Utc::now(),
                            });
                        }
                    }
                }
                Err(e) => {
                    let err_msg = format!("Image download failed for '{url}': {e}");
                    warn!(error = %err_msg);
                    if let Some(aid) = asset_id {
                        let _ = import_repo
                            .update_asset_status(aid, "FAILED", None, None, None, Some(&err_msg))
                            .await;
                    }
                    issues.push(ProductImportIssue {
                        id: Uuid::new_v4(),
                        import_id,
                        group_id,
                        row_number: row_number as i32,
                        level: "WARNING".to_string(),
                        code: "IMAGE_DOWNLOAD_FAILED".to_string(),
                        message: err_msg,
                        suggestion: Some("Verify image URL is publicly accessible".to_string()),
                        field: Some(format!("{target_scope}_image_urls")),
                        created_at: chrono::Utc::now(),
                    });
                }
            }
        }

        (storage_keys, issues)
    }
}
