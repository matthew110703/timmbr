# Core API Agent Instructions (`@timmbr/core`)

Read alongside root `AGENTS.md` when touching `services/core/**`.

- **Stack:** NestJS 11 on Fastify (`:8000`), Prisma 7 (`services/core/prisma/models/` + `prisma.config.ts`), PostgreSQL 18, Redis 8 / BullMQ, Pino structured logs, `@nestjs/terminus` health (`/health/live`, `/health/ready`, alias `/health`), `@nestjs/swagger` OpenAPI (`/api/v1/docs` in dev).
- **Security & Validation:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`), global `TransformInterceptor` + `ClassSerializerInterceptor`, raw-body hook for Razorpay webhook signature verification, `CORE_INTERNAL_KEY` trusted-client hook for Storefront BFF. Enforce auth, RBAC, and tenant/user scoping server-side on every protected route.
- **Database & Concurrency:** Never edit production data or run destructive Prisma resets autonomously. Use row-locking PostgreSQL transactions for inventory, orders, payments, and invoice sequence generation. Keep migrations expand-and-contract compatible.
- **Env:** Validated in `services/core/src/config/env.schema.ts` (**Zod v4**). Local dev: `pnpm dev:core` (starts Postgres, Redis, Mailpit and verifies migrations read-only).
- **Verification:** `pnpm exec nx run-many -t lint typecheck test build smoke:import --projects=@timmbr/core`; for Prisma changes also run clean-DB `prisma migrate deploy` + `prisma migrate diff --from-config-datasource --to-schema prisma --exit-code`.
