# Timmbr Repository Baseline Inventory (Post-Overhaul)

- **Snapshot Date:** 2026-12-31
- **Toolchain:** Nx `24.2.1` | pnpm `12.15.0` | Node `24` (`.nvmrc`) | Rust `1.97.1` (`rust-toolchain.toml`) | PostgreSQL `18` | Redis `8`

---

## 1. Monorepo Projects (19 Nx Projects)

| Project                    | Path                               | Nx Tags                                             | Local Port | Test Suite                                                                         | Deployment & Post-Deploy Probe                                                                          |
| :------------------------- | :--------------------------------- | :-------------------------------------------------- | :--------- | :--------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ |
| `@timmbr/storefront`       | `apps/storefront`                  | `type:app`, `scope:storefront`, `platform:web`      | `3000`     | Vitest + Playwright (`@smoke` & full E2E)                                          | Vercel (`_deploy-storefront.yml`) — `/health` JSON + `/`, `/products`, `/checkout`, `/account`          |
| `@timmbr/console`          | `apps/console`                     | `type:app`, `scope:console`, `platform:web`         | `5000`     | Vitest (11 unit tests added Phase 6)                                               | Vercel (`_deploy-console.yml`) — `/health` JSON + `/login` HTTP 200                                     |
| `@timmbr/companion`        | `apps/companion`                   | `type:app`, `scope:companion`, `platform:native`    | Expo Metro | Vitest / Jest                                                                      | Expo EAS (`mobile-companion.yml`) — `lint`, `typecheck`, `test` before EAS build                        |
| `@timmbr/storybook`        | `apps/storybook`                   | `type:app`, `scope:ds`, `platform:web`              | `6006`     | `build-storybook`                                                                  | Vercel (`_deploy-storybook.yml`) — Vercel API `READY` + `/index.json` probe                             |
| `@timmbr/native-storybook` | `apps/native-storybook`            | `type:app`, `scope:ds-native-docs`, `platform:web`  | `6007`     | `build-storybook`                                                                  | Vercel (`_deploy-storybook.yml`) — Vercel API `READY` + `/index.json` probe                             |
| `@timmbr/core`             | `services/core`                    | `type:service`, `scope:backend`, `platform:node`    | `8000`     | Jest (114 suites / 991 tests) + Fastify E2E (`test:e2e`, 3 tests) + `smoke:import` | Render Docker (`_deploy-core.yml`) — Render API `live` + `/health/ready` JSON (`status: "ok"`)          |
| `timmbr-forge`             | `services/forge`                   | `type:service`, `scope:backend`, `platform:rust`    | `8001`     | Cargo test (20 tests), `clippy -D warnings`, `rustfmt`                             | Render Docker (`_deploy-forge.yml`) — Render API `live` + `/health/ready` JSON (`READY`, DB+Redis `UP`) |
| `@timmbr/ui`               | `packages/design-system/ui`        | `type:lib`, `scope:ds`, `platform:web`              | —          | Lint, typecheck, build                                                             | Consumed by web apps & Storybook                                                                        |
| `@timmbr/native-ui`        | `packages/design-system/native-ui` | `type:lib`, `scope:ds`, `platform:native`           | —          | Lint, typecheck                                                                    | Consumed by Companion & Native Storybook                                                                |
| `@timmbr/motion`           | `packages/design-system/motion`    | `type:lib`, `scope:ds`, `platform:web`              | —          | Lint, typecheck, build                                                             | Consumed by web apps & `@timmbr/ui`                                                                     |
| `@timmbr/hooks`            | `packages/design-system/hooks`     | `type:lib`, `scope:ds`, `platform:web`              | —          | Lint, typecheck, build                                                             | Consumed by web apps & `@timmbr/ui`                                                                     |
| `@timmbr/theme`            | `packages/design-system/theme`     | `type:lib`, `scope:ds`, `platform:universal`        | —          | Lint, typecheck, build                                                             | Universal tokens                                                                                        |
| `@timmbr/icons`            | `packages/design-system/icons`     | `type:lib`, `scope:ds`, `platform:universal`        | —          | Lint, typecheck, build                                                             | Universal icons                                                                                         |
| `@timmbr/auth`             | `packages/storefront/auth`         | `type:lib`, `scope:storefront`, `platform:web`      | —          | Vitest contract tests                                                              | Storefront auth package                                                                                 |
| `@timmbr/cms`              | `packages/storefront/cms`          | `type:lib`, `scope:storefront`, `platform:web`      | —          | Lint, typecheck, build                                                             | Storefront CMS package                                                                                  |
| `@timmbr/payments`         | `packages/storefront/payments`     | `type:lib`, `scope:storefront`, `platform:web`      | —          | Lint, typecheck, build                                                             | Storefront Razorpay package                                                                             |
| `@timmbr/utils`            | `packages/shared/utils`            | `type:lib`, `scope:shared`, `platform:universal`    | —          | Vitest                                                                             | Universal JWT/API/format helpers                                                                        |
| `@timmbr/eslint-config`    | `packages/config/eslint-config`    | `type:config`, `scope:config`, `platform:universal` | —          | Config package                                                                     | Shared ESLint config                                                                                    |
| `@timmbr/tsconfig`         | `packages/config/tsconfig`         | `type:config`, `scope:config`, `platform:universal` | —          | Config package                                                                     | Shared TS configs                                                                                       |

