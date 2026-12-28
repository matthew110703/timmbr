# CI Validation & Test Policy

## 1. Verification Layers

| Layer                                                                                                    | Workflow / Job                                 | Trigger                                                                  | Failure Policy                                       |
| :------------------------------------------------------------------------------------------------------- | :--------------------------------------------- | :----------------------------------------------------------------------- | :--------------------------------------------------- |
| Workflow lint & security (`actionlint` v1.7.12, `zizmor` v1.33.1, `gitleaks` v8.30.1, Dependency Review) | `pr-validation.yml` (`security-and-workflows`) | Every PR & push to `staging`/`main`                                      | Fail-closed (blocks gate)                            |
| Infra, launcher & agent hygiene (`pnpm test:infra`)                                                      | `pr-validation.yml` (`infra-checks`)           | Changes to `infra/**`, `.agents/**`, `AGENTS.md`, workflows, root config | Fail-closed when expected                            |
| Static quality & unit/build (`lint`, `typecheck`, `test`, `build`, Core `smoke:import`)                  | `pr-validation.yml` (`js-checks`)              | Affected JS/TS projects or root config fallback                          | Fail-closed when expected                            |
| Storybook build verification                                                                             | `pr-validation.yml` (`storybook-checks`)       | Affected `@timmbr/storybook` / `@timmbr/native-storybook`                | Fail-closed when expected                            |
| Rust Forge (`fmt`, `clippy -D warnings`, `test`, `build --release`)                                      | `pr-validation.yml` (`rust-checks`)            | Affected `timmbr-forge` or root Cargo/toolchain files                    | Fail-closed when expected                            |
| Prisma clean-DB migrations (`migrate deploy` + `migrate diff --exit-code`)                               | `pr-validation.yml` (`core-migrations`)        | Affected `@timmbr/core`                                                  | Fail-closed when expected                            |
| Storefront Playwright `@smoke`                                                                           | `pr-validation.yml` (`storefront-smoke`)       | Affected `@timmbr/storefront`                                            | Fail-closed when expected; uploads traces on failure |
| Scheduled full verification & security (`osv-scanner` v2.8.1, full 19-project build/test, full E2E)      | `scheduled-quality.yml`                        | Daily `03:00 UTC` + manual dispatch                                      | Reports failures + diagnostic artifacts              |

> **Core E2E / Integration Note:** `services/core/test/app.e2e-spec.ts` is currently NestJS's default starter stub (`Hello World!`) rather than a real Fastify/Postgres/Redis suite. Real Core integration tests will be authored and wired into `pr-validation.yml` during Phase 6.

## 2. Fail-Closed Gate Semantics (`infra/scripts/ci/evaluate-gate.mjs`)

- Every conditional job is paired with an explicit `expect_*` flag emitted by `infra/scripts/ci/affected-targets.mjs`.
- If `expect_X == 'true'`, job `X` **must** conclude with `success`; `failure`, `cancelled`, empty, or **unexpected `skipped`** fails the gate.
- `skipped` is permitted **only** when `expect_X == 'false'`.
- `continue-on-error` is prohibited on required validation checks.
- Manual `workflow_dispatch` validation runs are diagnostic-only and **never** authorize staging or production deployments.

## 3. Flaky-Test Handling Policy

1. **Never mask flakes:** Do not add `continue-on-error`, skip assertions, or add unbounded blind retries to turn a red required gate green.
2. **Preserve diagnostics:** Failure artifacts (`playwright-report/`, `test-results/`, migration diff logs) are uploaded automatically on failure.
3. **Quarantine only with tracking:** If an external/timing flake blocks unrelated PRs, move only the specific flaky spec out of `@smoke` into the scheduled E2E suite in a reviewed PR linked to a tracking issue with an owner, and restore it once the root cause is fixed.

## 4. Safe CI Cutover Procedure (Preserving Ruleset `#30711519`)

1. **Phase 4 (Parallel Soak):** `pr-validation.yml` runs alongside legacy `ci.yml` using the non-colliding gate name `CI OK (Next)`, keeping `ci.yml`'s `CI OK` unambiguous for Ruleset `#30711519`.
2. **Verification:** Verify `pr-validation.yml` across PRs targeting `staging` (and `main`), affected/unaffected paths, failure/cancellation/skipped-job tests, and `evaluate-gate.mjs` unit tests.
3. **Phase 5 Atomic Cutover:** In a single PR introducing `staging-deploy.yml` and `production-release.yml`, rename `pr-validation.yml`'s gate to `CI OK` and retire `ci.yml` + `security-baseline.yml`, then confirm Ruleset `#30711519` recognizes the single `CI OK` context cleanly.
