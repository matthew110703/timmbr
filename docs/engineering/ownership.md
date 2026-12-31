# Engineering Ownership, Governance Cadence & Operational Checklists

This document establishes accountable ownership and recurring operational practices for the Timmbr monorepo after the Phase 1–7 engineering overhaul.

---

## 1. Domain Ownership Matrix

| Domain                         | Scope                                                                                                             | Primary Owner    | Backup / Future Slot   | Escalation & Artifacts                                                           |
| :----------------------------- | :---------------------------------------------------------------------------------------------------------------- | :--------------- | :--------------------- | :------------------------------------------------------------------------------- |
| **Architecture & Boundaries**  | Nx project graph (`nx.json`), ESLint module boundaries (`eslint.config.mjs`), shared packages, ADRs               | `@matthew110703` | _TBD (2nd maintainer)_ | `docs/decisions/`, `docs/architecture/monorepo.md`                               |
| **CI/CD & Release Safety**     | `.github/workflows/**`, `infra/scripts/ci/**`, Ruleset `#30711519`, GitHub Environments (`staging`, `production`) | `@matthew110703` | _TBD (2nd maintainer)_ | `docs/deployment/ci-cd-and-runbooks.md`, `docs/testing/ci-policy.md`, `ADR-0003` |
| **Database & Migrations**      | `services/core/prisma/**` (single DDL owner), Forge table compatibility, backup/restore rehearsals                | `@matthew110703` | _TBD (2nd maintainer)_ | `.agents/rules/database-and-migrations.md`, `ADR-0004`                           |
| **Security & Supply Chain**    | Auth/RBAC, Razorpay webhooks, SSRF guards, Dependabot, `gitleaks`, `zizmor`, `osv-scanner`, secret hygiene        | `@matthew110703` | _TBD (2nd maintainer)_ | `.agents/rules/security-and-auth.md`, `docs/engineering/audit-findings.md`       |
| **Local Dev & Infra**          | `infra/scripts/dev*`, `infra/docker/docker-compose.yml`, `infra/env/README.md`, `pnpm test:infra`                 | `@matthew110703` | _TBD (2nd maintainer)_ | `docs/development/workflows-and-hooks.md`, `ADR-0001`                            |
| **AI Engineering Environment** | Root `AGENTS.md`, `.agents/**`, nested `AGENTS.md`, thin `CLAUDE.md` & `.cursor/rules/timmbr.mdc`                 | `@matthew110703` | _TBD (2nd maintainer)_ | `ADR-0002`, `infra/scripts/dev/__tests__/agent-docs.test.mjs`                    |

> **Solo-Maintainer Governance Note:** While `@matthew110703` operates solo, Ruleset `#30711519` keeps `required_approving_review_count: 0` and `require_code_owner_review: false`, and `production` Environment keeps `prevent_self_review: false` with `can_admins_bypass: false`. When a second authorized maintainer joins, enable `required_approving_review_count: 1`, `require_code_owner_review: true`, and `prevent_self_review: true`.

---

## 2. Recurring Review Cadence

### Weekly (15 minutes)

- Review open Dependabot PRs (GitHub Actions SHAs, npm, Cargo) and `scheduled-quality.yml` nightly runs.
- Download and inspect the `scheduled-osv-report` JSON artifact when new critical/high advisories appear; batch compatible upgrades rather than merging blindly.
- Confirm `staging` deployments and `/health/ready` endpoints across Storefront, Console, Core, and Forge are green.

### Monthly — CI Cost, Duration & Flakiness Review

Check the last 30 days of `PR Validation`, `Staging Deploy`, and `Scheduled Full Quality & Security`:

- [ ] **Duration budget:** Confirm affected PR runs complete in <5m for single-app JS changes and <10m for full Rust + JS changes.
- [ ] **Cache effectiveness:** Verify `.nx/cache` and `Swatinem/rust-cache` hit rates remain healthy; investigate unexpected cache busts.
- [ ] **Flaky-test audit:** Count reruns caused by external or timing flakes (e.g., `next/font/google` build fetch, Playwright timeouts). Track recurring flakes in GitHub Issues and fix root cause—never add `continue-on-error` to required checks.
- [ ] **Audit backlog burn-down:** Review open tracked items in `docs/engineering/audit-findings.md` (`AUD-010`, `AUD-013`, `AUD-014`, `AUD-005`, `AUD-015`).

