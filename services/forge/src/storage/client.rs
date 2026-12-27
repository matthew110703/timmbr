use crate::config::StorageConfig;
use crate::error::{ForgeError, ForgeResult};
use aws_config::BehaviorVersion;
use aws_sdk_s3::config::{Credentials, Region};
use aws_sdk_s3::primitives::ByteStream;
use aws_sdk_s3::Client as S3Client;
use bytes::Bytes;
use tracing::{debug, info, warn};

#[derive(Clone)]
pub struct StorageService {
    client: Option<S3Client>,
    config: StorageConfig,
}

impl StorageService {
    pub async fn new(config: StorageConfig) -> Self {
        if config.endpoint.is_empty() || config.access_key_id.is_empty() {
            warn!("Storage endpoint or credentials not configured. R2 storage operations will run in mock/local fallback mode.");
            return Self {
                client: None,
                config,
            };
        }

        let creds = Credentials::new(
            &config.access_key_id,
            &config.secret_access_key,
            None,
            None,
            "timmbr-forge",
        );

        let s3_config = aws_sdk_s3::config::Builder::new()
            .behavior_version(BehaviorVersion::latest())
            .endpoint_url(&config.endpoint)
            .region(Region::new(config.region.clone()))
            .credentials_provider(creds)
            .force_path_style(true)
            .build();

        let client = S3Client::from_conf(s3_config);
        info!(
            endpoint = %config.endpoint,
            import_bucket = %config.import_bucket,
            media_bucket = %config.media_bucket,
            "Initialized S3 / R2 storage client"
        );

        Self {
            client: Some(client),
            config,
        }
    }

    pub fn config(&self) -> &StorageConfig {
        &self.config
    }

    pub async fn get_object(&self, bucket: &str, key: &str) -> ForgeResult<Bytes> {
        let client = match &self.client {
            Some(c) => c,
            None => {
                // If storage credentials are not provided in local dev, check if local file exists
                if let Ok(data) = std::fs::read(key) {
                    return Ok(Bytes::from(data));
                }
                return Err(ForgeError::Storage(format!(
                    "Cannot download '{key}' from '{bucket}': S3 client not configured and local file not found"
                )));
            }
        };

        debug!(bucket = %bucket, key = %key, "Downloading object from storage");
        let resp = client
            .get_object()
            .bucket(bucket)
            .key(key)
            .send()
            .await
            .map_err(|e| {
                ForgeError::Storage(format!("Failed to get object {key} from {bucket}: {e}"))
            })?;

        let bytes = resp
            .body
            .collect()
            .await
            .map_err(|e| ForgeError::Storage(format!("Failed to stream body for {key}: {e}")))?
            .into_bytes();

        Ok(bytes)
    }

    pub async fn put_object(
        &self,
        bucket: &str,
        key: &str,
        data: Vec<u8>,
        content_type: &str,
    ) -> ForgeResult<()> {
        let client = match &self.client {
            Some(c) => c,
            None => {
                debug!(bucket = %bucket, key = %key, "Mock upload completed (no S3 configured)");
                return Ok(());
            }
        };

        debug!(
            bucket = %bucket,
            key = %key,
            size = data.len(),
            content_type = %content_type,
            "Uploading object to storage"
        );

        client
            .put_object()
            .bucket(bucket)
            .key(key)
            .body(ByteStream::from(data))
            .content_type(content_type)
            .send()
            .await
            .map_err(|e| {
                ForgeError::Storage(format!("Failed to upload object {key} to {bucket}: {e}"))
            })?;

        Ok(())
    }

    pub async fn delete_object(&self, bucket: &str, key: &str) -> ForgeResult<()> {
        let client = match &self.client {
            Some(c) => c,
            None => return Ok(()),
        };

        debug!(bucket = %bucket, key = %key, "Deleting object from storage");
        client
            .delete_object()
            .bucket(bucket)
            .key(key)
            .send()
            .await
            .map_err(|e| {
                ForgeError::Storage(format!("Failed to delete object {key} from {bucket}: {e}"))
            })?;

        Ok(())
    }

    pub async fn cleanup_orphaned_assets(&self, bucket: &str, keys: &[String]) {
        for key in keys {
            if let Err(e) = self.delete_object(bucket, key).await {
                warn!(bucket = %bucket, key = %key, error = %e, "Failed to clean up orphaned asset");
            }
        }
    }
}
