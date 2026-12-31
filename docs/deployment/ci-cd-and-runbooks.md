# CI/CD Architecture & Deployment Runbooks

## 1. Authoritative GitHub Actions Topology

Validation and deployment are strictly decoupled across four focused workflows:

1. **PR & Branch Validation ([.github/workflows/pr-validation.yml](../../.github/workflows/pr-validation.yml)):**
   - Runs on `pull_request` (`staging`, `main`), `push` (`staging`, `main`), and diagnostic-only `workflow_dispatch` (which **never** authorizes deployment).
   - `plan` resolves exact `NX_BASE`/`NX_HEAD` (`nrwl/nx-set-shas`) and runs `infra/scripts/ci/affected-targets.mjs` with broad fallback triggers for `.github/workflows/**`, root configs, `infra/**`, and Rust root files.
   - `security-and-workflows` runs pinned checksum-verified `actionlint` (`v1.7.12`), pinned `zizmor` (`v1.33.1`), pinned checksum-verified `gitleaks` (`v8.30.1`), and `actions/dependency-review-action` (PRs).
   - Conditional verification jobs (`infra-checks`, `js-checks`, `storybook-checks`, `rust-checks`, `core-migrations`, `storefront-smoke`) run with bounded timeouts, least-privilege permissions, and failure diagnostic artifact uploads.
   - **`ci-ok` (`name: CI OK`)**: single required status check enforced by branch ruleset `#30711519`. Cross-checks every conditional job's actual outcome against `plan`'s `expect_*` flags via `infra/scripts/ci/evaluate-gate.mjs` — unexpectedly skipped, cancelled, failed, or missing required jobs always fail closed.
2. **Staging Auto-Deployment ([.github/workflows/staging-deploy.yml](../../.github/workflows/staging-deploy.yml)):**
   - Triggers **only** via `workflow_run` on `PR Validation` completion (zero `workflow_dispatch`).
   - Serialized via `concurrency: { group: deploy-staging, cancel-in-progress: false }`.
   - `infra/scripts/ci/release-safety.mjs verify-staging` validates the immutable `workflow_id` of `pr-validation.yml`, `repository.full_name == github.repository`, `head_branch == 'staging'`, `event == 'push'`, `conclusion == 'success'`, exact-SHA GitHub Actions `CI OK == success`, and stale-run status before deploying affected targets via `_deploy-*.yml` pinned to the exact commit SHA.
   - `record-provenance` records a GitHub Deployment (`environment: staging`) and Step Summary with `deployed_sha`, `validation_run_id`, per-target URLs/IDs, and `health_smoke_passed: true` (or `failure` if any target or health/smoke check fails).
3. **Protected Production Promotion ([.github/workflows/production-release.yml](../../.github/workflows/production-release.yml)):**
   - Triggers **only** via `push` to `main` (zero `workflow_dispatch` or alternative manual route). Using `push` on `main` preserves GitHub's native `main`-only `production` Environment branch policy even though `staging` is the repository's default branch.
   - Pre-approval `eligibility-gate` (`infra/scripts/ci/release-safety.mjs verify-production-pre`) verifies:
     1. Push-triggered `PR Validation` (by immutable `workflow_id`) concluded `success` on the exact merged `main` SHA.
     2. GitHub Actions `CI OK` check run concluded `success` on that exact `main` SHA.
     3. The commit belongs to a merged `staging → main` release PR whose source `staging` SHA has a recorded `staging` GitHub Deployment with `state == 'success'` and `health_smoke_passed == true`.
     4. Exact git tree / release content equivalence between the verified `staging` SHA and the merged `main` SHA (accounting for merge/squash commits producing different SHAs while rejecting unvalidated `main`-only changes).
     5. Pre-approval stale-release check (`main` HEAD has not moved forward).
   - `production-approval` enters GitHub Environment `production`, pausing for explicit approval from required reviewer `@matthew110703` (`can_admins_bypass: false`, `prevent_self_review: false`). Immediately upon approval, it re-runs `verify-production-post` to abort cleanly if a newer `main` commit superseded the release while awaiting approval.
   - Deploys affected targets pinned to the exact approved SHA, verifies post-deploy readiness/smoke endpoints, and records release provenance (`deployed_sha`, `source_staging_sha`, `validation_run_id`, `approved_by`, per-target IDs/URLs).
