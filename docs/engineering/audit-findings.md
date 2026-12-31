# Timmbr Codebase Quality & Architecture Audit Findings (Phase 6)

- **Audit Date:** 2026-12-31
- **Scope:** All 19 Nx projects across the 10 workstreams in `04-ENGINEERING-GOVERNANCE-AND-CODEBASE-AUDIT.md`
- **Prioritization Method:** Ranked by **Severity × Exploitability × Exposure × Business Impact** (never severity labels or style suspicion alone). Every closed finding includes regression test evidence or a documented rationale.

---

## Priority Summary Matrix

| ID          | Title                                                                                                                                                          | Area                      | Severity            | Exploitability / Exposure                   | Business Impact                                                                        | Status                                                                         |
| :---------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------ | :------------------ | :------------------------------------------ | :------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| **AUD-008** | Razorpay webhook `Date.now()` fallback, unguarded `payment.failed`, missing `rawBody` guard, non-constant-time `CronSecretGuard`                               | Core / Payments           | **Critical**        | High / Public webhook endpoint              | Payment replay / status corruption                                                     | **Remediated** (Phase 6)                                                       |
| **AUD-004** | Forge SSRF redirect DNS bypass, CSV UTF-8 BOM corruption, untrimmed price, lease recovery race, & thin Rust test suite                                         | Forge / Security          | **High**            | High / Untrusted import URLs & CSVs         | Internal network SSRF / import failures / clobbered jobs                               | **Remediated** (Phase 6)                                                       |
| **AUD-001** | Core CORS wildcard `'*'` with `credentials: true` & port `8001` Forge collision                                                                                | Core / Security           | **High**            | Medium / Public API bootstrap               | Arbitrary credentialed cross-origin reflection                                         | **Remediated** (Phase 6)                                                       |
| **AUD-009** | `AccessTokenStrategy.validate` accepts hard-deleted/missing DB users from stale JWT claims                                                                     | Core / Auth               | **High**            | Medium / Authenticated endpoints            | Deleted users retain stale permissions                                                 | **Remediated** (Phase 6)                                                       |
| **AUD-002** | Dual DDL ownership between Core Prisma and Forge startup `sqlx::raw_sql`                                                                                       | DB / Migrations           | **High**            | High / Every Forge boot                     | Silent `prisma migrate diff` drift                                                     | **Remediated** (Phase 6 + ADR-0004)                                            |
| **AUD-003** | `apps/console` has 0 tests and no `test` script                                                                                                                | Testing / Console         | **High**            | N/A / Admin surface                         | Regressions in RBAC & auth refresh go undetected                                       | **Remediated** (Phase 6)                                                       |
| **AUD-010** | Checkout inventory reservation outside `FOR UPDATE` lock & `cancelOrder` vs `updateOrderStatus` inventory divergence                                           | Core / Orders             | **Critical / High** | Medium / Concurrent checkouts               | Overselling under multi-instance concurrency; domain rule check needed on cancellation | **Tracked** (requires domain approval & live-DB lock test batch)               |
| **AUD-011** | Core Fastify E2E harness (`test/app.e2e-spec.ts` + `jest-e2e.json`) broken Express stub & missing alias/ESM config                                             | Testing / Core            | **Medium**          | N/A / CI integration                        | No runnable Fastify HTTP integration tests                                             | **Remediated** (Phase 6)                                                       |
| **AUD-012** | ESLint `@nx/enforce-module-boundaries` missing `platform:web` → `platform:native` exclusion                                                                    | Architecture / Boundaries | **Medium**          | Low / Internal imports                      | Web apps could import React Native `@timmbr/native-ui`                                 | **Remediated** (Phase 6)                                                       |
| **AUD-013** | Admin controllers (`Invoice`, `Page`, `Review`, `OrderAdmin.approveCancellation`) omit `@RequirePermissions` & `OriginGuard` trusts `x-client-platform` header | Core / RBAC & Auth        | **Medium**          | Medium / Authenticated admin/client surface | Over-broad `ADMIN` role access; token-in-body spoofing                                 | **Tracked** (Phase 6.2 follow-up PR with role contract review)                 |
| **AUD-014** | Forge validator `MAX_PRODUCTS_EXCEEDED` / `DUPLICATE_SKU_IN_FILE` not blocking writes & dead-lettered jobs missing Redis `XACK`                                | Forge / Reliability       | **Medium**          | Low / Admin bulk imports                    | Oversized/duplicate-SKU imports not blocked; PEL buildup                               | **Tracked** (Phase 6.2 follow-up PR)                                           |
| **AUD-005** | OpenAPI contract export & consumer TS codegen (`packages/shared/contracts`)                                                                                    | API Contracts             | **Medium**          | N/A / Cross-service                         | Manual type drift between Core and web/mobile apps                                     | **ADR Accepted** (`0004`; generator batch queued)                              |
| **AUD-006** | `apps/console/src/app/(console)/users/api/users.ts` violates route-group `api/` rule                                                                           | Frontend / Console        | **Low**             | None                                        | Inconsistent route-group helper layout                                                 | **Remediated** (Phase 6)                                                       |
| **AUD-007** | Stale `timmbr-console/.env.example` path & missing `STAFF_COMPANION_URL` in `services/core/.env.example`                                                       | Documentation             | **Low**             | None                                        | Developer onboarding confusion                                                         | **Remediated** (Phase 6)                                                       |
| **AUD-015** | Pre-existing Dependabot lockfile advisories (18 critical, 28 high across transitive deps)                                                                      | Supply Chain              | **High**            | Varies by reachability                      | Known vulnerable transitive packages                                                   | **Tracked** (Scheduled OSV-Scanner + controlled Dependabot batches in Phase 7) |