Plus infrastructure verification suite: `pnpm test:infra` (`node --test infra/scripts/dev/__tests__/*.test.mjs`, **41 tests** covering dev launcher, AI agent docs hygiene, CI affected planning/fail-closed gate, and release safety invariants).

---

## 2. GitHub Actions Workflow Catalog

| Workflow                                    | Trigger                                                                   | Purpose                                                                                                                                                                                                                                                              |
| :------------------------------------------ | :------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/pr-validation.yml`       | `pull_request`/`push` (`staging`, `main`), diagnostic `workflow_dispatch` | Authoritative validation pipeline emitting single required `CI OK` check (`actionlint`, `zizmor`, `gitleaks`, `dependency-review`, `infra-checks`, `js-checks` + Core `test:e2e`, `storybook-checks`, `rust-checks`, `core-migrations`, `storefront-smoke`)          |
| `.github/workflows/staging-deploy.yml`      | `workflow_run` on `PR Validation` (`completed`)                           | Hardened staging auto-deploy (immutable `workflow_id`, repo, `staging`, `push`, exact `CI OK`, stale-run guard, affected targets only, GitHub Deployment provenance)                                                                                                 |
| `.github/workflows/production-release.yml`  | `push` to `main` only (zero manual route)                                 | Pre-approval eligibility gate (`PR Validation` + `CI OK` + verified `staging` deploy provenance + git tree equivalence + stale check) → `production` Environment reviewer approval (`@matthew110703`) → post-approval stale re-check → exact-SHA deploy + provenance |
| `.github/workflows/scheduled-quality.yml`   | Daily `03:00 UTC` + `workflow_dispatch`                                   | Full 19-project build/test, Rust, clean-DB Prisma, full Storefront E2E, full-tree `gitleaks`, pinned `osv-scanner` (`v2.8.1`)                                                                                                                                        |
| `.github/workflows/e2e-storefront.yml`      | `workflow_dispatch`, PR label `run-e2e`, `push` to `main`                 | Selective full Storefront Playwright E2E with failure artifact upload                                                                                                                                                                                                |
| `.github/workflows/mobile-companion.yml`    | `workflow_dispatch`, tags `companion-v*`                                  | Companion `lint`, `typecheck`, `test` + pinned `eas-cli@28.5.0` build                                                                                                                                                                                                |
| `.github/workflows/_deploy-*.yml` (5 files) | `workflow_call`                                                           | Exact-SHA pinned reusable target deploy workflows with concurrency serialization and readiness/smoke probes                                                                                                                                                          |

---

## 3. GitHub Repository Controls Baseline

- **Branch Ruleset `#30711519` (`Protect main and staging`):** Active on `~DEFAULT_BRANCH`, `staging`, `main`; `bypass_actors: []`; strict up-to-date `CI OK`; review thread resolution; no force pushes or branch deletions.
- **Environments:**
  - `staging`: custom branch `staging` only, `can_admins_bypass: false`.
  - `production`: custom branch `main` only, required reviewer `@matthew110703`, `prevent_self_review: false`, `can_admins_bypass: false`.
- **Security Features:** Secret Scanning, Push Protection, Dependabot vulnerability alerts, Dependabot automated security updates, and `.github/dependabot.yml` (grouped GitHub Actions SHA updates, npm, Cargo).

---

## 4. Architecture Decision Records

- [ADR-0001](../decisions/0001-local-dev-launcher.md) — Unified Local & Staging Developer Launcher
- [ADR-0002](../decisions/0002-ai-agent-orchestrator-and-context.md) — Portable AI Agent Orchestrator, Context Strategy & Guardrails
- [ADR-0003](../decisions/0003-ci-cd-topology-and-release-safety.md) — CI/CD Validation Topology & Release Safety Architecture
- [ADR-0004](../decisions/0004-api-contracts-and-migration-ownership.md) — Single DDL Migration Ownership & API Contract Strategy
