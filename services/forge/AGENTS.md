# Forge Service Agent Instructions (`timmbr-forge`)

Read alongside root `AGENTS.md` when touching `services/forge/**` or root `Cargo.toml`/`Cargo.lock`/`rust-toolchain.toml`.

- **Stack:** Rust pinned at exact `1.97.1` (`rust-toolchain.toml`, `rustfmt` + `clippy`), Tokio, Axum (`:8001`), SQLx (PostgreSQL 18), Redis Streams (`timmbr:processing:*`), Cloudflare R2 (`aws-sdk-s3`). See `docs/timmbr-forge-service.md`.
- **Service Boundary:** Forge is an internal background processor (product imports, media processing, reports)—never expose public admin/customer management APIs directly from Forge; Core owns public auth and job submission.
- **Safety & Reliability:** Keep media downloads SSRF-safe (reject private/loopback/link-local hosts, enforce size & timeout limits), keep product-group DB writes transactional and idempotent, handle cooperative cancellation without mid-transaction aborts, and preserve lease/heartbeat crash recovery.
- **Health Endpoints:** `GET /health/live` (process liveness) and `GET /health/ready` (PostgreSQL `SELECT 1` + Redis `PING` readiness).
- **Nx Verification (isolated `CARGO_TARGET_DIR`):** `pnpm exec nx run-many -t fmt lint test build --projects=timmbr-forge`. On fresh Windows clones, run `rustup show` once before parallel Nx Rust runs.
