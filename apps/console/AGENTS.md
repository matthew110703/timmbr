# Admin Console Agent Instructions (`@timmbr/console`)

Read alongside root `AGENTS.md` when touching `apps/console/**`.

- **Architecture & Boundaries:** Next.js 16 App Router admin shell (`:5000`) with `(auth)/` and `(console)/` route groups (`docs/architecture/frontend-app-router.md`). `scope:console` cannot import `scope:storefront` (`@timmbr/auth`, `@timmbr/cms`, `@timmbr/payments`) or `scope:backend`.
- **Design System & Server-First:** Default to Server Components; use `"use client"` only for interactive islands. Compose UI from `@timmbr/ui`, `@timmbr/icons`, `@timmbr/motion`, and `@timmbr/theme` (linked natively via `workspace:*`) over raw HTML elements; co-locate static UI copy in `strings.ts` and route components in `_components/` (see `.agents/rules/component-organization.md`).
- **Forms & API Client:** Standardize client forms on `react-hook-form` + **Zod v4** (`validationSchema.ts` co-located with the form), mirroring Core DTO rules. Use the `ApiClient` singleton (`src/lib/api/client.ts`) with queued `401` token refresh (`POST /auth/refresh`); do not scatter raw `fetch()` calls across UI components.
- **Auth, RBAC & Cookie Boundaries:** Only `ADMIN` and `MASTER` roles are permitted (`USER` role must be rejected and redirected to `/login?error=unauthorized`). `src/proxy.ts` is the primary auth gatekeeper, backed by server-side checks in `ConsoleLayout`. Use `await cookies()` from `next/headers` strictly on the server and `js-cookie` strictly on the client—never cross them.
- **Env & Session Isolation:** Validated in `apps/console/src/lib/env.ts`. Uses `NEXT_PUBLIC_API_URL` for browser requests and optional server-only `CORE_API_URL` for SSR/Node on Windows when using `console.timmbr.localhost:5000` cookie isolation.
- **Dev & Verification:** Start via `pnpm dev:console --mode=local|staging`. Run `pnpm exec nx run-many -t lint typecheck build --projects=@timmbr/console` (and `test` once Vitest baseline lands in Phase 6), plus real browser verification for admin UI changes.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
