import * as React from 'react';
import { getCategoryTree } from '../api/categories';
import { toNavTree } from '../mappers/nav';
import { StorefrontHeader } from './StorefrontHeader';
import type { StorefrontChromeAssets } from '../types';

export interface GlobalHeaderProps {
  variant?: 'store' | 'checkout';
  assets: StorefrontChromeAssets;
  /** Sale banner or other chrome below the sticky bar. */
  belowNav?: React.ReactNode;
  navHeaderClassName?: string;
  useStickyShell?: boolean;
}

export async function GlobalHeader({
  variant = 'store',
  assets,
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
      belowNav={belowNav}
      navHeaderClassName={navHeaderClassName}
      useStickyShell={useStickyShell}
    />
  );
}
