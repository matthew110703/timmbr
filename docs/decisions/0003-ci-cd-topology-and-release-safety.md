# 0003 — Modular CI Validation, Release Safety & Cutover Strategy

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Previously, `.github/workflows/ci.yml` combined PR validation, staging deployment, and direct push-to-`main` production deployment in one monolithic workflow. Its `ci-ok` gate accepted `skipped` blindly without verifying against `plan` outputs, `affected-targets.mjs` lacked broad fallback triggers for `.github/workflows/**` and root lint/Cargo config changes, and no scheduled full-suite or vulnerability scan workflow existed.

GitHub Ruleset `#30711519` (`Protect main and staging`) enforces strict status check `CI OK` with zero bypass actors, so migrating workflows must avoid ambiguous duplicate `CI OK` check names or merge deadlocks.

## Decision

1. **Separate validation from deployment:**
   - `pr-validation.yml`: modular PR and protected-branch validation with pinned action SHAs, pinned scanner binaries (`actionlint` v1.7.12, `zizmor` v1.33.1, `gitleaks` v8.30.1), bounded job timeouts, least-privilege permissions, failure diagnostic artifacts, and fail-closed `evaluate-gate.mjs`.
   - `scheduled-quality.yml`: daily full 19-project verification, full Storefront E2E, full-repo `gitleaks`, and pinned `osv-scanner` v2.8.1 lockfile scans.
   - `staging-deploy.yml` (Phase 5): triggered strictly via hardened `workflow_run` on successful `push`-triggered `PR Validation` runs (never `workflow_dispatch`), validating immutable `workflow_id`, repo, `staging` branch, `push` event, exact-SHA `CI OK`, and stale-run status, then recording GitHub Deployment provenance (`health_smoke_passed: true`).
   - `production-release.yml` (Phase 5): triggered strictly via `push` to `main` (zero `workflow_dispatch` or manual route). Because `staging` is the repository's default branch while GitHub's `production` Environment strictly enforces a `main`-only deployment branch policy, a `workflow_run` trigger would execute with `github.ref == refs/heads/staging` and be rejected by GitHub's environment guard unless the `main`-only policy were weakened. Triggering `production-release.yml` on `push` to `main` preserves GitHub's native `main`-only environment protection while its pre-approval `eligibility-gate` still waits for and validates push-triggered `PR Validation` (by immutable `workflow_id`), exact-SHA `CI OK == success`, verified `staging` deployment + health/smoke provenance, exact git tree equivalence across differing merge/squash SHAs, and pre- plus post-approval stale-release guards.
2. **Ambiguity-free two-step cutover:**
   - Phase 4 introduces `pr-validation.yml` alongside `ci.yml` under gate name `CI OK (Next)` for parallel soak and verification.
   - Phase 5 atomically renames `CI OK (Next)` → `CI OK`, adds `staging-deploy.yml` and `production-release.yml`, and retires `ci.yml` and `security-baseline.yml`.
3. **Hardened affected-project planning:**
   - `affected-targets.mjs` combines `nx show projects --affected` with `git diff --name-only` triggers for workflows, root configs, infra/agent docs, and Rust root files, plus `only_docs_changed` deploy suppression and `!{projectRoot}/AGENTS.md` exclusions in `nx.json`.

## Alternatives Considered

- **In-place edit of `ci.yml`:** Rejected—keeps validation coupled to deployment credentials and prevents soaking the new fail-closed gate alongside the active required check.
- **Immediate rename to `CI OK` while keeping `ci.yml`:** Rejected—produces two simultaneous `CI OK` check runs per PR, causing ambiguous branch-ruleset evaluation.

## Consequences

- Zero downtime or rule-bypass risk during CI/CD migration.
- Unexpectedly skipped or cancelled required jobs are guaranteed to fail the gate (mechanically unit-tested in `infra/scripts/dev/__tests__/ci-gate.test.mjs`).
- Slight temporary CI minute overlap during the brief Phase 4→5 soak window (public repository, zero monetary cost).

## Rollout & Verification

- Phase 4 PR verified via `pnpm test:infra` (including `ci-gate.test.mjs`), `actionlint`, `zizmor`, `gitleaks`, `CI OK`, and `CI OK (Next)`.
- Phase 5 executes the atomic cutover and release-safety drills.
