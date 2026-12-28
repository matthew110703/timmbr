# Playbook: Database Migration

Use for any change to `services/core/prisma/**` or `services/forge/migrations/**` (always **Tier 3 — High Risk**).

1. **Confirm schema ownership:** Check `.agents/rules/database-and-migrations.md` and `docs/architecture/api-contracts.md` before editing tables or creating migrations.
2. **Design for zero-downtime compatibility (expand-and-contract):**
   - Phase A (Expand): add nullable columns/tables/indexes compatible with currently running app versions.
   - Phase B (Deploy/Backfill): deploy code reading/writing both shapes; backfill idempotently if needed.
   - Phase C (Contract): drop obsolete columns/constraints only in a later release after compatibility is proven.
   - Explicitly flag any irreversible DDL (drops, destructive type changes) and document its forward-fix path—never assume application rollback reverses a DB migration.
3. **Preserve integrity & performance:** Check foreign-key, uniqueness, and idempotency constraints, partial indexes, cascades, and transaction row-locking (especially for inventory, orders, payments, and invoices).
4. **Verify against a clean database (read-only + fresh apply):**
   - Run `prisma validate`, clean-DB `prisma migrate deploy`, and `prisma migrate diff --from-config-datasource --to-schema prisma --exit-code`.
   - Run affected Core/Forge tests and check query plans/N+1 risks for catalog/order queries.
   - **Never** run destructive resets (`prisma migrate reset`, `DROP`, `TRUNCATE`) against shared/production databases without explicit human authorization.
5. **Mandatory Independent Verifier:** Have a non-implementer verify migration SQL, rollback compatibility notes, and clean-DB test results before PR merge.
