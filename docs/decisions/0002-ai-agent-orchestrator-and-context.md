# 0002 — Portable AI Agent Orchestrator, Context Strategy & Guardrails

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The Timmbr monorepo spans 19 Nx projects across Next.js 16 (Storefront, Console), Expo/React Native (Companion), NestJS/Fastify + Prisma (Core), Rust/Axum/SQLx (Forge), and shared design-system packages. Previously, `.agents/` contained only two UI rules and one motion skill (with obsolete `packages/motion/` paths), with no root `AGENTS.md`, no routing index, no verification discipline, and no continuity strategy for substantial tasks.

We need a repository-aware AI engineering environment that works automatically on ordinary natural-language prompts across supported coding agents (Antigravity, Claude Code, Cursor) without requiring manual slash commands, bloating context windows, or introducing a custom agent framework.

## Decision

1. **Single source of truth & progressive disclosure:**
   - Root `AGENTS.md` (strictly ≤150 lines) serves as the automatic natural-language task orchestrator.
   - `.agents/INDEX.md` provides a compact routing index with explicit "Read when" triggers so agents load only relevant playbooks, roles, rules, nested `AGENTS.md`, and docs.
   - Thin compatibility pointers (`CLAUDE.md`, `.cursor/rules/timmbr.mdc`, ≤15 lines each) reference root `AGENTS.md` without duplicating rules, playbooks, or skills.
2. **Adaptive overhead (3 execution tiers):**
   - **Tier 1 (Trivial/Direct):** proceed directly without planning ceremony, delegation, or checkpoints.
   - **Tier 2 (Standard/Scoped):** scoped Nx discovery, matching playbook, minimal diff, real behavioural verification.
   - **Tier 3 (Substantial/High-Risk):** cross-project work or auth, payments, inventory, database migrations, security, and CI/deployment—requires plan, gitignored checkpoint, adaptive delegation with strict file ownership, and mandatory **Independent Verification**.
3. **Adapted architectural concepts (from Cursor Pstack as reference, not installed wholesale):**
   - 10 focused on-demand task playbooks under `.agents/playbooks/` (including strictly read-only `investigation.md` that forbids workspace or checkpoint mutations).
   - 5 compact specialist role contracts under `.agents/roles/` (`implementer`, `investigator`, `tester`, `independent-verifier`, `reviewer`), keeping the orchestrator solely accountable and prohibiting concurrent writes to shared files.
   - Independent verifiers must inspect original acceptance criteria and actual diffs/execution directly rather than trusting implementer self-reports.
   - Curated, non-duplicative principles in `.agents/rules/engineering-principles.md`.
   - Lightweight gitignored checkpoints in `.agents/state/checkpoints/` (template committed at `.agents/state/checkpoint.template.md`), forbidding secrets/credentials/raw transcripts, deleted on PR merge (graduating durable decisions to `docs/decisions/`), and pruned after 14 days when abandoned.
   - Explicit portable capability fallback protocol when subagents, browser automation, or Docker are unavailable in the active host.
4. **Explicit exclusions:**
   - No `/poteto-mode`, `/setup-pstack`, or mandatory slash-command/mode invocations.
   - No model-selection workflow, transcript personalization, Benny automation pack, or blanket comment deletion.
   - No Cursor-only runtime dependencies (`/loop`, cloud agents, Origin CLI, `cursor-team-kit`), custom orchestration server, or state database.
5. **Mechanical enforcement boundary:**
   - `.agents/` guides workflow; critical invariants are enforced mechanically by ESLint (`@nx/enforce-module-boundaries`), TypeScript, Prisma migration checks, Cargo/Clippy, unit/E2E tests, CI (`CI OK`), GitHub Ruleset `#30711519`, and protected GitHub Environments (`staging`, `production`).

## Alternatives Considered

- **Install Pstack wholesale:** Rejected—introduces manual slash-command modes, model/transcript setup workflows, unrelated automation packs, and tool-specific assumptions that add maintenance overhead and conflict with Timmbr's zero-invocation goal.
- **Single monolithic `AGENTS.md`:** Rejected—wastes context window on every prompt and causes agents working on frontend copy to load Rust, Prisma, and CI docs.
- **Custom Node/Python agent orchestration daemon:** Rejected—unnecessary framework overengineering when native agent instruction discovery + existing Nx/pnpm/git tooling suffice.

## Consequences

- Fresh sessions classify ordinary natural-language tasks and load minimal relevant context automatically.
- Structural hygiene (root/adapter line budgets, valid internal links, zero stale `packages/motion/` paths, gitignored checkpoints) is mechanically verified in `pnpm test:infra`.
- Maintainers must keep `.agents/INDEX.md` synchronized when adding or renaming playbooks, rules, or core docs (enforced by automated link checks).

## Rollout & Verification

- Delivered in Phase 3 PR against `staging`, verified by automated structural tests (`pnpm test:infra`) and 7 fresh-session natural-language orchestrator drills covering Storefront UI, Core API bug, Prisma migration, Rust Forge, cross-project coordination, read-only investigation, and cold-start checkpoint resume.