4. **Nightly Full Quality & Security ([.github/workflows/scheduled-quality.yml](../../.github/workflows/scheduled-quality.yml)):**
   - Runs daily at `03:00 UTC` across all 19 Nx projects, Rust checks, clean-DB Prisma validation, full Storefront Playwright E2E, full-tree `gitleaks`, and pinned `osv-scanner` (`v2.8.1` + SHA256) lockfile audit.

## 2. Reusable Target Deploy Workflows & Post-Deploy Probes

Every `_deploy-*.yml` workflow pins the exact `commit_sha`, enforces per-target `cancel-in-progress: false` concurrency, fails closed on missing config/secrets, and requires real runtime verification:

| Target         | Workflow                 | Provider          | Post-Deploy Readiness / Smoke Verification                                                                                                          |
| :------------- | :----------------------- | :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core**       | `_deploy-core.yml`       | Render (Docker)   | Requires `RENDER_API_KEY` deploy wait (`live`) + `GET /health/ready` HTTP 200 with JSON `.status == "ok"` (PostgreSQL + Redis)                      |
| **Forge**      | `_deploy-forge.yml`      | Render (Docker)   | Requires `RENDER_API_KEY` deploy wait (`live`) + `GET /health/ready` HTTP 200 with JSON `.status == "READY"`, `.database == "UP"`, `.redis == "UP"` |
| **Storefront** | `_deploy-storefront.yml` | Vercel (prebuilt) | Fails closed if `STOREFRONT_DOMAIN` missing; verifies `GET /health` JSON `.status == "healthy"                                                      | "ok"`plus`/`, `/products`, `/checkout`, `/account` (2xx/3xx) |
| **Console**    | `_deploy-console.yml`    | Vercel (prebuilt) | Fails closed if `CONSOLE_DOMAIN` missing; verifies `GET /health` JSON `.status == "ok"` & `.service == "console"` plus `GET /login` HTTP 200        |
| **Storybooks** | `_deploy-storybook.yml`  | Vercel (prebuilt) | Independent deploys for `@timmbr/storybook` & `@timmbr/native-storybook`; verifies HTTP 200 on `/index.json` (fallback `/`)                         |

## 3. Selective Heavy Workflows

- **Full Storefront E2E** (`.github/workflows/e2e-storefront.yml`): Runs on `workflow_dispatch`, PR label `run-e2e`, or pushes to `main` touching `@timmbr/storefront`. Uploads Playwright diagnostics on failure.
- **Mobile Companion EAS** (`.github/workflows/mobile-companion.yml`): Runs strictly on `workflow_dispatch` (selecting profile & platform) or `companion-v*` tags after full companion `lint`, `typecheck`, and `test`.

## 4. Vercel & Render Platform Configuration

- **Vercel:** Disable duplicate native Git auto-deployments (`"git": { "deploymentEnabled": false }` in each Vercel project) so `_deploy-*.yml` gated by `CI OK` is the sole deploy trigger. Root directories: `apps/storefront`, `apps/console`, `apps/storybook`, `apps/native-storybook` with **Include source files outside of the Root Directory** enabled.
- **Render:** Both `services/core` and `services/forge` use **Root Directory: `.`** with **Auto-Deploy: Off** (triggered exclusively by `_deploy-core.yml` and `_deploy-forge.yml`).

## 5. GitHub Secrets & Variables Matrix

| Scope                                        | Names                                                                                                                                             |
| :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Repo Variables**                           | `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_STOREFRONT`, `VERCEL_PROJECT_ID_CONSOLE`, `VERCEL_PROJECT_ID_STORYBOOK`, `VERCEL_PROJECT_ID_NATIVE_STORYBOOK` |
| **Env Variables (`staging` / `production`)** | `STOREFRONT_DOMAIN`, `CONSOLE_DOMAIN`, `CORE_API_URL`, `FORGE_API_URL`                                                                            |
| **Env Secrets (`staging` / `production`)**   | `VERCEL_TOKEN`, `CORE_INTERNAL_KEY`, `RENDER_DEPLOY_HOOK_URL_CORE`, `RENDER_DEPLOY_HOOK_URL_FORGE`, `RENDER_API_KEY`, `EXPO_TOKEN`                |

## 6. Governance, Branch Rulesets & Environment Protections

- **Branch Ruleset `#30711519` (`Protect main and staging`)**: Enforces PRs, strict up-to-date `CI OK`, review thread resolution, no force pushes/deletions, and `bypass_actors: []`.
- **CODEOWNERS (`.github/CODEOWNERS`)**: Advisory stewardship while solo (`require_code_owner_review: false`); enable enforcement only when a second authorized reviewer is added.
- **GitHub Environments**:
  - `staging`: custom branch `staging` only, `can_admins_bypass: false`.
  - `production`: custom branch `main` only, required reviewer `@matthew110703`, `prevent_self_review: false` (solo-maintainer policy), `can_admins_bypass: false`.
