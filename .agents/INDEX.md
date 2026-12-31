# Timmbr Agent Context Index (`.agents/INDEX.md`)

Read this index to select **only** the context relevant to the current request. Never bulk-load unrelated playbooks, rules, or docs.

## Natural-Language Task Routing Matrix

| Request Pattern                    | Playbook                                                 | Nested `AGENTS.md`                                      | Rules & Docs                                                                               |
| :--------------------------------- | :------------------------------------------------------- | :------------------------------------------------------ | :----------------------------------------------------------------------------------------- |
| Storefront UI / pages / checkout   | `.agents/playbooks/ui-implementation.md`                 | `apps/storefront/AGENTS.md`                             | `component-organization.md`, `motion-guidelines.md`, `frontend-app-router.md`              |
| Console admin UI / tables / forms  | `.agents/playbooks/ui-implementation.md`                 | `apps/console/AGENTS.md`                                | `component-organization.md`, `frontend-app-router.md`                                      |
| Companion mobile screens / Expo    | `.agents/playbooks/ui-implementation.md`                 | `apps/companion/AGENTS.md`                              | `architecture-and-boundaries.md`, `testing-and-verification.md`                            |
| Design system / motion / Storybook | `.agents/playbooks/ui-implementation.md`                 | —                                                       | `motion-guidelines.md`, `.agents/skills/timmbr-motion/SKILL.md`                            |
| Core API endpoint / NestJS logic   | `.agents/playbooks/api-change.md` or `feature.md`        | `services/core/AGENTS.md`                               | `security-and-auth.md`, `api-contracts.md`, `testing-and-verification.md`                  |
| Bug report / unexpected failure    | `.agents/playbooks/bug-investigation.md`                 | Owning app/service                                      | `engineering-principles.md`, `testing-and-verification.md`                                 |
| Prisma schema / SQLx migration     | `.agents/playbooks/database-migration.md`                | `services/core/AGENTS.md` or `services/forge/AGENTS.md` | `database-and-migrations.md`, `testing-and-verification.md`                                |
| Rust Forge worker / Redis Streams  | `.agents/playbooks/feature.md` or `bug-investigation.md` | `services/forge/AGENTS.md`                              | `database-and-migrations.md`, `security-and-auth.md`, `docs/timmbr-forge-service.md`       |
| Bounded cleanup / restructure      | `.agents/playbooks/refactoring.md`                       | Affected project(s)                                     | `engineering-principles.md`, `architecture-and-boundaries.md`                              |
| Design / system tradeoff / ADR     | `.agents/playbooks/architecture-design.md`               | Affected project(s)                                     | `docs/architecture/monorepo.md`, `docs/decisions/README.md`                                |
| PR or diff audit / review          | `.agents/playbooks/code-review.md`                       | Affected project(s)                                     | `security-and-auth.md`, `architecture-and-boundaries.md`, `testing-and-verification.md`    |
| "How does X work?" (read-only)     | `.agents/playbooks/investigation.md`                     | Target project(s)                                       | Minimal matching `docs/*` only (zero edits, zero checkpoints)                              |
| CI/CD, GitHub, deploy, release     | `.agents/playbooks/ci-cd-and-release.md`                 | —                                                       | `deployment-safety.md`, `docs/deployment/ci-cd-and-runbooks.md`                            |
| Cross-project coordinated work     | `.agents/playbooks/feature.md`                           | All affected projects                                   | `architecture-and-boundaries.md`, `.agents/state/checkpoint.template.md`, `.agents/roles/` |

## Task Playbooks (`.agents/playbooks/`) — Load At Most 1–2 Matching

| File                                       | Purpose                                                      | Read When                                                           |
| :----------------------------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------ |
| `.agents/playbooks/feature.md`             | Sequence new capabilities into verifiable units              | Implementing a new feature or cross-project change                  |
| `.agents/playbooks/bug-investigation.md`   | Root-cause trace, regression test first, minimal fix         | Diagnosing or fixing any defect or regression                       |
| `.agents/playbooks/refactoring.md`         | Safe structural cleanup without mixing behaviour edits       | Cleaning duplication, complexity, or module layout                  |
| `.agents/playbooks/architecture-design.md` | Data shapes, boundaries, tradeoffs, and ADRs                 | Designing new modules, contracts, or system changes                 |
| `.agents/playbooks/ui-implementation.md`   | Web/mobile UI workflow with real visual/browser verification | Building or modifying Storefront, Console, Companion, or DS UI      |
| `.agents/playbooks/database-migration.md`  | Safe schema evolution and clean-DB verification              | Touching Prisma schema/migrations or Forge SQLx migrations          |
| `.agents/playbooks/api-change.md`          | DTOs, auth/RBAC, OpenAPI contracts, consumer sync            | Adding or changing HTTP/BFF endpoints or response shapes            |
| `.agents/playbooks/code-review.md`         | Evidence-backed security, boundary, and quality diff review  | Reviewing a PR, branch diff, or self-auditing before PR             |
| `.agents/playbooks/investigation.md`       | Strict read-only codebase/architecture analysis              | Answering "how/why does X work?" with zero edits or checkpoints     |
| `.agents/playbooks/ci-cd-and-release.md`   | Fail-closed CI, pinned supply chain, release safety          | Changing `.github/workflows/`, `infra/scripts/ci/`, or deploy steps |

