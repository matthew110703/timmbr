# CI/CD Architecture & Deployment Runbooks

## 1. Authoritative GitHub Actions Pipeline (`.github/workflows/ci.yml`)

GitHub Actions is the **authoritative verification and deployment gate**. Every PR and push to `staging` or `main` runs `.github/workflows/ci.yml`:

1. **`plan` job** (`actions/checkout@v4` with **`fetch-depth: 0`** + **`nrwl/nx-set-shas@v5`**):
   - Resolves exact `NX_BASE` and `NX_HEAD` for PRs (`origin/<base_ref>...HEAD`) and pushes (`staging`/`main` last successful push SHA).
   - Runs `infra/scripts/ci/affected-targets.mjs` (`nx show projects --affected --json`) to output boolean affected flags per deployable target and check category.
   - **Never uses `paths-ignore`**: docs-only PRs still execute `plan` (~15s) and `ci-ok` (~5s) while skipping all expensive build/test jobs so required branch protection never deadlocks.
2. **Conditional Verification Jobs**:
   - `js-checks` (single Ubuntu runner with pnpm + `.nx/cache` restore): `nx affected -t lint typecheck test build --exclude=timmbr-forge --parallel=3`
   - `storybook-checks` (only when `@timmbr/storybook` or `@timmbr/native-storybook` is affected): `nx affected -t build-storybook`
   - `rust-checks` (only when `timmbr-forge` is affected; uses pinned `rust-toolchain.toml` `1.97.1` + `Swatinem/rust-cache@v2`): `nx run-many -t fmt lint test build --projects=timmbr-forge`
   - `core-migrations` (only when `@timmbr/core` is affected): PostgreSQL 18 service container + `prisma migrate deploy` + `prisma migrate diff --exit-code`
   - `storefront-smoke` (only when `@timmbr/storefront` is affected): lightweight Playwright `@smoke` critical-journey check.
3. **`ci-ok` job** (`if: always()`, single required branch-protection check):
   - Requires `needs.plan.result == 'success'` AND every executed verification job in `('success', 'skipped')`.
4. **Gated Reusable Deploy Workflows** (`needs: [plan, ci-ok]`, push to `staging` or `main` only):
   - `_deploy-storefront.yml` — Single Vercel project (`VERCEL_PROJECT_ID_STOREFRONT`).
   - `_deploy-console.yml` — Single Vercel project (`VERCEL_PROJECT_ID_CONSOLE`).
   - `_deploy-storybook.yml` — Invoked **independently** for `@timmbr/storybook` (`VERCEL_PROJECT_ID_STORYBOOK`) and `@timmbr/native-storybook` (`VERCEL_PROJECT_ID_NATIVE_STORYBOOK`) based on each project's own affected flag.
   - `_deploy-core.yml` — Triggers `RENDER_DEPLOY_HOOK_URL_CORE&ref=${GITHUB_SHA}`, polls Render API, verifies `/health`.
   - `_deploy-forge.yml` — Triggers `RENDER_DEPLOY_HOOK_URL_FORGE&ref=${GITHUB_SHA}`, polls Render API, verifies `/health/live`.

## 2. Selective Heavy Workflows

- **Full Storefront E2E** (`.github/workflows/e2e-storefront.yml`): Runs on `workflow_dispatch`, PR label `run-e2e`, or pushes to `main` touching `@timmbr/storefront`.
- **Mobile Companion EAS** (`.github/workflows/mobile-companion.yml`): Runs strictly on `workflow_dispatch` (selecting profile & platform) or `companion-v*` tags (`working-directory: apps/companion`).

## 3. Vercel Monorepo Strategy (Native vs. CI-Gated Prebuilt)

Vercel supports native Git-connected monorepo builds with Root Directory + Ignored Build Step, **but** native Git auto-deploys run in parallel with GitHub Actions (risking deploying commits that fail `ci-ok`). Therefore:

- Disable Vercel's duplicate automatic Git builds (`"git": { "deploymentEnabled": false }` in each Vercel project's settings) so `_deploy-*.yml` gated by `needs: [plan, ci-ok]` is the single deployment trigger.
- Set Vercel **Root Directory** per project (`apps/storefront`, `apps/console`, `apps/storybook`, `apps/native-storybook`) with **Include source files outside of the Root Directory** enabled.
- Emergency manual CLI deploy (zero CI minutes, from monorepo root):
  ```bash
  VERCEL_PROJECT_ID=<id> VERCEL_ORG_ID=<org> vercel pull --yes --environment=preview --git-branch=staging
  VERCEL_PROJECT_ID=<id> VERCEL_ORG_ID=<org> vercel build
  VERCEL_PROJECT_ID=<id> VERCEL_ORG_ID=<org> vercel deploy --prebuilt
  ```

