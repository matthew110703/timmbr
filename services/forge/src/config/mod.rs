use crate::error::{ForgeError, ForgeResult};
use std::env;

#[derive(Debug, Clone)]
pub struct ServerConfig {
    pub host: String,
    pub port: u16,
    pub log_level: String,
    pub log_format: String,
}

#[derive(Debug, Clone)]
pub struct DatabaseConfig {
    pub url: String,
    pub max_connections: u32,
    pub min_connections: u32,
    pub acquire_timeout_secs: u64,
}

#[derive(Debug, Clone)]
pub struct RedisConfig {
    pub url: String,
    pub stream_jobs: String,
    pub stream_dead_letter: String,
    pub consumer_group: String,
    pub consumer_name: String,
    pub pubsub_cache_invalidate: String,
}

#[derive(Debug, Clone)]
pub struct StorageConfig {
    pub endpoint: String,
    pub region: String,
    pub access_key_id: String,
    pub secret_access_key: String,
    pub import_bucket: String,
    pub media_bucket: String,
    pub public_url: String,
}

#[derive(Debug, Clone)]
pub struct ProcessingLimits {
    pub max_products_per_import: usize,
    pub max_variants_per_product: usize,
    pub max_concurrent_imports: usize,
    pub batch_size: usize,
    pub default_initial_inventory: i32,
    pub max_retry_attempts: u32,
    pub max_image_size_bytes: usize,
    pub image_download_timeout_secs: u64,
    pub max_concurrent_image_downloads: usize,
    pub lease_duration_secs: i64,
    pub heartbeat_interval_secs: u64,
    pub claim_check_interval_secs: u64,
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub server: ServerConfig,
    pub database: DatabaseConfig,
    pub redis: RedisConfig,
    pub storage: StorageConfig,
    pub limits: ProcessingLimits,
}

impl AppConfig {
    pub fn load_from_env() -> ForgeResult<Self> {
        let _ = dotenvy::dotenv();

        let server = ServerConfig {
            host: env::var("HOST").unwrap_or_else(|_| "0.0.0.0".to_string()),
            port: env::var("PORT")
                .unwrap_or_else(|_| "8001".to_string())
                .parse()
                .map_err(|e| ForgeError::Config(format!("Invalid PORT: {e}")))?,
            log_level: env::var("LOG_LEVEL").unwrap_or_else(|_| "info".to_string()),
            log_format: env::var("LOG_FORMAT").unwrap_or_else(|_| "pretty".to_string()),
        };

        let database = DatabaseConfig {
            url: env::var("DATABASE_URL").unwrap_or_else(|_| {
                "postgresql://timmbr:timmbr@localhost:5432/timmbr_dev".to_string()
            }),
            max_connections: env::var("DB_MAX_CONNECTIONS")
                .unwrap_or_else(|_| "10".to_string())
                .parse()
                .unwrap_or(10),
            min_connections: env::var("DB_MIN_CONNECTIONS")
                .unwrap_or_else(|_| "2".to_string())
                .parse()
                .unwrap_or(2),
            acquire_timeout_secs: env::var("DB_ACQUIRE_TIMEOUT_SECS")
                .unwrap_or_else(|_| "30".to_string())
                .parse()
                .unwrap_or(30),
        };

        let hostname = env::var("HOSTNAME").unwrap_or_else(|_| "local".to_string());
        let redis = RedisConfig {
            url: env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string()),
            stream_jobs: env::var("REDIS_STREAM_JOBS")
                .unwrap_or_else(|_| "timmbr:processing:jobs".to_string()),
            stream_dead_letter: env::var("REDIS_STREAM_DEAD_LETTER")
                .unwrap_or_else(|_| "timmbr:processing:dead-letter".to_string()),
            consumer_group: env::var("REDIS_CONSUMER_GROUP")
                .unwrap_or_else(|_| "forge-workers".to_string()),
            consumer_name: env::var("REDIS_CONSUMER_NAME")
                .unwrap_or_else(|_| format!("forge-worker-{hostname}")),
            pubsub_cache_invalidate: env::var("REDIS_PUBSUB_CACHE_INVALIDATE")
                .unwrap_or_else(|_| "timmbr:cache:invalidate:product".to_string()),
        };

        let storage = StorageConfig {
            endpoint: env::var("STORAGE_ENDPOINT").unwrap_or_default(),
            region: env::var("STORAGE_REGION").unwrap_or_else(|_| "auto".to_string()),
            access_key_id: env::var("STORAGE_ACCESS_KEY_ID").unwrap_or_default(),
            secret_access_key: env::var("STORAGE_SECRET_ACCESS_KEY").unwrap_or_default(),
            import_bucket: env::var("STORAGE_IMPORT_BUCKET")
                .unwrap_or_else(|_| "timmbr-imports-private".to_string()),
            media_bucket: env::var("STORAGE_MEDIA_BUCKET")
                .unwrap_or_else(|_| "timmbr-media".to_string()),
            public_url: env::var("STORAGE_PUBLIC_URL")
                .unwrap_or_else(|_| "https://media.timmbr.com".to_string()),
        };

        let limits = ProcessingLimits {
            max_products_per_import: env::var("MAX_PRODUCTS_PER_IMPORT")
                .unwrap_or_else(|_| "50".to_string())
                .parse()
                .unwrap_or(50),
            max_variants_per_product: env::var("MAX_VARIANTS_PER_PRODUCT")
                .unwrap_or_else(|_| "20".to_string())
                .parse()
                .unwrap_or(20),
            max_concurrent_imports: env::var("MAX_CONCURRENT_IMPORTS")
                .unwrap_or_else(|_| "2".to_string())
                .parse()
                .unwrap_or(2),
            batch_size: env::var("IMPORT_BATCH_SIZE")
                .unwrap_or_else(|_| "10".to_string())
                .parse()
                .unwrap_or(10),
            default_initial_inventory: env::var("DEFAULT_INITIAL_INVENTORY")
                .unwrap_or_else(|_| "25".to_string())
                .parse()
                .unwrap_or(25),
            max_retry_attempts: env::var("MAX_RETRY_ATTEMPTS")
                .unwrap_or_else(|_| "3".to_string())
                .parse()
                .unwrap_or(3),
            max_image_size_bytes: env::var("MAX_IMAGE_SIZE_BYTES")
                .unwrap_or_else(|_| (10 * 1024 * 1024).to_string())
                .parse()
                .unwrap_or(10 * 1024 * 1024),
            image_download_timeout_secs: env::var("IMAGE_DOWNLOAD_TIMEOUT_SECS")
                .unwrap_or_else(|_| "10".to_string())
                .parse()
                .unwrap_or(10),
            max_concurrent_image_downloads: env::var("MAX_CONCURRENT_IMAGE_DOWNLOADS")
                .unwrap_or_else(|_| "5".to_string())
                .parse()
                .unwrap_or(5),
            lease_duration_secs: env::var("LEASE_DURATION_SECS")
                .unwrap_or_else(|_| "60".to_string())
                .parse()
                .unwrap_or(60),
            heartbeat_interval_secs: env::var("HEARTBEAT_INTERVAL_SECS")
                .unwrap_or_else(|_| "15".to_string())
                .parse()
                .unwrap_or(15),
            claim_check_interval_secs: env::var("CLAIM_CHECK_INTERVAL_SECS")
                .unwrap_or_else(|_| "30".to_string())
                .parse()
                .unwrap_or(30),
        };

        Ok(Self {
            server,
            database,
            redis,
            storage,
            limits,
        })
    }
}