---

## Detailed Finding Records

### AUD-008 — Razorpay Webhook Idempotency, `payment.failed` Guard, Missing `rawBody` Guard & `CronSecretGuard` Timing

- **Area:** Core / Payments & Webhooks
- **Severity:** Critical | **Type:** Security / Data integrity | **Confidence:** Confirmed
- **Evidence:** `services/core/src/webhook/webhook.service.ts:29-36, 146-153`, `services/core/src/webhook/controllers/webhook.controller.ts:23-34`, `services/core/src/payment/razorpay.service.ts:173-184`, `services/core/src/webhook/guards/cron-secret.guard.ts:16`
- **Affected projects:** `@timmbr/core`
- **Impact:** Missing `id`/`event_id` fell back to `evt_${Date.now()}`, breaking retry idempotency; `WebhookController` ignored `x-razorpay-event-id`; out-of-order `payment.failed` updated payments without a `status: PENDING` predicate; missing `rawBody` threw `TypeError` (500); `CronSecretGuard` used non-constant-time `!==`.
- **Recommended fix & Applied Remediation:** Forwarded `x-razorpay-event-id`, replaced `Date.now()` fallback with deterministic SHA-256 of `rawBody`, guarded `payment.failed` with transactional `updateMany({ where: { id, status: PENDING } })`, validated non-empty string `rawBody` in `verifyWebhookSignature`, and switched `CronSecretGuard` to `crypto.timingSafeEqual`.
- **Regression test:** `services/core/src/webhook/webhook.service.spec.ts`, `services/core/src/webhook/controllers/webhook.controller.spec.ts`, `services/core/src/webhook/guards/cron-secret.guard.spec.ts`
- **Owner:** Backend / Payments | **Status:** **Closed (Phase 6)**

### AUD-004 — Forge SSRF Redirect DNS Bypass, CSV UTF-8 BOM, Price Trim, Lease Recovery Race & Test Coverage

- **Area:** Rust Forge / Security & Reliability
- **Severity:** High | **Type:** Security / Reliability / Defect | **Confidence:** Confirmed
- **Evidence:** `services/forge/src/importer/media/downloader.rs:21-31`, `services/forge/src/importer/parser/csv_parser.rs:10-20`, `services/forge/src/importer/validator/rules.rs:582`, `services/forge/src/runner/recovery.rs:41-45`, `services/forge/src/db/repos/job_repo.rs:118-138`
- **Affected projects:** `timmbr-forge`
- **Impact:** Automatic `reqwest` redirect following only checked URL syntax (`verify_url_target`) without DNS resolution, allowing redirects to hostnames resolving to private/metadata IPs (`169.254.169.254`, `127.0.0.1`); Excel UTF-8 BOM corrupted header 0 (`\u{feff}slug`); whitespace around `price` failed parsing; unconditional `record_retry` could overwrite renewed/completed jobs back to `QUEUED`.
- **Recommended fix & Applied Remediation:** Disabled automatic redirects (`Policy::none()`) and implemented a bounded 5-hop loop calling `resolve_and_verify()` on every hop; stripped UTF-8 BOM in `CsvParser::parse`; trimmed `price_str`; added `record_expired_lease_retry` guarded by `WHERE id = $1 AND status = 'PROCESSING' AND lease_expires_at < $3`.
- **Regression test:** Added unit/async tests in `downloader.rs`, `csv_parser.rs`, and `pool.rs` (verified via `cargo test -p timmbr-forge` and `cargo clippy --all-targets -- -D warnings`).
- **Owner:** Backend / Forge | **Status:** **Closed (Phase 6)**

