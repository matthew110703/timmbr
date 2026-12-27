import * as React from 'react';
import { getCategoryTree } from '../api/categories';
import { toNavTree } from '../mappers/nav';
import { StorefrontHeader } from './StorefrontHeader';
import type { StorefrontChromeAssets, StorefrontZoneContext } from '../types';

export interface GlobalHeaderProps {
  variant?: 'store' | 'checkout';
  assets: StorefrontChromeAssets;
  zoneContext?: StorefrontZoneContext;
  /** Shell-only: sale banner or other chrome below the sticky bar. */
  belowNav?: React.ReactNode;
  navHeaderClassName?: string;
  useStickyShell?: boolean;
}

export async function GlobalHeader({
  variant = 'store',
  assets,
  zoneContext = 'shell',
  belowNav,
  navHeaderClassName,
  useStickyShell = false,
}: GlobalHeaderProps) {
  const categories = variant === 'checkout' ? [] : toNavTree(await getCategoryTree());

  return (
    <StorefrontHeader
      variant={variant}
      assets={assets}
      categories={categories}
      zoneContext={variant === 'checkout' ? 'checkout' : zoneContext}
      belowNav={belowNav}
      navHeaderClassName={navHeaderClassName}
      useStickyShell={useStickyShell}
    />
  );
}
