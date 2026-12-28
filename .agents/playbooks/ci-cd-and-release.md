# Playbook: CI/CD & Release Readiness

Use for any change to `.github/workflows/**`, `infra/scripts/ci/**`, GitHub rulesets/environments, Dockerfiles, or deployment runbooks (always **Tier 3 — High Risk**).

1. **Load safety baseline:** Read `.agents/rules/deployment-safety.md` and `docs/deployment/ci-cd-and-runbooks.md`.
2. **Preserve fail-closed invariants:**
   - Never weaken `CI OK`, add `continue-on-error` to required checks, or accept unexpected `skipped`/`cancelled` states as success.
   - Pin all third-party GitHub Actions to full 40-char commit SHAs and pin CLI/scanner versions (`vercel`, `eas-cli`, `actionlint`, `zizmor`, `gitleaks`).
   - Use least-privilege `permissions:`, `persist-credentials: false`, bounded `timeout-minutes`, and pass interpolated values via `env:` (never raw `${{ ... }}` in `run:`).
   - Preserve exact-SHA validation, staging promotion eligibility, stale-release protection, and protected `production` Environment approval (`matthew110703`, no bypass, no `workflow_dispatch` prod deploy route).
3. **Verify mechanically before and on PR:**
   - Confirm zero unpinned actions and zero floating `@latest` CLIs.
   - Verify `actionlint`, `zizmor`, `gitleaks`, `dependency-review`, and `CI OK` pass on the PR.
   - During CI migrations, never create ambiguous duplicate `CI OK` check names and never retire the old workflow until the replacement is verified on both `staging` and `main`.
4. **Mandatory Independent Verifier:** Review workflow triggers, `workflow_run` trust boundaries, permissions, and rollback runbook updates independently before merging.
