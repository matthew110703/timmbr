# Timmbr Forge (`timmbr-forge`)

Timmbr Forge is a dedicated background processing service written in **Rust**, designed to handle resource-intensive, long-running, and asynchronous operations for the Timmbr platform without increasing the responsibilities of the existing NestJS backend (`timmbr-core`).

**Governing Architectural Principle:** Rust owns background execution, NestJS owns public application interfaces and admin authorization, and PostgreSQL remains the single source of truth.

---

## Features

- **Asynchronous Workloads:** Event-driven background job processing powered by **Redis Streams** with consumer groups (`XREADGROUP`, `XACK`, `XAUTOCLAIM`).
- **Bulk Product Import (CSV & XLSX):**
  - High-performance streaming parsers for CSV and Excel (.xlsx) using `calamine` and `csv`.
  - Single row per variant representation with automatic product grouping.
  - Partial validation: valid product groups proceed while invalid groups are isolated and reported.
  - Modes: `CREATE_ONLY`, `UPDATE_ONLY`, and `UPSERT`.
  - Transactional failure isolation: each product group executes inside an independent PostgreSQL transaction.
  - Preserves untouched variants and omitted optional fields during updates.
  - Strict catalog invariant protection: unique SKUs, single default variant, category/brand checks, and attribute type/scope validation.
  - Concurrency-safe inventory updates with row locking (`SELECT ... FOR UPDATE`) and audit trail (`InventoryTransaction` with type `ADJUSTMENT`).
  - Zero modification to `ProductListing`: respects authoritative PostgreSQL triggers (`refresh_product_listing()`).
- **SSRF-Safe Media Ingestion:**
  - Enforces HTTP/HTTPS protocol checks and pre-request DNS resolution.
  - Blocks private (RFC 1918), loopback, link-local, cloud metadata (`169.254.169.254`), and multicast addresses.
  - Re-evaluates destination IPs on redirects.
  - Validates image magic bytes (JPEG, PNG, WebP, AVIF, GIF).
  - Streams downloads with strict size limits (10MB default) and uploads to Cloudflare R2 / S3 permanent media buckets with automatic orphaned asset cleanup.
- **Cache Invalidation:** Publishes real-time cache invalidation events to NestJS instances over Redis Pub/Sub (`timmbr:cache:invalidate:product`) upon successful transaction commit.
- **Reliability & Crash Recovery:**
  - Lease-based job heartbeat to detect and recover from worker crashes.
  - Cooperative cancellation: checks cancellation requests between batches.
  - Generates downloadable CSV error reports with row numbers, error codes, and suggested corrections.
- **Internal Health & Observability:**
  - Internal Axum HTTP server (`:8001`) with `/health/live` and `/health/ready` (probes DB and Redis).
  - Downloadable sample templates: `/templates/csv` and `/templates/xlsx`.
  - Structured logging with `tracing` and `tracing-subscriber`.

---

## Architecture Overview

```
NestJS API / Admin Console
        │
        ▼ (Uploads file to private R2 bucket & creates job)
PostgreSQL DB (processing_jobs & processing_outbox)
        │
        ▼ (Dispatched to Redis Streams)
Redis Streams (timmbr:processing:jobs)
        │
        ▼ (XREADGROUP with consumer group 'forge-workers')
Timmbr Forge (Rust Worker)
   ├── Stream Consumer & Concurrency Limiter
   ├── File Downloader (R2 Private Import Bucket)
   ├── Streaming Parser (CSV / XLSX)
   ├── Validation & Preview Engine
   ├── SSRF-Safe Image Downloader
   ├── Image Uploader (R2 Media Bucket: products/<uuid>.<ext>)
   ├── Product Group Transaction Engine (PostgreSQL)
   ├── Cache Invalidation Publisher (Redis Pub/Sub)
   └── CSV Error Report Generator (R2 Private Import Bucket)
```

---

## Directory Structure

```
timmbr-forge/
├── Cargo.toml
├── .env.example
├── .gitignore
├── README.md
├── migrations/
│   └── 20261104000000_init_processing_tables.sql
└── src/
    ├── main.rs                 # CLI entrypoint, graceful shutdown, runtime init
    ├── config/                 # Typed environment configuration & defaults
    ├── error.rs                # Error types with thiserror
    ├── db/                     # SQLx PostgreSQL pool, models, and repositories
    │   ├── pool.rs             # Connection pool & migration runner
    │   ├── models/             # Job, Import, and Catalog DB structs
    │   └── repos/              # JobRepository, ImportRepository, CatalogRepository
    ├── queue/                  # Redis Streams consumer, outbox, and pub/sub
    ├── storage/                # Cloudflare R2 / AWS S3 client & key helpers
    ├── importer/               # Product import engine
    │   ├── types.rs            # Raw and parsed product group structures
    │   ├── parser/             # CSV and XLSX parsers
    │   ├── validator/          # Rule validation and preview generator
    │   ├── media/              # SSRF-safe downloader and media processor
    │   ├── template/           # Downloadable CSV/XLSX template generator
    │   └── report/             # CSV error report generator
    ├── runner/                 # JobWorker loop and lease recovery manager
    ├── server/                 # Axum internal HTTP server (:8001)
    └── workloads/              # WorkloadHandler trait and ProductImportHandler
```

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Server & Health Endpoints
PORT=8001
HOST=0.0.0.0
LOG_LEVEL=info
LOG_FORMAT=pretty # pretty | json

# PostgreSQL
DATABASE_URL=postgresql://timmbr:timmbr@localhost:5432/timmbr_dev
DB_MAX_CONNECTIONS=10
DB_MIN_CONNECTIONS=2

# Redis
REDIS_URL=redis://127.0.0.1:6379
REDIS_STREAM_JOBS=timmbr:processing:jobs
REDIS_STREAM_DEAD_LETTER=timmbr:processing:dead-letter
REDIS_CONSUMER_GROUP=forge-workers
REDIS_CONSUMER_NAME=forge-worker-local

# Cloudflare R2 / S3
STORAGE_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
STORAGE_REGION=auto
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_IMPORT_BUCKET=timmbr-imports-private
STORAGE_MEDIA_BUCKET=timmbr-media
STORAGE_PUBLIC_URL=https://media.timmbr.com

# Processing Limits
MAX_PRODUCTS_PER_IMPORT=50
MAX_VARIANTS_PER_PRODUCT=20
MAX_CONCURRENT_IMPORTS=2
IMPORT_BATCH_SIZE=10
DEFAULT_INITIAL_INVENTORY=25
MAX_RETRY_ATTEMPTS=3
```

---

## Building and Testing

### Build

```bash
cargo build
```

### Run Unit Tests

```bash
cargo test
```

### Run Service

```bash
cargo run
```

---

## Health & Internal HTTP Endpoints

| Endpoint          | Method | Description                                                             |
| ----------------- | ------ | ----------------------------------------------------------------------- |
| `/health/live`    | `GET`  | Liveness check (200 OK)                                                 |
| `/health/ready`   | `GET`  | Readiness check (tests PostgreSQL pool & Redis ping)                    |
| `/templates/csv`  | `GET`  | Download sample CSV product import template                             |
| `/templates/xlsx` | `GET`  | Download sample Excel (.xlsx) product import template with instructions |
