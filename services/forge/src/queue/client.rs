use crate::config::RedisConfig;
use crate::error::{ForgeError, ForgeResult};
use redis::aio::ConnectionManager;
use redis::{AsyncCommands, Client, Value};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tracing::{debug, error, info, warn};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamJobMessage {
    pub message_id: String,
    pub job_id: Uuid,
    pub job_type: String,
    pub payload: serde_json::Value,
}

#[derive(Clone)]
pub struct QueueService {
    client: Client,
    conn: ConnectionManager,
    config: RedisConfig,
}

impl QueueService {
    pub async fn new(config: RedisConfig) -> ForgeResult<Self> {
        let client = Client::open(config.url.as_str())
            .map_err(|e| ForgeError::Config(format!("Failed to parse Redis URL: {e}")))?;

        let conn = ConnectionManager::new(client.clone())
            .await
            .map_err(ForgeError::Redis)?;

        let service = Self {
            client,
            conn,
            config,
        };

        service.ensure_consumer_group().await?;
        Ok(service)
    }

    pub fn config(&self) -> &RedisConfig {
        &self.config
    }

    /// Creates consumer group if not already existing (MKSTREAM ensures stream is created if absent)
    pub async fn ensure_consumer_group(&self) -> ForgeResult<()> {
        let mut conn = self.conn.clone();
        let stream = &self.config.stream_jobs;
        let group = &self.config.consumer_group;

        let result: Result<(), redis::RedisError> = redis::cmd("XGROUP")
            .arg("CREATE")
            .arg(stream)
            .arg(group)
            .arg("0")
            .arg("MKSTREAM")
            .query_async(&mut conn)
            .await;

        match result {
            Ok(_) => {
                info!(stream = %stream, group = %group, "Created Redis Streams consumer group");
            }
            Err(e) => {
                let err_str = e.to_string();
                if err_str.contains("BUSYGROUP") {
                    debug!(stream = %stream, group = %group, "Consumer group already exists");
                } else {
                    warn!(stream = %stream, group = %group, error = %e, "Failed to create consumer group");
                    return Err(ForgeError::Redis(e));
                }
            }
        }

        Ok(())
    }

    /// Read incoming jobs from Redis Streams using consumer group
    pub async fn read_jobs(
        &self,
        count: usize,
        block_ms: usize,
    ) -> ForgeResult<Vec<StreamJobMessage>> {
        let mut conn = self.conn.clone();
        let stream = &self.config.stream_jobs;
        let group = &self.config.consumer_group;
        let consumer = &self.config.consumer_name;

        // XREADGROUP GROUP <group> <consumer> COUNT <count> BLOCK <block_ms> STREAMS <stream> >
        let result: Result<Value, redis::RedisError> = redis::cmd("XREADGROUP")
            .arg("GROUP")
            .arg(group)
            .arg(consumer)
            .arg("COUNT")
            .arg(count)
            .arg("BLOCK")
            .arg(block_ms)
            .arg("STREAMS")
            .arg(stream)
            .arg(">")
            .query_async(&mut conn)
            .await;

        match result {
            Ok(Value::Nil) => Ok(vec![]),
            Ok(Value::Array(streams)) => {
                let mut jobs = Vec::new();
                for stream_entry in streams {
                    if let Value::Array(stream_data) = stream_entry {
                        if stream_data.len() >= 2 {
                            if let Value::Array(entries) = &stream_data[1] {
                                for entry in entries {
                                    if let Some(msg) = Self::parse_stream_entry(entry) {
                                        jobs.push(msg);
                                    }
                                }
                            }
                        }
                    }
                }
                Ok(jobs)
            }
            Ok(other) => {
                debug!(unexpected = ?other, "Unexpected Redis Streams response structure");
                Ok(vec![])
            }
            Err(e) => Err(ForgeError::Redis(e)),
        }
    }

    /// Autoclaim abandoned / pending messages in the stream whose idle time exceeds min_idle_ms
    pub async fn autoclaim_jobs(
        &self,
        min_idle_ms: u64,
        count: usize,
    ) -> ForgeResult<Vec<StreamJobMessage>> {
        let mut conn = self.conn.clone();
        let stream = &self.config.stream_jobs;
        let group = &self.config.consumer_group;
        let consumer = &self.config.consumer_name;

        // XAUTOCLAIM <stream> <group> <consumer> <min_idle_ms> 0-0 COUNT <count>
        let result: Result<Value, redis::RedisError> = redis::cmd("XAUTOCLAIM")
            .arg(stream)
            .arg(group)
            .arg(consumer)
            .arg(min_idle_ms)
            .arg("0-0")
            .arg("COUNT")
            .arg(count)
            .query_async(&mut conn)
            .await;

        match result {
            Ok(Value::Array(items)) if items.len() >= 2 => {
                let mut jobs = Vec::new();
                if let Value::Array(entries) = &items[1] {
                    for entry in entries {
                        if let Some(msg) = Self::parse_stream_entry(entry) {
                            jobs.push(msg);
                        }
                    }
                }
                Ok(jobs)
            }
            Ok(Value::Nil) => Ok(vec![]),
            Ok(_) => Ok(vec![]),
            Err(e) => {
                debug!(error = %e, "XAUTOCLAIM query returned error; stream may be empty or not yet created");
                Ok(vec![])
            }
        }
    }

