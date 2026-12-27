# API Contracts & Service Boundary Strategy

This document defines the cross-boundary contract strategy across `services/core`, `services/forge`, web frontends (`apps/storefront`, `apps/console`), and mobile (`apps/companion`).

## 1. Strict Isolation Rule

- Frontends (`apps/storefront`, `apps/console`) and mobile (`apps/companion`) **never** import NestJS modules, Prisma types, or backend DTO classes from `services/core`. Enforced automatically by `@nx/enforce-module-boundaries` (`type:service` / `scope:backend`).
- All runtime communication crosses explicit HTTP/BFF endpoints or Redis Streams.

## 2. HTTP API Contract Roadmap (`packages/shared/contracts` — Milestone 9)

1. **Source of Truth**: `services/core` owns the canonical HTTP API contract via `@nestjs/swagger` OpenAPI definitions (`openapi.json`).
2. **Codegen & Schema Package**: In Milestone 9, `packages/shared/contracts` (`tags: ["scope:shared", "type:lib", "platform:universal"]`) will export:
   - Pure TypeScript request/response/error DTO types generated from `services/core`'s OpenAPI spec (zero NestJS/Prisma/DOM/React Native dependencies).
   - Shared validation schemas once Zod versions align (currently `storefront`/`companion` use Zod v3 while `core`/`console` use Zod v4; generated TS types + JSON Schema avoid forcing a premature Zod rewrite).
3. **CI Drift Detection**: Once extracted, modifying `services/core`'s OpenAPI contract marks `packages/shared/contracts` and all consuming apps affected in Nx, guaranteeing zero silent API drift.

## 3. Core ↔ Forge Async Contract

- `services/core` (NestJS/BullMQ) and `services/forge` (Rust/Axum/SQLx) communicate over **Redis Streams** and shared **PostgreSQL 18** tables.
- Every Redis Streams payload must carry an explicit schema version (`v1`) and correlation ID (`x-correlation-id` / `request_id`).
- Database schema migrations for core tables are owned by `services/core/prisma/migrations`; Forge-owned job/processing tables live under `services/forge/migrations`.
