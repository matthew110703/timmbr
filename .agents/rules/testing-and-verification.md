# Testing & Verification Rules

1. **Match verification to the real runtime surface:**
   - UI changes → `lint`, `typecheck`, unit tests, `build`, plus real browser/DOM or Playwright (`@smoke`) verification.
   - Core API changes → Jest unit tests + Supertest/integration verification covering validation, auth/RBAC, and persistence boundaries.
   - Prisma changes → clean-DB `prisma migrate deploy` + `prisma migrate diff --exit-code`.
   - Forge Rust changes → `nx run-many -t fmt lint test build --projects=timmbr-forge` (isolated `CARGO_TARGET_DIR`).
   - Root tooling / launcher / CI changes → `pnpm test:infra`, `actionlint`, `zizmor`, `gitleaks`, and live CLI/workflow drills.
2. **Regression tests for bugs:** Add a failing regression test before fixing reproducible defects whenever practical.
3. **Never weaken checks:** Do not delete failing tests, relax assertions, or add `continue-on-error` just to make a check green.
4. **Honest reporting:** Report exact commands executed and actual results. Explicitly list any check not run (e.g., Docker stopped, browser tool unavailable) and why—never imply an unrun check passed.
