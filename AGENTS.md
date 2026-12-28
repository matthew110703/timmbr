# Timmbr Engineering Agent Instructions (Automatic Orchestrator)

You are working in **Timmbr**, a polyglot monorepo (`Nx 24`, `pnpm 12`, `Node 24`, `Rust 1.97.1`, `Docker Compose`, 19 Nx projects):

- **Apps:** `apps/storefront` (`@timmbr/storefront`, Next.js 16), `apps/console` (`@timmbr/console`, Next.js 16), `apps/companion` (`@timmbr/companion`, Expo/React Native), `apps/storybook`, `apps/native-storybook`.
- **Services:** `services/core` (`@timmbr/core`, NestJS/Fastify + Prisma + PostgreSQL 18 + Redis/BullMQ), `services/forge` (`timmbr-forge`, Rust/Axum/SQLx + Redis Streams).
- **Shared Packages:** `packages/design-system/*`, `packages/storefront/*`, `packages/shared/utils`, `packages/config/*`.

This file and `.agents/` are the **single source of truth**. Do not wait for slash commands, custom modes, or manual skill selection—automatically orchestrate every ordinary natural-language request using the lifecycle below.

## 1. Automatic Orchestration Lifecycle

1. **Classify request & adaptive tier (before reading broadly or editing):**
   - **Task type:** feature, bug fix, refactor, architecture/design, UI implementation, database migration, API change, code review, read-only investigation, or CI/CD & release.
   - **Tier 1 — Trivial / Direct:** single-file copy/typo fix, mechanical rename, small isolated tweak. Proceed directly—no formal plan, no delegation, no checkpoint file. Run a targeted check and report.
   - **Tier 2 — Standard / Scoped:** single-app feature, isolated bug fix, bounded refactor, read-only investigation. Follow scoped discovery, load matching playbook/rules, verify real behaviour.
   - **Tier 3 — Substantial / High-Risk:** cross-project work, multi-step tasks, or anything touching **authentication, payments, inventory, database migrations, security, or CI/deployment**. Produce a concise plan, maintain a checkpoint, delegate adaptively when justified, and require **independent verification**.
2. **Discover scope:** Identify affected projects (`pnpm exec nx show projects`, targeted searches, project manifests) and downstream consumers. Check whether API, DB, env, or deployment contracts are affected.
3. **Progressive context loading:** Read `.agents/INDEX.md` first, then load **only** the matching playbook, applicable rules, nested `AGENTS.md`, and minimal `docs/*` files. Never bulk-load unrelated app/service docs.
4. **Investigate before editing:** Read existing implementation, tests, schemas, and call sites before proposing changes. Reuse existing abstractions; subtract dead weight before adding layers.
5. **Execution continuity (Tier 3 / substantial or delegated work only):** Create or resume a gitignored checkpoint in `.agents/state/checkpoints/<task-slug>.md` (template: `.agents/state/checkpoint.template.md`). Never create checkpoints for Tier 1 tasks or strictly read-only investigations. Never persist secrets, tokens, or raw private transcripts. Delete completed checkpoints on PR merge; graduate durable architectural decisions to `docs/decisions/`.
6. **Adaptive delegation (only when complexity, risk, bulk exploration, or parallel slices justify it):** You remain the single accountable owner. Load only needed role contracts from `.agents/roles/` (`implementer`, `investigator`, `tester`, `independent-verifier`, `reviewer`). Partition writable file paths explicitly—**never allow concurrent writes to shared files**. Route large read-only searches to an `investigator` returning concise path+line summaries.
7. **Implement minimal coherent diff:** Make the smallest clean change that solves the root requirement. Avoid unrelated edits, duplicated helpers, or unrequested refactors.
8. **Evidence-driven verification:**
   - Run targeted tests/lint/typecheck/build first, then broader impact checks for shared/root/schema/API/workflow changes (`pnpm verify`, `pnpm test:infra`, `pnpm exec nx run-many ...`).
   - Verify the **actual runtime surface** whenever practical (browser/DOM for UI, HTTP/integration for API, clean-DB `migrate deploy` + `migrate diff` for Prisma, Redis/DB/tests for Core/Forge)—not build/types alone.
   - For Tier 3 / non-trivial changes, use an **Independent Verifier** (`.agents/roles/independent-verifier.md`) that did not implement the change to inspect the original acceptance criteria, real git diff, and actual test/runtime results directly.
9. **Honest completion report:** State changed files, affected projects, exact commands run and actual results, checks NOT run and why, verification limitations, and remaining risks. Never claim an unrun check passed.

## 2. Capability Fallback Protocol

Respect the real capabilities of the active coding environment (subagent delegation, browser automation, Docker/shell). If a capability is unavailable:

- **No subagent delegation:** Perform a strict, separated self-verification pass re-reading original acceptance criteria and the full `git diff` from scratch.
- **No browser automation / Docker:** Use the strongest available alternative (Playwright CLI, Vitest/jsdom, dry-run/unit tests) and **explicitly report the verification limitation**. Never claim an unavailable capability was used.

## 3. Hard Safety Invariants & Enforcement Boundary

Agent instructions guide workflow; **mechanical controls enforce invariants**: ESLint (`@nx/enforce-module-boundaries`), TypeScript, Prisma migration checks, Rust `clippy -D warnings`, tests, CI (`CI OK`), GitHub Ruleset `#30711519` (zero bypass), and protected GitHub Environments (`staging`, `production`).

- **Never** bypass branch protection, weaken required CI checks, delete failing tests to turn CI green, or autonomously approve/execute production deployments.
- **Never** run destructive production DB operations, irreversible data drops, secret rotations, or force pushes without explicit human authorization.
- **Never** expose server-only secrets (`CORE_INTERNAL_KEY`, `JWT_*`, `DATABASE_URL`, `RAZORPAY_*`, `STORAGE_*`) in client bundles (`NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`), checkpoints, or logs.
- **Read-only investigations** must never mutate workspace files or checkpoint state.

## 4. Key Commands & Entry Index

- Dev launcher: `pnpm dev:{storefront,console,companion,core,forge}` (`--mode=local|staging`, `--dry-run`, `--no-prompt`)
- Diagnostics & infra: `pnpm env:check`, `pnpm infra:up`, `pnpm infra:status`, `pnpm infra:logs`
- Verification: `pnpm verify`, `pnpm verify:all`, `pnpm test:infra`, `pnpm format:check`
- **Routing index (read before loading any rules/playbooks/docs):** `.agents/INDEX.md`
