# Local Development Workflows, Hooks & Scripts

## 1. Toolchain Setup & Health Check

```bash
pnpm env:check        # Runs infra/scripts/doctor.mjs (note: in pnpm 12, `pnpm doctor` invokes pnpm's built-in doctor; use `pnpm env:check` or `pnpm run doctor`)
rustup show           # Ensures pinned Rust 1.97.1 (rustfmt + clippy) is installed once before parallel Nx runs
```

> **Windows Rust Tip**: Always run `rustup show` once on a fresh clone so `1.97.1` is downloaded serially before Nx invokes parallel Cargo tasks (`fmt`, `lint`, `test`, `build`).

## 2. Unified Local & Staging Dev Launcher

Start any app or service with one cross-platform command (`infra/scripts/dev.mjs`):

```bash
pnpm dev:storefront                    # Prompts: 1. Local / 2. Staging
pnpm dev:console --mode=local          # Starts Postgres, Redis, Mailpit + Core (reuses healthy Core) + Console
pnpm dev:storefront --mode=staging     # Connects to https://staging-api.timmbr.com (no local Docker/Core)
pnpm dev:companion --mode=staging      # Expo preview against https://staging-api.timmbr.com/api/v1
pnpm dev:core                          # Local Core API (:8000) + Postgres/Redis/Mailpit + Prisma check
pnpm dev:forge                         # Local Forge Rust worker (:8001) + Postgres/Redis (no Mailpit)
pnpm dev:storefront --mode=local --dry-run --no-prompt  # Inspect resolved startup plan safely
```

- **Storefront Staging Mode:** Copy `infra/dev/profiles/staging.example.json` to gitignored `infra/dev/profiles/staging.local.json` and set `coreInternalKey` (≥32 chars matching staging Core). The launcher validates the key without modifying `.env` files or logging secrets.
- **Safety guarantees:** Never overwrites `.env` files, never kills external processes on port conflicts, uses an advisory startup lock across terminals, reuses already-healthy Core on `:8000`, distinguishes pending Prisma migrations from schema drift (read-only), and stops only launcher-owned child processes on `Ctrl+C` (leaving shared Docker containers running).
- **Direct raw scripts:** `pnpm dev:raw:core`, `pnpm dev:raw:forge`, `pnpm dev:raw:console`, `pnpm dev:raw:storefront`, `pnpm dev:raw:companion` bypass orchestration when needed.

## 3. Local Docker Infrastructure (Non-Cached)

Managed via `infra/docker/docker-compose.yml` and `infra/scripts/infra.mjs`:

```bash
pnpm infra:up         # PostgreSQL 18 (:5432), Redis 8 (:6379), Mailpit (:1025 SMTP / :8025 UI)
pnpm infra:tools      # Core infra + Redis Insight (:5540)
pnpm infra:status     # Live container health dashboard
pnpm infra:logs       # Stream logs
pnpm infra:down       # Stop containers (preserves volumes)
pnpm db:restore:dump  # Restore infra/backups/timmbr-neon.dump (or infra/timmbr-neon.dump) + apply Prisma migrations
```

### Volume Preservation Safeguard

`infra/docker/docker-compose.yml` declares explicit external-safe `name:` values (`TIMMBR_PG_VOLUME`, defaulting to `timmbr-core_timmbr_postgres_data_v18`) so moving the compose file never orphans existing local database volumes. Check your existing volumes with `docker volume ls` before your first `pnpm infra:up`.

## 4. Shift-Left Git Hooks (Husky)

Hooks provide fast local feedback backed by `.nx/cache` (catching ~95% of issues before spending CI minutes), while **GitHub Actions remains the authoritative verification gate**:

| Hook                | Runs                                                                                                                                                     | Escape Hatch                    |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------ |
| `.husky/pre-commit` | `lint-staged`: ESLint `--fix` (with `@nx/enforce-module-boundaries`) + Prettier on staged JS/TS/JSON/MD/CSS/YAML; `cargo fmt -- --check` on staged `.rs` | `--no-verify` (not recommended) |
| `.husky/commit-msg` | `commitlint` (Conventional Commits: `feat(storefront): ...`)                                                                                             | —                               |
| `.husky/pre-push`   | `infra/scripts/hooks/pre-push.mjs`: runs `nx affected -t lint typecheck test` against `origin/staging` (cached locally in `.nx/cache`)                   | `SKIP_PRE_PUSH=1 git push`      |

## 5. Local Verification Commands

```bash
pnpm verify           # Runs nx affected -t lint typecheck test build build-storybook
pnpm verify:all       # Full monorepo verification across all 19 Nx projects
pnpm test:infra       # Unit tests for the unified dev launcher (infra/scripts/dev)
pnpm test:e2e         # Full Playwright E2E suite against apps/storefront
pnpm --filter @timmbr/storefront test:smoke   # Fast Playwright @smoke suite
```

## 6. Storybook & Mobile Companion Workflows

- **Web Storybook**: `pnpm dev:storybook` (`http://localhost:6006`) documents `@timmbr/ui`, `@timmbr/icons`, and `@timmbr/motion`.
- **Native-Preview Storybook**: `pnpm dev:native-storybook` (`http://localhost:6007`) is a **web-rendered Storybook 10 (`@storybook/nextjs-vite`)** preview of `@timmbr/native-ui`'s web build (`dist/index.js`) with mobile viewports. It is _not_ an on-device React Native Storybook.
- **On-Device Native Verification**: Verify true React Native rendering (`@timmbr/native-ui/native`, NativeWind v4, Reanimated, Worklets) inside `apps/companion`:
  ```bash
  pnpm dev:companion
  pnpm --filter @timmbr/companion apk:dev    # Local Android APK build (preserves Windows MAX_PATH CMake fix)
  pnpm --filter @timmbr/companion apk:stage  # Local staging release APK
  ```
  Always execute `eas build` from `apps/companion` (`cd apps/companion && eas build ...`).
