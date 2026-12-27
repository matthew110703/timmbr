# Timmbr Documentation Index

## Architecture

- [Monorepo Architecture & Boundaries](architecture/monorepo.md) — Project graph, Nx tags, `@nx/enforce-module-boundaries`, Rust Cargo workspace, and scaling playbooks.
- [Frontend Next.js App Router Conventions](architecture/frontend-app-router.md) — Canonical folder layout for `apps/storefront` and `apps/console`.
- [API Contracts Strategy](architecture/api-contracts.md) — OpenAPI/Zod HTTP contract boundary (`services/core` → web/mobile) and Redis Streams service envelopes (`services/core` ↔ `services/forge`).

## Development & Operations

- [Local Workflows, Hooks & Scripts](development/workflows-and-hooks.md) — Husky hooks (`pre-commit`, `commit-msg`, `pre-push`), `pnpm verify`, Docker Compose volume safeguards, and Windows Android builds.
- [CI/CD & Deployment Runbooks](deployment/ci-cd-and-runbooks.md) — Authoritative GitHub Actions pipeline, `ci-ok` branch protection, Vercel/Render/EAS deployments, and rollback playbooks.
- [Environment Variable Matrix](../infra/env/README.md) — Required variables across local dev, Vercel, Render, and EAS.

## Domain Documentation

- [Product Catalog](PRODUCT_CATALOG.md)
- [Attributes](ATTRIBUTES.md)
- [Order Flow](order-flow.md)
- [Review System](review-system.md)
- [Forge Background Service](timmbr-forge-service.md)
- [Companion PRD](timmbr-companion-prd.md) & [Companion FCM](timmbr-companion-fcm.md)