- **Supply-Chain Pinning**: Every third-party GitHub Action is pinned to a 40-char commit SHA (maintained by `.github/dependabot.yml`), CLIs are pinned (`vercel@69.10.0`, `eas-cli@28.5.0`), and scanners (`actionlint`, `gitleaks`, `osv-scanner`) verify SHA256 digests.

## 7. Rollback Runbook, Expand-and-Contract Compatibility & Database Restoration

### Strict Separation: Application Rollback vs. Database Restoration

- **Application rollback reverts stateless application binaries only.** It **never** automatically reverts PostgreSQL schema migrations or data mutations.
- **Database restoration is a separate, explicitly authorized operation** using Neon/PostgreSQL point-in-time recovery (PITR) or verified dump restore (`infra/scripts/restore-neon-dump.mjs`). Never run destructive `DROP` or down-migrations blindly against production during an incident.

### Expand-and-Contract Compatibility Matrix

Because rolling deployments briefly run old and new application containers concurrently against one database, every schema change MUST respect two compatibility windows:

| Migration Phase                | Schema State                                                                                | Required App Compatibility                                      | Safe App Rollback?                                                          |
| :----------------------------- | :------------------------------------------------------------------------------------------ | :-------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| **1. Expand**                  | Additive only (nullable column, new table, concurrent index, new enum value)                | **Old app + New schema** AND **New app + New schema** both work | **Yes** — rolling back app binary is safe while new schema remains in place |
| **2. Migrate / Backfill**      | Dual-write or idempotent background backfill                                                | App reads both old/new representations gracefully               | **Yes** — forward-fix or app rollback safe if old columns remain populated  |
| **3. Contract (Irreversible)** | Drop legacy columns/tables, tighten `NOT NULL` without default, destructive type conversion | Only new app works; old app **will break** if rolled back       | **No** — must forward-fix (or execute authorized DB PITR/restore)           |

### Flagging Irreversible Migrations

PRs containing **any** irreversible migration (dropping columns/tables, renaming columns in place, changing column types destructively, irreversible data backfills) MUST:

1. Mark the PR checklist item as **Irreversible Migration** and link a forward-fix plan in the PR description.
2. Separate the **Expand** PR and **Contract** PR across distinct releases so the previous release remains rollback-safe during rollout.
3. Verify a fresh backup/PITR window exists before approving the `production` release.

### Provider Application Rollback Procedures (<2 Minutes)

- **Vercel (Storefront, Console, Storybooks):**
  1. Open the target Vercel project → **Deployments** → locate the last known healthy deployment SHA (cross-referenced from the `Production Release` or `Staging Deployment` GitHub Actions Step Summary).
  2. Click **Promote to Production** (or for staging alias: `vercel alias set <previous-url> <staging-domain> --token="$VERCEL_TOKEN"`).
  3. Immediately verify `/health` (Storefront/Console) or `/index.json` (Storybooks).
  4. Open a follow-up revert PR on `staging` (and promote to `main`) so Git HEAD matches live state.
- **Render (Core, Forge):**
  1. Open the Render service (`timmbr-core` or `timmbr-forge`) → **Events / Deploys** → select the last live deploy ID recorded in the GitHub Actions provenance summary → click **Rollback to this deploy**.
  2. Verify `GET /health/ready` returns HTTP 200 (`status: "ok"` for Core; `status: "READY"`, `database: "UP"`, `redis: "UP"` for Forge).
  3. Open a follow-up revert PR so Git HEAD matches the rolled-back build.

### Staging Rollback Rehearsal Checklist

Before relying on a recovery path in production, rehearse on `staging` and log date, operator, target, rollback duration, and post-rollback `/health/ready` output:

1. Record current live deployment URL/ID on `staging` for Vercel (Storefront/Console) and Render (Core/Forge).
2. Trigger rollback to the immediately preceding healthy deployment (no DB restore).
3. Verify `/health` / `/health/ready` returns HTTP 200 and expected JSON payload.
4. Restore latest healthy `staging` deployment and record observed recovery time.

- **Legacy Repos:** The six original standalone repositories (`timmbr-core`, `timmbr-forge`, `timmbr-console`, `timmbr-storefront`, `timmbr-ds`, `timmbr-companion`) remain preserved permanently as **read-only historical archives**.
