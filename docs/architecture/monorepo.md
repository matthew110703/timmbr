# Monorepo Architecture & Boundaries

## 1. Tooling & Pinned Versions

- **Orchestrator**: `nx@24.2.1` with matching `@nx/expo@24.2.1`, `@nx/storybook@24.2.1`, and `@nx/eslint-plugin@24.2.1`.
- **Package Manager**: `pnpm@12.15.0` (`nodeLinker: isolated`, internal `workspace:*` linking, conservative `catalog:` for shared tooling only).
- **Rust Toolchain**: Pinned in root `rust-toolchain.toml` at exact **`1.97.1`** (`rustfmt` + `clippy`), synced across local dev, Nx `rustGlobals`, `services/forge/Dockerfile`, and GitHub Actions.
- **Node.js**: Pinned in `.nvmrc` at `24.22.1`.

## 2. Project Tag Taxonomy & Automated Boundaries

Every project declares three orthogonal tags in `project.json` enforced by `@nx/enforce-module-boundaries` in root `eslint.config.mjs`:

| Dimension    | Tags                                                                                                                                        |
| :----------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| **Scope**    | `scope:storefront`, `scope:console`, `scope:companion`, `scope:ds`, `scope:ds-native-docs`, `scope:backend`, `scope:shared`, `scope:config` |
| **Type**     | `type:app`, `type:service`, `type:lib`, `type:config`                                                                                       |
| **Platform** | `platform:web`, `platform:native`, `platform:node`, `platform:rust`, `platform:universal`                                                   |

### Enforced Dependency Rules

1. **No app/service imports**: No project may import any `type:app` or `type:service`.
2. **Platform isolation**: `platform:native` (`apps/companion`, `@timmbr/native-ui`) may only depend on `platform:native` or `platform:universal` — web-only UI (`@timmbr/ui`, `@timmbr/motion`, `@timmbr/hooks`, `@timmbr/auth`) is blocked at lint time.
3. **Backend isolation**: Frontends and mobile may never import `scope:backend` internals.
4. **Domain separation**: `scope:console` cannot import `scope:storefront` (`@timmbr/auth`, `@timmbr/cms`, `@timmbr/payments`); `scope:ds` cannot import `scope:storefront` (prevents circular dependencies).

## 3. Nx Task Dependencies & Cache Inputs

- `build` depends on `^build` and uses `production` inputs (excluding tests, stories, `.storybook/`, and `e2e/`).
- Generic `lint`, `test`, and `typecheck` do **not** impose blanket `^build`; only projects consuming compiled `dist/` outputs declare explicit `dependsOn: ["^build"]` in their `project.json`.
- `build-storybook` uses dedicated `storybook` inputs so story/config changes invalidate Storybook builds without invalidating Next.js app builds.
- Destructive infrastructure, database mutations (`db:migrate`, `db:push`, `db:seed`, `db:reset`, `db:restore:dump`), and deployments are **never cached** (`cache: false` or standalone scripts).

## 4. Polyglot Rust Integration

- Root `Cargo.toml` defines a virtual workspace (`resolver = "2"`, `members = ["services/forge"]`).
- `services/forge/project.json` integrates Cargo via `nx:run-commands` using isolated `CARGO_TARGET_DIR` paths per target:
  - `lint` (`cargo clippy -- -D warnings`) → `target/nx/clippy`
  - `test` (`cargo test`) → `target/nx/test`
  - `build` (`cargo build --release`) → `target/nx/build`
- This prevents Cargo file-lock contention when Nx runs targets in parallel while preserving full `nx affected` and caching fidelity.

## 5. Scaling Playbooks

### Adding a New Node/NestJS Microservice

1. Create `services/<name>/` with `package.json` (`@timmbr/<name>`), `project.json` (`tags: ["scope:backend", "type:service", "platform:node"]`), and a multi-stage `Dockerfile` using `pnpm --filter @timmbr/<name> --prod deploy ./deploy/<name>`.
2. Add `"services/*"` (or `"services/<name>"`) to `pnpm-workspace.yaml`.
3. Add a conditional deploy job in `.github/workflows/ci.yml` gated on `needs: [plan, ci-ok]`.

### Adding a New Rust Service or Shared Crate

1. Create `services/<name>/` (binary) or `crates/<name>/` (library).
2. Add it to root `Cargo.toml` `members`.
3. Add `project.json` (`tags: ["scope:backend", "type:service"|"type:lib", "platform:rust"]`) using isolated `CARGO_TARGET_DIR` paths and `implicitDependencies` if a binary crate depends on a workspace library crate.
