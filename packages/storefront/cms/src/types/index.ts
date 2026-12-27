import type { NavFooterSocialConfig, NavFooterSocialLink } from '@timmbr/ui';

export type StorefrontSocialLink = NavFooterSocialLink;
export type StorefrontSocialConfig = NavFooterSocialConfig;
export type StorefrontSocialProp = StorefrontSocialConfig | StorefrontSocialLink[] | false;

export interface CategoryTreeItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  parentId?: string | null;
  children?: CategoryTreeItem[];
}

export interface CategoryNavNode {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  children?: CategoryNavNode[];
}

export type StorefrontZoneContext = 'shell' | 'catalog' | 'account' | 'checkout';

export interface StorefrontChromeAssets {
  logo: string;
  miniLogo: string;
}

export interface StorefrontFooterAssets {
  logo: string;
}