### Quarterly — Security, Secrets & Backup/Restore Rehearsal

- [ ] Verify GitHub Ruleset `#30711519` still has `bypass_actors: []` and `CI OK` strict up-to-date enforcement.
- [ ] Verify `staging` and `production` GitHub Environments still enforce custom branch policies (`staging` only / `main` only), `can_admins_bypass: false`, and `production` required reviewer.
- [ ] Audit Vercel/Render tokens and rotate expiring secrets (`VERCEL_TOKEN`, `RENDER_API_KEY`, `CORE_INTERNAL_KEY`, `JWT_*`, `RAZORPAY_*`) cleanly across environment scopes without committing secrets to git or checkpoints.
- [ ] Execute the **PostgreSQL Backup & Restore Rehearsal** below and record the result in the Rehearsal Log.

---

## 3. PostgreSQL Backup & Restore Rehearsal Runbook

Application rollback (Vercel/Render) never restores PostgreSQL schema or data. Rehearse isolated dump restoration quarterly using `infra/scripts/restore-neon-dump.mjs`:

1. Start local PostgreSQL 18 via `pnpm infra:up` (requires Docker Desktop running).
2. Place a sanitized Neon dump at `infra/backups/timmbr-neon.dump` (gitignored).
3. Create an isolated rehearsal database so local dev data is untouched:
   ```bash
   docker exec -i timmbr-postgres psql -U timmbr -d postgres -c "DROP DATABASE IF EXISTS timmbr_restore_drill; CREATE DATABASE timmbr_restore_drill;"
   ```
4. Restore the dump into the isolated database:
   ```bash
   node infra/scripts/restore-neon-dump.mjs infra/backups/timmbr-neon.dump timmbr_restore_drill
   ```
5. Verify schema & migration integrity against the restored database:
   ```bash
   DATABASE_URL="postgresql://timmbr:timmbr@127.0.0.1:5432/timmbr_restore_drill" pnpm --filter @timmbr/core exec prisma migrate deploy
   DATABASE_URL="postgresql://timmbr:timmbr@127.0.0.1:5432/timmbr_restore_drill" pnpm --filter @timmbr/core exec prisma migrate status
   DATABASE_URL="postgresql://timmbr:timmbr@127.0.0.1:5432/timmbr_restore_drill" pnpm --filter @timmbr/core exec prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
   ```
6. Boot Core briefly against `timmbr_restore_drill` (or run Core health check) and verify `GET /health/ready` returns HTTP 200 with `database: "up"` and `redis: "up"`.
7. Drop `timmbr_restore_drill` once verified and log the drill below.

### Backup/Restore Rehearsal Log

| Date       | Operator        | Target                         | Result                             | Notes                                                                                                                                          |
| :--------- | :-------------- | :----------------------------- | :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-31 | Phase 7 Rollout | Local Docker `timmbr-postgres` | **Deferred (Host Docker Stopped)** | `infra/scripts/restore-neon-dump.mjs` audited and runbook verified; live container rehearsal deferred until Docker Desktop is running locally. |

---

## 4. SBOM & Incremental Observability Policy

- **SBOM Generation:** GitHub's native Dependency Graph + `scheduled-quality.yml` `osv-scanner` (`v2.8.1` SHA256-verified) already cover lockfile vulnerability scanning across `pnpm-lock.yaml` and `Cargo.lock`. Adding CycloneDX SBOM artifacts on release tags (`main` releases) is optional and should be enabled only when external compliance or customer supply-chain attestation requires signed SBOM attachments.
- **OpenTelemetry Evaluation Criteria:** Do not adopt a paid APM or full OpenTelemetry collector stack prematurely. Before introducing OTel SDKs:
  1. Verify end-to-end `x-request-id` / `x-correlation-id` propagation across Storefront → Core (`main.ts` `onRequest`/`onSend`) → Forge (`tracing` spans).
  2. Define concrete SLOs, alert thresholds, and log retention budgets.
  3. Re-evaluate OTLP export only when distributed latency diagnosis cannot be answered with structured Pino + `tracing` JSON logs.
