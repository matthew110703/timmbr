# @timmbr/cms

Storefront chrome integration for Timmbr: category tree fetching, navigation mappers, `GlobalHeader`, `GlobalFooter`, and client components for multi-zone layouts.

## Installation

```bash
pnpm add @timmbr/cms
```

Peer dependencies:

- `@timmbr/ui`
- `@timmbr/auth`
- `@timmbr/hooks`
- `react`, `react-dom`, `next`

## Features

- **Category Navigation Tree**: Cached fetching from timmbr-core (`GET /api/v1/categories/tree` via `getCategoryTree`) with graceful fallback.

### Environment (server)

Category tree reads run on the server inside `GlobalHeader` / `GlobalFooter`:

- **`CORE_API_URL`** or **`NEXT_PUBLIC_API_URL`**: timmbr-core base URL (e.g. `http://localhost:8000`).
- **`CORE_INTERNAL_KEY`** (optional): when set (32+ chars), sent as `x-internal-key` so core can treat the zone as a trusted storefront client.

If neither base URL is set, chrome still renders with an empty category tree. In **development**, `@timmbr/cms` also tries `http://localhost:8000` so catalog/account/checkout zones work without a local `.env` (matching each zone's `env.ts` defaults). For production, set `CORE_API_URL` or `NEXT_PUBLIC_API_URL` on **every zone** that renders `GlobalHeader`.

- **Nav Mappers**: Transforms category hierarchies into `@timmbr/ui` `NavHeader` and `NavFooter` structures (`toNavTree`, `toCategoryMenus`, `toFooterLinks`).
- **Zone-Aware Navigation**: Automatic detection of cross-zone links (`catalog`, `shell`, `account`, `checkout`).
- **Dynamic Footer Social Links**: Pass custom social platforms (`socialLinks` or `social`), auto-resolve branded `@timmbr/icons`, override icons, customize titles, or toggle visibility (`social={false}`). Falls back gracefully to `chromeCopy.footer.socialLinks`.
- **Unified Chrome Components**:
  - `GlobalHeader`: Async server component fetching category tree and rendering `StorefrontHeader`.
  - `GlobalFooter`: Async server component resolving footer sections and rendering `StorefrontFooter`.
  - `StorefrontHeader`: Client header handling storefront and checkout variants, search suggestions, cart badges, and auth trigger.
  - `StorefrontFooter`: Client footer rendering branding, legal links, office details, and social icons.
- **Storefront Search**: `useStorefrontSearch` hook wired to recent searches and product suggestions.

## Usage

### Server Component (Shell / Layout)

```tsx
import { GlobalHeader, GlobalFooter } from '@timmbr/cms';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GlobalHeader
          variant="store"
          assets={{
            logo: '/images/logo.svg',
            miniLogo: '/images/mini-logo.svg',
          }}
          zoneContext="shell"
        />
        <main>{children}</main>
        <GlobalFooter
          assets={{
            logo: '/images/logo.svg',
          }}
          zoneContext="shell"
          socialLinks={[
            { name: 'instagram', href: 'https://instagram.com/timmbr' },
            { name: 'facebook', href: 'https://facebook.com/timmbr' },
            { name: 'linkedin', href: 'https://linkedin.com/company/timmbr' },
            { name: 'x', href: 'https://x.com/timmbr' },
          ]}
        />
      </body>
    </html>
  );
}
```

### Checkout Layout

```tsx
import { GlobalHeader } from '@timmbr/cms';

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GlobalHeader
        variant="checkout"
        assets={{
          logo: '/images/logo.svg',
          miniLogo: '/images/mini-logo.svg',
        }}
        zoneContext="checkout"
      />
      {children}
    </>
  );
}
```
