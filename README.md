# Timmbr Monorepo

Unified polyglot monorepo for the Timmbr platform orchestrated by **Nx `24.2.1`**, **pnpm `12.15.0`**, and a root **Rust `1.97.1` Cargo workspace**.

## Workspace Layout

| Directory                  | Purpose                                                                    | Projects                                          |
| :------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------ |
| `apps/storefront`          | Single modular Next.js 16 customer storefront (port `3000`)                | `@timmbr/storefront`                              |
| `apps/console`             | Next.js 16 internal admin console (port `5000`)                            | `@timmbr/console`                                 |
| `apps/companion`           | Expo ~58 / React Native 0.88 staff companion app (`@nx/expo`)              | `@timmbr/companion`                               |
| `apps/storybook`           | Web Design System Storybook 10 (port `6006`)                               | `@timmbr/storybook`                               |
| `apps/native-storybook`    | Web-rendered Storybook 10 preview for `@timmbr/native-ui` (port `6007`)    | `@timmbr/native-storybook`                        |
| `services/core`            | NestJS 11 + Fastify 5 + Prisma 7 core API & worker (port `8000`)           | `@timmbr/core`                                    |
| `services/forge`           | Rust 1.97.1 Axum + SQLx + Redis Streams background processor (port `8001`) | `timmbr-forge`                                    |
| `packages/design-system/*` | Reusable design tokens, icons, motion, hooks, web UI, native UI            | `@timmbr/{theme,icons,motion,hooks,ui,native-ui}` |
| `packages/storefront/*`    | Storefront domain libraries                                                | `@timmbr/{auth,cms,payments}`                     |
| `packages/shared/*`        | Cross-platform pure TS utilities (and future M9 `contracts`)               | `@timmbr/utils`                                   |
| `packages/config/*`        | Shared ESLint 9 & TypeScript presets                                       | `@timmbr/{eslint-config,tsconfig}`                |
| `crates/`                  | Reserved for future shared Rust library crates                             | —                                                 |
| `infra/`                   | Canonical Docker Compose, local infra/verify scripts, env docs             | —                                                 |
| `.github/workflows/`       | Authoritative GitHub Actions CI/CD & reusable deploy workflows             | —                                                 |

## Quickstart

```bash
# 1. Check local toolchains (Node 24.22.1, pnpm 12.15.0, Nx 24.2.1, Rust 1.97.1, Docker)
pnpm env:check

# 2. Install workspace dependencies
pnpm install

# 3. Start local PostgreSQL 18, Redis 8, and Mailpit
pnpm infra:up

# 4. Run individual applications or services
pnpm dev:core              # NestJS API (:8000)
pnpm dev:forge             # Rust Forge (:8001)
pnpm dev:storefront        # Unified Storefront (:3000)
pnpm dev:console           # Admin Console (:5000)
pnpm dev:storybook         # Web Storybook (:6006)
pnpm dev:native-storybook  # Native-Preview Storybook (:6007)
pnpm dev:companion         # Expo Dev Client

# 5. Run local affected verification before pushing
pnpm verify                # Affected lint, typecheck, test, build, build-storybook
pnpm verify:all            # Full monorepo check
pnpm graph                 # Interactive Nx dependency graph
```

## Documentation

See [docs/README.md](docs/README.md) for the complete documentation index covering monorepo architecture, App Router conventions, API contracts, local hooks, environment variables, and CI/CD deployment runbooks.
