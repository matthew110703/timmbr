# Application Architecture & Component Rules

Applies across `apps/storefront` and `apps/console` (see `docs/architecture/frontend-app-router.md`).

1. **Component Organization & Scoping**:
   - **Module-Specific Components**: Components belonging to a specific feature or domain (e.g., `CategoryCard`, `NewCategoryDialog`, `CheckoutView`, `AccountOverview`) MUST be co-located within that route/module's private folder (e.g., `apps/console/src/app/(console)/categories/components/` or `_components/`, `apps/storefront/src/app/(store)/account/_components/`). Never pollute global `src/components/` with module-scoped components.
   - **Global Shell Components**: Only truly application-wide layout and shell components (e.g., `ConsoleSidebar`, `ProfileDialog`, `PageHeader` in Console; `Header`, `Footer`, `ProductCard` in Storefront) belong in root `src/components/` and should be barrel-exported in `src/components/index.ts`.
   - **Route Handlers vs. Helpers**: `src/app/api/**/route.ts` is strictly for Next.js Route Handlers. Non-handler client/server helpers live in `src/lib/`, route-local `_lib/`, or a route-local `api.ts` module (never an `api/` directory inside a route group).
   - **App Router Primitives**: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, and `strings.ts` live in their owning route folders.

2. **Monorepo Package Boundaries (`@nx/enforce-module-boundaries`)**:
   - Never import `type:app` or `type:service` across projects, never import `scope:backend` in frontends/mobile, never import `platform:web` UI packages (`@timmbr/ui`, `@timmbr/motion`, `@timmbr/hooks`, `@timmbr/auth`) inside `apps/companion` (`platform:native`), and never import `scope:storefront` packages inside `apps/console`.

3. **Server-First GET Calls & Caching**:
   - **Default to Server Components (RSC)**: Prioritize executing `GET` data fetching on the server in `page.tsx` or async server components.
   - **Client Fetching is the Exception**: Only fetch on the client when live interaction (debounced search, interactive filters, modal forms, polling) requires it.
   - **Presentational Components as RSC**: Keep pure card/list components as Server Components without `"use client"`.

4. **Design System First**:
   - Prioritize `@timmbr/ui`, `@timmbr/icons`, and `@timmbr/motion` (or `@timmbr/native-ui` in `apps/companion`) over raw HTML elements:
     - Layout: `Grid`, `Stack`, `Inline`, `Center`, `Container`
     - Typography: `Heading`, `Text`
     - Surfaces: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`
     - Feedback: `Alert`, `Skeleton`, `EmptyState`
     - Controls: `Button`, `Badge`, `Chip`, `Switch`, `Tooltip`
