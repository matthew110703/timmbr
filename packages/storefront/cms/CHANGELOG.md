# @timmbr/cms

## 1.0.2

### Patch Changes

- **`StorefrontHeader`**: Added explicit keys (`storefront-chrome-bar`, `storefront-chrome-below-nav`) and wrapped `belowNav` in `<div className="contents">` to prevent React reconciliation and key warnings when rendering custom sub-navigation.

## 1.0.1

### Patch Changes

- **Packaging**: Synchronized build configurations, workspace dependencies, and monorepo publishing automation for `@timmbr/cms`.

## 1.0.0

### Major Changes

- Initial release of `@timmbr/cms`: Storefront chrome integration providing category tree fetching, navigation mappers, unified headers and footers for multi-zone storefront layouts.
  - **Category Navigation**: Cached fetching from timmbr-core (`getCategoryTree`) with graceful fallback.
  - **Nav Mappers**: Hierarchy transformers (`toNavTree`, `toCategoryMenus`, `toFooterLinks`, `toMenuGroups`, `toMenuTiles`).
  - **Zone Detection**: Helpers for cross-zone link evaluation (`isCatalogHref`, `footerItemCrossZone`).
  - **Storefront & Global Headers**: Unified header components (`StorefrontHeader`, `GlobalHeader`) supporting store and checkout modes, sticky shell configurations, search drawer, and auth profile actions.
  - **Storefront & Global Footers**: Dynamic footer components (`StorefrontFooter`, `GlobalFooter`) supporting dynamic social links (`socialLinks`, `social`), branded `@timmbr/icons` platform resolution (`InstagramIcon`, `FacebookIcon`, `LinkedInIcon`, `TwitterXIcon`, `GitHubIcon`, `GoogleIcon`, `AppleIcon`), custom icon overrides, office info, legal links, and visibility toggling.
  - **Search**: `useStorefrontSearch` hook wired to recent searches and product suggestions.