## Specialist Roles (`.agents/roles/`) — Load Only When Delegating

| File                                    | Purpose                                                            | Read When                                                                                |
| :-------------------------------------- | :----------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| `.agents/roles/implementer.md`          | Bounded write-slice owner with strict path isolation               | Delegating an implementation slice in Tier 2/3 work                                      |
| `.agents/roles/investigator.md`         | Strictly read-only bulk explorer returning cited summaries         | Delegating broad search/analysis to guard orchestrator context                           |
| `.agents/roles/tester.md`               | Behaviour-focused unit, integration, and E2E test authoring        | Delegating dedicated test coverage or regression suites                                  |
| `.agents/roles/independent-verifier.md` | Non-implementer verification against original criteria & real diff | Tier 3 or high-risk changes (auth, payments, inventory, migrations, security, CI/deploy) |
| `.agents/roles/reviewer.md`             | Adversarial security, boundary, and contract diff review           | High-risk or cross-project diff review before opening/merging PR                         |

## Persistent Rules (`.agents/rules/`) — Load Only Applicable Domains

| File                                           | Purpose                                                      | Read When                                                   |
| :--------------------------------------------- | :----------------------------------------------------------- | :---------------------------------------------------------- |
| `.agents/rules/engineering-principles.md`      | Core Timmbr engineering & verification principles            | Any Tier 2/3 implementation, debugging, or refactor         |
| `.agents/rules/architecture-and-boundaries.md` | Nx tags, module boundaries, package ownership                | Adding imports, packages, or cross-project code             |
| `.agents/rules/component-organization.md`      | Next.js App Router & component co-location rules             | Working in `apps/storefront` or `apps/console`              |
| `.agents/rules/motion-guidelines.md`           | Centralized `@timmbr/motion` & CSS fallback rules            | Adding or editing UI animations/transitions                 |
| `.agents/rules/security-and-auth.md`           | Auth/RBAC, secret boundaries, webhooks, SSRF, PII            | Touching auth, payments, BFF, uploads, env, or public APIs  |
| `.agents/rules/database-and-migrations.md`     | Prisma vs. Forge SQLx ownership & expand-and-contract        | Touching schemas, queries, transactions, or migrations      |
| `.agents/rules/api-contracts.md`               | OpenAPI source of truth & consumer compatibility             | Changing Core routes, DTOs, or frontend/mobile API clients  |
| `.agents/rules/testing-and-verification.md`    | Real-surface verification & honest completion criteria       | Verifying any non-trivial change or adding tests            |
| `.agents/rules/deployment-safety.md`           | Fail-closed CI, protected branches/envs, rollback discipline | Touching CI/CD, Docker, env configs, or deployment runbooks |

## Nested `AGENTS.md`, Skills, State & Authoritative Docs

- **Nested instructions:** `apps/storefront/AGENTS.md`, `apps/console/AGENTS.md`, `apps/companion/AGENTS.md`, `services/core/AGENTS.md`, `services/forge/AGENTS.md` (load only for the area touched).
- **Domain skills:** `.agents/skills/timmbr-motion/SKILL.md` (read when authoring/refactoring `@timmbr/motion` or animated `@timmbr/ui` components).
- **Checkpoints (Tier 3 / substantial tasks only):** `.agents/state/checkpoint.template.md` → active gitignored files in `.agents/state/checkpoints/<task-slug>.md`.
- **Authoritative docs (load selectively):**
  - `docs/architecture/monorepo.md` — Nx tag matrix, caching, Rust integration, scaling playbooks.
  - `docs/architecture/api-contracts.md` — Core HTTP OpenAPI roadmap & Core↔Forge Redis Streams contract.
  - `docs/architecture/frontend-app-router.md` — Storefront & Console App Router layout and BFF structure.
  - `docs/deployment/ci-cd-and-runbooks.md` — GitHub Actions, rulesets, Environments, Vercel/Render deploys, rollback.
  - `docs/testing/ci-policy.md` — CI verification layers, fail-closed gate semantics, flaky-test policy, cutover procedure.
  - `docs/engineering/audit-findings.md` — Prioritized Phase 6 codebase audit findings register & remediation status.
  - `docs/engineering/ownership.md` — Domain ownership matrix, monthly CI/flakiness review checklist, backup/restore rehearsal runbook.
  - `docs/engineering/baseline-inventory.md` — Post-overhaul 19-project Nx inventory, workflow catalog, and GitHub controls baseline.
  - `docs/development/workflows-and-hooks.md` — Unified `pnpm dev:*` launcher, Docker Compose, Husky hooks, Storybook/Expo.
  - `infra/env/README.md` — Canonical environment variables matrix & secret classification.
  - `docs/decisions/README.md` — Architecture Decision Records (ADRs).
  - Domain specs (read only when working in that domain): `docs/PRODUCT_CATALOG.md`, `docs/ATTRIBUTES.md`, `docs/order-flow.md`, `docs/review-system.md`, `docs/timmbr-forge-service.md`, `docs/timmbr-companion-prd.md`, `docs/timmbr-companion-fcm.md`.
