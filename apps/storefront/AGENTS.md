# Storefront Agent Instructions (`@timmbr/storefront`)

Read alongside root `AGENTS.md` when touching `apps/storefront/**` or `packages/storefront/**`.

- **Architecture:** Single modular Next.js 16 App Router app (not multi-zone; never reintroduce `*_ZONE_URL`, `basePath`, or `assetPrefix`). Route groups: `(store)/` (store shell + catalog + account + legal + oauth) and `(checkout)/` (focused checkout shell). See `docs/architecture/frontend-app-router.md`.
- **Component scoping:** Co-locate route components in `_components/`, helpers in `_lib/` or `src/lib/`. Keep `src/components/` strictly for global shell primitives. Compose UI from `@timmbr/ui`, `@timmbr/icons`, and `@timmbr/motion`.
- **BFF & secret boundary:** `CORE_INTERNAL_KEY` (`apps/storefront/src/env.ts`, min 32 chars) is **server-only** for BFF calls to Core—never expose it in client components or `NEXT_PUBLIC_*`. `src/proxy.ts` gates `/account` and `/checkout` and attaches security headers + `x-correlation-id`.
- **Env & Zod:** Uses `@t3-oss/env-nextjs` with **Zod v3** (`^3.24.2`). Local dev: `pnpm dev:storefront` (Staging mode requires gitignored `infra/dev/profiles/staging.local.json`).
- **Verification:** `pnpm exec nx run-many -t lint typecheck test build --projects=@timmbr/storefront` plus Playwright smoke (`pnpm --filter @timmbr/storefront test:smoke`) or browser verification for UI flows.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
