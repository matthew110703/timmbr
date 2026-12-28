# Playbook: Code Review

Use when reviewing a PR, inspecting a branch diff, or performing a pre-PR self-audit.

1. **Read original requirements & full diff:** Inspect `git diff` (and PR description / acceptance criteria) directly—never rely solely on an author's summary.
2. **Prioritize high-impact defects first:**
   - **Security & Auth:** missing guards, tenant/user isolation bypasses, secret leakage (`NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`, logs), webhook replay/SSRF/injection.
   - **Data Integrity & Concurrency:** missing transactions, race conditions (inventory/orders/payments), unsafe migrations, non-idempotent retries.
   - **API & Module Boundaries:** breaking DTO changes, `@nx/enforce-module-boundaries` violations, platform leakage (`platform:web` in `apps/companion`).
   - **Tests & Verification:** missing regression tests, assertions on private implementation details instead of behaviour, weakened/skipped tests.
   - **Maintainability:** duplicated abstractions, dead code, unrelated edits, stale docs.
3. **Ground every finding in evidence:** Cite exact file path, line range, concrete failure mode or risk, severity (`Critical` / `High` / `Medium` / `Low`), and recommended fix.
4. **Do not nitpick style** already handled by Prettier/ESLint/rustfmt, and do not recommend blanket comment deletion.
