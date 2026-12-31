# 0001 — Unified Local & Staging Developer Launcher

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Running apps across the Timmbr monorepo previously required manually starting Docker Compose services, remembering which apps depend on `@timmbr/core` or `timmbr-forge`, manually applying Prisma migrations, and editing `.env.local` files back and forth to switch between local and staging APIs—creating drift, accidental secret commits, and multi-terminal race conditions.

## Decision

1. **Single cross-platform launcher (`infra/scripts/dev.mjs` + `infra/scripts/dev/{registry,environment,runtime}.mjs`):**
   - Exposes `pnpm dev:{storefront,console,companion,core,forge}` supporting `--mode=local|staging`, `--dry-run`, and `--no-prompt`.
   - Resolves only the required runtime dependencies for the requested app (`--mode=staging` starts zero Docker containers or local backend processes).
2. **Process-injected environment overrides (zero `.env` mutation):**
   - Injects mode-specific URLs and settings into child process `env` at launch time without ever rewriting tracked or local `.env*` files.
   - Resolves Storefront staging `CORE_INTERNAL_KEY` strictly from gitignored `infra/dev/profiles/staging.local.json` (backed by secret-free committed `staging.example.json`), validating minimum key length (≥32 chars) and redacting all secrets from banners and logs.
   - Rejects production domains (`api.timmbr.com`, `timmbr.com`, `console.timmbr.com`) in staging mode.
3. **Reliability & non-destructive process supervision:**
   - Serializes concurrent multi-terminal startups via an advisory file lock with stale dead-PID recovery so shared dependencies and migrations never race.
   - Distinguishes pending Prisma migrations from schema drift without running destructive auto-repair.
   - Detects port conflicts non-destructively (reports conflicting port/PID without killing unrelated processes) and terminates only launcher-owned child processes on shutdown.

## Alternatives Considered

- **Dockerizing all frontend apps locally:** Rejected—slows Next.js/Expo HMR on Windows/macOS and complicates mobile Companion Metro networking.
- **Rewriting `.env.local` via mode-switch scripts:** Rejected—causes accidental git diffs, breaks parallel terminals running different modes, and risks leaking staging keys.

## Consequences

- Every app boots with one predictable command in local or staging mode.
- Launcher behavior is mechanically verified by 15 unit tests in `infra/scripts/dev/__tests__/dev-launcher.test.mjs` (`pnpm test:infra`) on both Windows and Linux.

## Rollout & Verification

- Implemented and merged in Phase 2 (PR #15), verified via `pnpm test:infra`, `pnpm env:check`, dry-run plans, missing-secret errors, port-conflict drills, and live staging Console boot.
