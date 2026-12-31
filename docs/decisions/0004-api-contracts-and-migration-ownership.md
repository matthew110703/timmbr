# 0004 — Single DDL Migration Ownership & API Contract Strategy

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

Phase 6 codebase auditing confirmed two structural cross-service boundaries requiring explicit ownership decisions:

1. **Dual DDL Ownership Risk (`AUD-002`):** Previously, the 7 background processing tables (`processing_jobs`, `processing_outbox`, `product_imports`, `product_import_groups`, `product_import_issues`, `product_import_assets`, `product_external_references`) existed both in `@timmbr/core` Prisma migrations (`services/core/prisma/migrations/20261104120000_add_processing_tables/migration.sql`) and in `services/forge/migrations/20261104000000_init_processing_tables.sql`, which `timmbr-forge` executed via `sqlx::raw_sql(...)` on every startup. The two files had drifted (partial indexes and `gen_random_uuid()` defaults in Forge's raw SQL were absent from Prisma), creating silent `prisma migrate diff` drift whenever Forge booted against a Prisma-managed database.
2. **API Contract Drift (`AUD-005`):** `@timmbr/core` uses NestJS + `@nestjs/swagger` (`services/core/src/config/swagger.config.ts`) and Zod v4, while `@timmbr/storefront`, `@timmbr/console`, and `@timmbr/companion` consume `/api/v1/*` with hand-maintained TypeScript types.

## Decision

1. **`@timmbr/core` Prisma is the Single PostgreSQL DDL Owner:**
   - All PostgreSQL schema changes—including all 7 Forge processing tables—are authored, reviewed, and deployed exclusively through `services/core/prisma/migrations/`.
   - `timmbr-forge` (`services/forge/src/db/pool.rs::run_migrations`) **never executes DDL at runtime**. At startup it runs a read-only `to_regclass(...)` verification across all 7 required tables and fails fast with an actionable error instructing operators to run `prisma migrate deploy` if any table is missing.
   - `services/forge/migrations/20261104000000_init_processing_tables.sql` is retained solely as a read-only historical reference snapshot.
2. **OpenAPI Contract Export & Drift Strategy:**
   - `@timmbr/core`'s `@nestjs/swagger` OpenAPI v1 specification is the canonical HTTP API contract.
   - Contract consumers (`@timmbr/storefront`, `@timmbr/console`, `@timmbr/companion`) remain decoupled from Core's Zod/NestJS runtime packages (preserving strict Nx `scope:backend` / `platform:node` boundaries).
   - Incremental adoption: Core exports a deterministic OpenAPI JSON artifact (`openapi.v1.json`) via NestJS Swagger document generation without requiring a live database connection, enabling `openapi-typescript` type generation and CI contract drift checks in a dedicated follow-up batch once controller `@ApiResponse` decorators cover all consumer endpoints cleanly.

## Alternatives Considered

- **Split schemas (`core` vs `forge` PostgreSQL schemas):** Adds cross-schema foreign-key and Prisma multi-schema complexity without operational benefit since Core and Forge share one PostgreSQL database and Core already owns the Prisma models for `processing_jobs` and `product_imports`.
- **Sharing Core DTO classes directly across frontend packages:** Rejected—violates `platform:node` vs `platform:web`/`platform:native` module boundaries and leaks NestJS/class-validator decorators into browser and Expo bundles.

## Consequences

- `prisma migrate deploy` + `prisma migrate diff --exit-code` in CI now accurately governs 100% of PostgreSQL DDL with zero surprise runtime mutations from Forge.
- Any new column or index required by Forge is introduced via an expand-and-contract Prisma migration in `services/core/prisma` before deploying the Forge code that reads it.

## Rollout & Verification

- `services/forge/src/db/pool.rs` unit-tests the 7-table verification manifest and passes `cargo test`, `cargo clippy -- -D warnings`, and `cargo fmt --check`.
- Existing staging and production databases already contain all 7 tables and require zero destructive migration changes.