### AUD-001 — Core Bootstrap CORS Wildcard with Credentials & Port 8001 Fallback

- **Area:** Core / Bootstrap Security
- **Severity:** High | **Type:** Security / Defect | **Confidence:** Confirmed
- **Evidence:** `services/core/src/main.ts:77, 146`
- **Affected projects:** `@timmbr/core`
- **Impact:** Empty CORS origins fell back to `'*'` alongside `credentials: true`; unset `PORT` fell back to `8001` (colliding with `timmbr-forge`).
- **Recommended fix & Applied Remediation:** Extracted `resolveCorsOrigin` & `resolveListenPort` in `services/core/src/config/bootstrap.config.ts` (fails closed in `prod`, returns `false` when empty in non-prod, defaults port to `8000`).
- **Regression test:** `services/core/src/config/bootstrap.config.spec.ts`
- **Owner:** Backend / Core | **Status:** **Closed (Phase 6)**

### AUD-009 — `AccessTokenStrategy.validate` Accepts Deleted / Missing Users

- **Area:** Core / Auth
- **Severity:** High | **Type:** Security | **Confidence:** Confirmed
- **Evidence:** `services/core/src/auth/strategies/access-token.strategy.ts:21-24`
- **Affected projects:** `@timmbr/core`
- **Impact:** Hard-deleted users whose DB record was removed continued authenticating using stale JWT `role`/`permissions` claims.
- **Recommended fix & Applied Remediation:** Throw `UnauthorizedException` when `!user` or `user.status !== UserStatus.ACTIVE`.
- **Regression test:** `services/core/src/auth/strategies/access-token.strategy.spec.ts`
- **Owner:** Backend / Auth | **Status:** **Closed (Phase 6)**

### AUD-002 — Dual DDL Ownership Between Core Prisma & Forge Runtime SQL

- **Area:** PostgreSQL / Migrations
- **Severity:** High | **Type:** Data integrity / Reliability | **Confidence:** Confirmed
- **Evidence:** `services/forge/src/db/pool.rs:25-33`, `services/forge/migrations/20261104000000_init_processing_tables.sql`, `services/core/prisma/migrations/20261104120000_add_processing_tables/migration.sql`
- **Affected projects:** `@timmbr/core`, `timmbr-forge`
- **Impact:** Forge executed raw `CREATE TABLE/INDEX IF NOT EXISTS` DDL on startup containing partial indexes and `gen_random_uuid()` defaults absent from Prisma migrations, causing schema drift.
- **Recommended fix & Applied Remediation:** Formalized Core Prisma as single DDL owner in [ADR-0004](../decisions/0004-api-contracts-and-migration-ownership.md) and converted `services/forge/src/db/pool.rs::run_migrations` into read-only `to_regclass(...)` verification for all 7 tables.
- **Regression test:** `services/forge/src/db/pool.rs` (`test_required_processing_tables_manifest`)
- **Owner:** Database Safety | **Status:** **Closed (Phase 6)**

### AUD-003 — Zero Unit Tests in `@timmbr/console`

- **Area:** Testing / Console
- **Severity:** High | **Type:** Reliability | **Confidence:** Confirmed
- **Evidence:** `apps/console/package.json` lacked `test` script and Vitest config; 0 test files existed under `apps/console/src/`.
- **Affected projects:** `@timmbr/console`
- **Impact:** Regressions in RBAC route checks, permission dependency cascading, and 401 refresh-token queuing could ship undetected.
- **Recommended fix & Applied Remediation:** Added Vitest (`catalog:`), `apps/console/vitest.config.ts`, `"test": "vitest run"`, and behavioral suites for `permissions.ts`, `api/client.ts`, and `env.ts`.
- **Regression test:** `apps/console/src/lib/auth/__tests__/permissions.test.ts`, `apps/console/src/lib/api/__tests__/client.test.ts`, `apps/console/src/lib/__tests__/env.test.ts`
- **Owner:** Frontend / Console | **Status:** **Closed (Phase 6)**

### AUD-011 — Core Fastify E2E Test Harness

- **Area:** Testing / Core
- **Severity:** Medium | **Type:** Reliability | **Confidence:** Confirmed
- **Evidence:** `services/core/test/app.e2e-spec.ts` used Express `Hello World!` boilerplate; `services/core/test/jest-e2e.json` lacked `@/*` path aliases, `jest-setup.ts`, and ESM transform ignores for `path-to-regexp`/`cookie`.
- **Affected projects:** `@timmbr/core`
- **Recommended fix & Applied Remediation:** Fixed `jest-e2e.json` and replaced `app.e2e-spec.ts` with a real `FastifyAdapter` HTTP integration suite verifying `/health/live`, `/health/ready` (200 & 503), `x-request-id` propagation, and `registerRawBodyHook`.
- **Regression test:** `pnpm --filter @timmbr/core test:e2e` (3/3 passing)
- **Owner:** Backend / Core | **Status:** **Closed (Phase 6)**