    fn parse_stream_entry(entry: &Value) -> Option<StreamJobMessage> {
        if let Value::Array(parts) = entry {
            if parts.len() >= 2 {
                let msg_id = match &parts[0] {
                    Value::BulkString(bytes) => String::from_utf8_lossy(bytes).to_string(),
                    Value::SimpleString(s) => s.clone(),
                    _ => return None,
                };

                let mut field_map = HashMap::new();
                if let Value::Array(fields) = &parts[1] {
                    let mut i = 0;
                    while i + 1 < fields.len() {
                        let key = match &fields[i] {
                            Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
                            Value::SimpleString(s) => s.clone(),
                            _ => "".to_string(),
                        };
                        let val = match &fields[i + 1] {
                            Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
                            Value::SimpleString(s) => s.clone(),
                            _ => "".to_string(),
                        };
                        if !key.is_empty() {
                            field_map.insert(key, val);
                        }
                        i += 2;
                    }
                }

                let job_id = field_map
                    .get("job_id")
                    .and_then(|s| Uuid::parse_str(s).ok())
                    .or_else(|| field_map.get("id").and_then(|s| Uuid::parse_str(s).ok()))?;

                let job_type = field_map
                    .get("job_type")
                    .cloned()
                    .unwrap_or_else(|| "PRODUCT_IMPORT".to_string());

                let payload = field_map
                    .get("payload")
                    .and_then(|p| serde_json::from_str(p).ok())
                    .unwrap_or_else(|| serde_json::json!({ "job_id": job_id }));

                return Some(StreamJobMessage {
                    message_id: msg_id,
                    job_id,
                    job_type,
                    payload,
                });
            }
        }
        None
    }

    /// Acknowledge message in Redis Streams
    pub async fn ack_job(&self, message_id: &str) -> ForgeResult<()> {
        let mut conn = self.conn.clone();
        let stream = &self.config.stream_jobs;
        let group = &self.config.consumer_group;

        redis::cmd("XACK")
            .arg(stream)
            .arg(group)
            .arg(message_id)
            .query_async::<()>(&mut conn)
            .await
            .map_err(ForgeError::Redis)?;

        debug!(stream = %stream, group = %group, msg_id = %message_id, "Acknowledged job message in Redis Streams");
        Ok(())
    }

    /// Send exhausted or corrupted job to Dead-Letter stream
    pub async fn send_to_dead_letter(
        &self,
        job_id: Uuid,
        reason: &str,
        payload: &serde_json::Value,
    ) -> ForgeResult<()> {
        let mut conn = self.conn.clone();
        let dead_letter_stream = &self.config.stream_dead_letter;

        let payload_str = payload.to_string();
        redis::cmd("XADD")
            .arg(dead_letter_stream)
            .arg("*")
            .arg("job_id")
            .arg(job_id.to_string())
            .arg("reason")
            .arg(reason)
            .arg("payload")
            .arg(payload_str)
            .arg("failed_at")
            .arg(chrono::Utc::now().to_rfc3339())
            .query_async::<()>(&mut conn)
            .await
            .map_err(ForgeError::Redis)?;

        warn!(
            stream = %dead_letter_stream,
            job_id = %job_id,
            reason = %reason,
            "Dispatched job to dead-letter stream"
        );
        Ok(())
    }

    /// Publish cache invalidation event over Redis Pub/Sub
    pub async fn publish_cache_invalidation(
        &self,
        product_id: &str,
        slug: &str,
    ) -> ForgeResult<()> {
        let mut conn = self.conn.clone();
        let channel = &self.config.pubsub_cache_invalidate;

        let payload = serde_json::json!({
            "productId": product_id,
            "slug": slug,
            "timestamp": chrono::Utc::now().to_rfc3339(),
            "source": "timmbr-forge"
        });

        conn.publish::<_, _, ()>(channel, payload.to_string())
            .await
            .map_err(ForgeError::Redis)?;

        debug!(channel = %channel, product_id = %product_id, "Published product cache invalidation event");
        Ok(())
    }

    /// Check connection health
    pub async fn ping(&self) -> ForgeResult<bool> {
        let mut conn = self.conn.clone();
        let res: Result<String, redis::RedisError> =
            redis::cmd("PING").query_async(&mut conn).await;
        Ok(res.map(|s| s == "PONG").unwrap_or(false))
    }
}
