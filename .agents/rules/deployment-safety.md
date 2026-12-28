# Deployment & Operational Safety Rules

Reference: `docs/deployment/ci-cd-and-runbooks.md`.

1. **Release invariant:** No commit may be deployed unless all required validation checks (`CI OK`) succeeded for that **exact commit SHA**. Never treat failed, cancelled, missing, or unexpectedly skipped required checks as success.
2. **Protected branches & environments:** Respect GitHub Ruleset `#30711519` (`Protect main and staging`, zero bypass actors) and protected Environments (`staging` → `staging` branch only; `production` → `main` branch only + required reviewer `@matthew110703` + `can_admins_bypass: false`).
3. **No autonomous production deployment:** AI agents may prepare release PRs, verification evidence, and runbooks, but must never autonomously approve or execute production deployments or introduce unguarded `workflow_dispatch` deployment routes.
4. **Workflow supply-chain hygiene:** Pin all third-party GitHub Actions to 40-char commit SHAs, pin CLI/scanner versions (`vercel`, `eas-cli`, `actionlint`, `zizmor`, `gitleaks`), enforce least-privilege `permissions:`, set `persist-credentials: false`, bound job timeouts, and pass untrusted/interpolated expressions through `env:` instead of raw `run:` templates.
5. **Post-deploy verification & rollback discipline:** Verify `/health/ready` and critical routes after deployment; keep application rollback (Vercel/Render) strictly separate from database restoration.
