# Frontend Next.js App Router Conventions

Both `apps/storefront` (`@timmbr/storefront`, single modular Next.js 16 app) and `apps/console` (`@timmbr/console`) follow a unified App Router structure aligned with `.agents/rules/component-organization.md`.

## 1. Core Principles

1. **Route Groups `(group)/`**: Used strictly to isolate shared layout chrome without modifying URLs.
   - `apps/storefront/src/app/(store)/` — Store header (`GlobalHeader variant="store"` + `ShellSaleBanner`) and footer (`GlobalFooter`), wrapping Home (`/`), `legal/`, `oauth/`, `(catalog)/{products,category}`, and `account/*`.
   - `apps/storefront/src/app/(checkout)/` — Focused checkout header (`GlobalHeader variant="checkout"`), no footer, wrapping `/checkout` and `/checkout/success`.
   - `apps/console/src/app/(auth)/` — Unauthenticated auth pages (`login`, `forgot-password`, `reset-password`, `accept-invite`).
   - `apps/console/src/app/(console)/` — Authenticated admin shell (`overview`, `products`, `categories`, `attributes`, `brands`, `orders`, `invoices`, `transactions`, `reviews`, `pages`, `users`).
2. **Private Colocated Folders (`_components/`, `_hooks/`, `_lib/`)**: Route- and feature-specific UI components, hooks, and helpers live beside their owning route segment with an explicit `_` prefix so Next.js ignores them for routing.
3. **Global `src/components/`**: Strictly cross-route shell/shared primitives only (`Header`, `Footer`, `ProductCard` in Storefront; `ConsoleSidebar`, `ProfileDialog`, `PageHeader`, `AuthContext`, `AccessDeniedView` in Console). Never place single-module feature components here.
4. **Route Handlers (`src/app/api/**/route.ts`)**: Reserved exclusively for Next.js HTTP Route Handlers. Client/server API helper functions belong in `src/lib/` or route-local `_lib/` (never in a non-handler `api/` directory inside a route group).
5. **App Router Primitives**: Every major layout boundary provides `layout.tsx`, `loading.tsx`, `error.tsx`, and root `global-error.tsx` / `not-found.tsx`.
6. **Server-First (RSC) & Design System First**: Default to Server Components for `GET` data fetching and compose UI from `@timmbr/ui`, `@timmbr/icons`, and `@timmbr/motion` rather than raw HTML elements.

## 2. Storefront Single-App Modular Architecture

`apps/storefront` replaced the legacy 4-zone Multi Zones setup (`shell`, `catalog`, `checkout`, `account`) to eliminate 4× duplicated layouts, fonts, providers, API helpers, env configs, `proxy.ts` files, and `assetPrefix`/`basePath` hacks. It is explicitly a **modular frontend application** (not a microfrontend architecture):

- Single `src/proxy.ts` gates `/account` and `/checkout` and attaches security headers + `x-correlation-id`.
- Single `src/env.ts` validates server/client env vars with no `*_ZONE_URL` build-time rewrites.
- Single `next.config.ts` with no `rewrites()`, `basePath`, or `assetPrefix`.
- Domain separation is maintained via `(store)/`, `(catalog)/`, `account/`, `(checkout)/`, and `packages/storefront/{auth,cms,payments}`.