## 4. Render Docker Builds (`services/core` & `services/forge`)

- Both Render services use **Root Directory: `.`** (monorepo root Docker context) with **Auto-Deploy: Off** (triggered exclusively by `_deploy-core.yml` and `_deploy-forge.yml` after `ci-ok`).
- `services/core/Dockerfile` generates Prisma Client _before_ `pnpm --filter @timmbr/core --prod deploy ./deploy/core`, copies generated `.prisma` artifacts into `./deploy/core`, and verifies `require('@prisma/client')` inside the runtime image.
- `services/forge/Dockerfile` builds from root `Cargo.toml`, `Cargo.lock`, and pinned `rust-toolchain.toml` (`1.97.1`).

## 5. GitHub Secrets & Variables Matrix

| Scope                                        | Names                                                                                                                                             |
| :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Repo Variables**                           | `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_STOREFRONT`, `VERCEL_PROJECT_ID_CONSOLE`, `VERCEL_PROJECT_ID_STORYBOOK`, `VERCEL_PROJECT_ID_NATIVE_STORYBOOK` |
| **Env Variables (`staging` / `production`)** | `STOREFRONT_DOMAIN`, `CONSOLE_DOMAIN`, `CORE_API_URL`, `FORGE_API_URL`                                                                            |
| **Repo / Env Secrets**                       | `VERCEL_TOKEN`, `CORE_INTERNAL_KEY`, `RENDER_DEPLOY_HOOK_URL_CORE`, `RENDER_DEPLOY_HOOK_URL_FORGE`, `RENDER_API_KEY`, `EXPO_TOKEN`                |

## 6. Governance, Branch Rulesets & Environment Protections

- **Branch Ruleset `#30711519` (`Protect main and staging`)**: Active on `~DEFAULT_BRANCH`, `staging`, and `main`. Requires PRs (`required_approving_review_count: 0` for solo-maintainer operability, dismiss stale reviews on push, require review thread resolution), strict up-to-date required status check `CI OK`, blocks force pushes and branch deletion, and configures `bypass_actors: []` (zero bypasses).
- **CODEOWNERS (`.github/CODEOWNERS`)**: Advisory stewardship for critical paths (`.github/`, `infra/`, `AGENTS.md`, `.agents/`, Prisma/Forge migrations, auth, payments, shared contracts). Keep `require_code_owner_review: false` on ruleset `#30711519` while operating solo; enable only when a second authorized reviewer is added.
- **GitHub Environments**:
  - `staging`: restricted via custom branch policy to `staging` only (`can_admins_bypass: false`).
  - `production`: restricted via custom branch policy to `main` only, requires explicit approval from `@matthew110703` (`prevent_self_review: false` for solo-maintainer operability; `can_admins_bypass: false`).
- **Supply-Chain & Workflow Pinning**:
  - All third-party GitHub Actions are pinned to immutable 40-character commit SHAs (maintained via `.github/dependabot.yml`).
  - Deployment CLIs are pinned to reviewed versions (`vercel@69.10.0`, `eas-cli@28.5.0`) rather than floating `@latest`.
  - `.github/workflows/security-baseline.yml` runs checksum-verified `actionlint`, pinned `zizmor`, checksum-verified `gitleaks`, and `actions/dependency-review-action`.
  - GitHub Secret Scanning, Push Protection, and Dependabot vulnerability alerts + automated security updates are enabled.
  - Note on `secrets: inherit`: GitHub Actions forbids `environment:` on a caller `uses:` job, so same-repo `_deploy-*.yml` calls keep `secrets: inherit` to resolve environment-scoped secrets inside the called job's `environment:` context. `VERCEL_TOKEN` and `RENDER_API_KEY` should be scoped directly into `staging` and `production` environments once migrated from repository secrets.

## 7. Rollback Runbook & Legacy Archive

- **Vercel**: Promote the previous healthy deployment in the Vercel Dashboard or via `vercel rollback <url>` (<2 minutes).
- **Render**: Trigger a rollback to the previous live image/commit in Render Dashboard (<2 minutes).
- **Legacy Repos**: The six original standalone repositories (`timmbr-core`, `timmbr-forge`, `timmbr-console`, `timmbr-storefront`, `timmbr-ds`, `timmbr-companion`) remain preserved permanently as **read-only historical archives** after cutover.