### AUD-012 — Missing `platform:web` Boundary Rule in `eslint.config.mjs`

- **Area:** Architecture / Boundaries
- **Severity:** Medium | **Type:** Maintainability | **Confidence:** Confirmed
- **Evidence:** `eslint.config.mjs:16-48` blocked `platform:native` from importing `platform:web`, but did not block `scope:storefront` or `scope:console` from importing `platform:native` (`@timmbr/native-ui`) or `type:config`.
- **Affected projects:** `@timmbr/storefront`, `@timmbr/console`
- **Recommended fix & Applied Remediation:** Added `platform:native` and `platform:node` exclusions to `scope:storefront` and `scope:console` in `eslint.config.mjs` (while keeping `scope:ds-native-docs` permitted for `@timmbr/native-storybook`, and allowing `type:config` devDependencies like `@timmbr/tsconfig`).
- **Regression test:** Enforced mechanically on every PR by `@nx/enforce-module-boundaries` (`nx affected -t lint`).
- **Owner:** Architecture | **Status:** **Closed (Phase 6)**

### AUD-006 & AUD-007 — Console `users/api/` Directory & Core `.env.example` Drift

- **Area:** Frontend Structure & Documentation
- **Severity:** Low | **Type:** Maintainability / Documentation | **Confidence:** Confirmed
- **Evidence:** `apps/console/src/app/(console)/users/api/users.ts` violated `.agents/rules/component-organization.md`; `services/core/.env.example:13` referenced obsolete `timmbr-console/.env.example` and omitted `STAFF_COMPANION_URL`.
- **Recommended fix & Applied Remediation:** Flattened `users/api/users.ts` → `users/api.ts`, clarified `.agents/rules/component-organization.md`, and updated `services/core/.env.example`.
- **Regression test:** `@timmbr/console` typecheck/build + `pnpm test:infra` agent-docs hygiene suite.
- **Owner:** Frontend & Docs | **Status:** **Closed (Phase 6)**

---

## Tracked Follow-Up Backlog (Requires Separate Scoped PRs / Domain Sign-Off)

1. **AUD-010 (Checkout `FOR UPDATE` Locking & `cancelOrder` Domain Rule):**
   - `OrderService.createOrder` (`services/core/src/order/order.service.ts:141-155`) increments `reservedQuantity` inside `$transaction` without calling `InventoryRepository.findWithLock` + checking available stock under the lock; `PaymentService`, `WebhookService`, and `cleanupExpiredOrders` read inventory without `FOR UPDATE`.
   - Separate domain question: `order.service.spec.ts:838` explicitly asserts `cancelOrder` cancels before `MANUFACTURING_STARTED` _without_ touching inventory (made-to-order semantics), whereas `updateOrderStatus` restores inventory. Confirm intended domain policy with product owner before unifying.
2. **AUD-013 (Admin `@RequirePermissions` & `OriginGuard` `x-client-platform`):**
   - Add explicit `@RequirePermissions` decorators to `InvoiceAdminController`, `PageAdminController`, `ReviewAdminController`, and `OrderAdminController.approveCancellation` after verifying existing `ADMIN` accounts carry the needed permission strings; require authenticated client keying before delivering refresh tokens in JSON bodies.
3. **AUD-014 (Forge Validator Blocking & Dead-Letter `XACK`):**
   - Wire `MAX_PRODUCTS_EXCEEDED` and `DUPLICATE_SKU_IN_FILE` in `services/forge/src/importer/validator/rules.rs` to block persistence in `import_handler.rs`; store Redis stream message IDs on `ProcessingJob` so dead-lettered jobs call `XACK`.
4. **AUD-005 (OpenAPI Export & Consumer Codegen):**
   - Implement deterministic `openapi.v1.json` export + `packages/shared/contracts` (`openapi-typescript`) + CI contract drift job per [ADR-0004](../decisions/0004-api-contracts-and-migration-ownership.md).
5. **AUD-015 (Dependabot Transitive Lockfile Advisories):**
   - Triage and upgrade reachable critical/high transitive dependencies in controlled batched PRs using `scheduled-quality.yml`'s `osv-scanner` report and Dependabot security PRs.
