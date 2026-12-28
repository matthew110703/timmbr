# Playbook: API Change

Use when adding or modifying HTTP/BFF endpoints, DTOs, response envelopes, auth guards, or Redis Streams contracts.

1. **Load contract & security context:** Read `services/core/AGENTS.md`, `.agents/rules/api-contracts.md`, `.agents/rules/security-and-auth.md`, and affected consumer app instructions.
2. **Validate trust boundaries & authorization:**
   - Enforce DTO validation (`class-validator` / `ValidationPipe` whitelist + `forbidNonWhitelisted`).
   - Enforce authentication, RBAC, and tenant/user scoping server-side—never trust client-supplied user/role/price/tenant fields.
   - Protect internal BFF endpoints with `CORE_INTERNAL_KEY` (server-only, never exposed to browsers).
3. **Preserve compatibility & synchronize consumers:**
   - Avoid unversioned breaking changes to existing v1 response/request shapes.
   - Update `@nestjs/swagger` decorators so OpenAPI output stays accurate.
   - Audit all callers across `apps/storefront`, `apps/console`, `apps/companion`, and `packages/storefront/*`.
4. **Verify real API behaviour:**
   - Add/update unit and Supertest/integration tests covering happy paths, validation errors (400), unauthenticated (401), unauthorized/cross-tenant (403), and idempotency where applicable.
   - Run affected consumer `typecheck` and `test` targets.
   - Require Independent Verification for any auth, payment, inventory, or breaking API change.
