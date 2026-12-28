# API Contract Rules

Reference: `docs/architecture/api-contracts.md`.

1. **Strict runtime boundary:** Frontends (`apps/storefront`, `apps/console`) and mobile (`apps/companion`) never import NestJS modules, Prisma types, or backend DTO classes directly from `services/core`.
2. **OpenAPI & DTO alignment:** `services/core` owns the canonical HTTP API contract via `@nestjs/swagger` (`services/core/src/config/swagger.config.ts`). Keep DTO validators, response shapes, and Swagger decorators synchronized.
3. **Backwards compatibility:** Do not introduce breaking changes to `/api/v1/*` request parameters, response envelopes, or error codes without updating all affected consumers (`storefront`, `console`, `companion`, `packages/storefront/*`) or versioning the endpoint.
4. **Zod version awareness:** `@timmbr/storefront` and `@timmbr/companion` currently use Zod v3 while `@timmbr/core` and `@timmbr/console` use Zod v4—do not share runtime Zod instances across mismatched packages; share pure TypeScript types / JSON Schema contracts instead.
5. **Core ↔ Forge async contracts:** Redis Streams payloads (`timmbr:processing:*`) must carry an explicit schema version (`v1`) and correlation ID (`x-request-id` / `request_id`).
