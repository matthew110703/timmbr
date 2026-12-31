# Architecture & Module Boundaries

Authoritative reference: `docs/architecture/monorepo.md`. Mechanically enforced by `@nx/enforce-module-boundaries` in `eslint.config.mjs`.

1. **Zero cross-app or cross-service imports:** No project may import any `type:app` or `type:service`. Apps talk to `services/core` over HTTP/BFF only; `services/core` and `services/forge` coordinate over PostgreSQL and Redis Streams.
2. **Strict platform isolation:** `platform:native` (`apps/companion`, `@timmbr/native-ui`) may only depend on `platform:native` or `platform:universal`. Never import web-only packages (`@timmbr/ui`, `@timmbr/motion`, `@timmbr/hooks`, `@timmbr/auth`) into Companion.
3. **Strict domain isolation:** `scope:console` cannot import `scope:storefront` (`@timmbr/auth`, `@timmbr/cms`, `@timmbr/payments`); `scope:ds` cannot import `scope:storefront`; frontends cannot import `scope:backend`.
4. **Reuse before creating:** Check `@timmbr/utils`, `@timmbr/ui`, `@timmbr/native-ui`, `@timmbr/theme`, `@timmbr/icons`, and `@timmbr/motion` before adding new shared helpers. Do not create a new workspace package without multiple real consumers or a clear domain boundary.
5. **Preserve existing stack:** Keep Nx, pnpm, Docker Compose, Next.js, NestJS/Fastify, Rust/Axum/SQLx, Expo, PostgreSQL/Prisma, and Redis/BullMQ unless an approved ADR in `docs/decisions/` changes them.
