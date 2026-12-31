# Database & Migration Rules

1. **Schema & migration source of truth:** Core catalog, auth, cart, order, payment, invoice, review, CMS, and wishlist models live under `services/core/prisma/models/` with migrations in `services/core/prisma/migrations/`. Forge job/processing tables are shared with Core—verify exact table ownership before editing either `services/core/prisma/migrations/` or `services/forge/migrations/`.
2. **Expand-and-contract for production safety:** Make schema changes backward-compatible across rolling deployments (expand first → deploy compatible code → backfill idempotently → contract in a later release). Flag any irreversible DDL explicitly; never assume application rollback reverts a database migration.
3. **No destructive commands without explicit authorization:** Never execute `prisma migrate reset`, `DROP`, `TRUNCATE`, or broad unguarded `DELETE` against shared, staging, or production databases.
4. **Preserve relational integrity & locking:** Maintain foreign keys, partial unique indexes (e.g. default variant, active cart), idempotency keys, and row-level locks inside PostgreSQL transactions for inventory, orders, and invoices.
5. **Verify on clean DB:** Every Prisma change must pass `prisma migrate deploy` against an empty database plus `prisma migrate diff --from-config-datasource --to-schema prisma --exit-code`.
