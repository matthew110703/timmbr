export { getCategoryTree } from './api/categories';
export { GlobalHeader } from './components/GlobalHeader';
export type { GlobalHeaderProps } from './components/GlobalHeader';
export { GlobalFooter } from './components/GlobalFooter';
export type { GlobalFooterProps } from './components/GlobalFooter';
export { StorefrontHeader } from './components/StorefrontHeader';
export type { StorefrontHeaderProps } from './components/StorefrontHeader';
export { StorefrontFooter } from './components/StorefrontFooter';
export type { StorefrontFooterProps } from './components/StorefrontFooter';
export {
  toNavTree,
  toCategoryMenus,
  toFooterLinks,
  isCatalogHref,
  footerItemCrossZone,
  NAV_ROOT_LIMIT,
  NAV_LINKS_PER_GROUP,
  categoryHref,
  toMenuGroups,
  toMenuTiles,
} from './mappers/nav';
export type { CategoryNavCopy } from './mappers/nav';
export type {
  CategoryNavNode,
  CategoryTreeItem,
  StorefrontZoneContext,
  StorefrontChromeAssets,
  StorefrontFooterAssets,
  StorefrontSocialLink,
  StorefrontSocialConfig,
  StorefrontSocialProp,
} from './types';
export { chromeCopy } from './copy/chrome';
export { RECENT_SEARCHES_KEY, useStorefrontSearch } from './hooks/useStorefrontSearch';
