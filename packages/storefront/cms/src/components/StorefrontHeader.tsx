'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Icon, Inline, NavHeader, Text, toNavMenuItems } from '@timmbr/ui';
import { useCartCount, useProfileAction } from '@timmbr/auth';
import { Lock, Package, User } from '@timmbr/icons';
import { chromeCopy } from '../copy/chrome';
import { useStorefrontSearch } from '../hooks/useStorefrontSearch';
import { toCategoryMenus } from '../mappers/nav';
import type { CategoryNavNode, StorefrontChromeAssets, StorefrontZoneContext } from '../types';

const MENU_ICONS: Record<string, React.ReactNode> = {
  orders: (
    <Icon size="sm">
      <Package />
    </Icon>
  ),
  account: (
    <Icon size="sm">
      <User />
    </Icon>
  ),
};

const PROFILE_MENU = chromeCopy.header.actions.account.menu.map((item) => ({
  ...item,
  icon: MENU_ICONS[item.id],
}));

export interface StorefrontHeaderProps {
  variant: 'store' | 'checkout';
  assets: StorefrontChromeAssets;
  categories: CategoryNavNode[];
  zoneContext: StorefrontZoneContext;
  /** Shell: outer sticky wrapper and optional banner below the bar. */
  useStickyShell?: boolean;
  navHeaderClassName?: string;
  belowNav?: React.ReactNode;
}

export function StorefrontHeader({
  variant,
  assets,
  categories,
  zoneContext,
  useStickyShell = false,
  navHeaderClassName,
  belowNav,
}: StorefrontHeaderProps) {
  const { profileAction, onAuthTrigger } = useProfileAction({
    accountHref: chromeCopy.header.actions.account.href,
    menuItems: PROFILE_MENU,
  });
  const search = useStorefrontSearch();
  const cartCount = useCartCount() ?? 0;

  const navItems =
    variant === 'store'
      ? toNavMenuItems(toCategoryMenus(categories, chromeCopy.header.categoryNav), {
          ...(zoneContext === 'catalog' ? { linkComponent: Link } : { crossZone: true }),
        })
      : [];

  const branding = {
    logo: (
      <Image
        src={assets.logo}
        alt={chromeCopy.branding.logoAlt}
        width={130}
        height={32}
        priority
        className="h-8 w-auto object-contain"
      />
    ),
    miniLogo: (
      <Image
        src={assets.miniLogo}
        alt={chromeCopy.branding.miniLogoAlt}
        width={32}
        height={32}
        priority
        className={variant === 'checkout' ? 'h-8 w-8 object-contain' : 'h-8 w-auto object-contain'}
      />
    ),
    href: '/',
    alt: chromeCopy.branding.logoAlt,
    ...(zoneContext === 'catalog' ? { zone: 'shell' as const } : {}),
  };

  const header =
    variant === 'checkout' ? (
      <NavHeader
        sticky={!useStickyShell}
        authMode="modal"
        onAuthTrigger={onAuthTrigger}
        showOfferBanner={false}
        containerMaxWidth="2xl"
        branding={branding}
        search={false}
        navigation={{ show: false }}
        mobile={{ tabSlider: false }}
        actions={{
          items: [
            {
              id: 'secure',
              label: chromeCopy.header.secure,
              icon: <Lock />,
              priority: 'high',
              render: () => (
                <Inline gap={2} align="center" className="shrink-0 px-2">
                  <Icon size="sm">
                    <Lock />
                  </Icon>
                  <Text variant="body-3" weight="medium" foreground="muted">
                    {chromeCopy.header.secure}
                  </Text>
                </Inline>
              ),
            },
          ],
          profile: profileAction,
          wishlist: false,
          cart: false,
        }}
        className={navHeaderClassName}
      />
    ) : (
      <NavHeader
        sticky={!useStickyShell}
        authMode="modal"
        onAuthTrigger={onAuthTrigger}
        showOfferBanner={false}
        containerMaxWidth="2xl"
        linkComponent={zoneContext === 'catalog' ? Link : undefined}
        branding={branding}
        navigation={{ items: navItems }}
        search={search}
        actions={{
          profile: profileAction,
          wishlist: {
            label: chromeCopy.header.actions.wishlist.label,
            href: chromeCopy.header.actions.wishlist.href,
            ariaLabel: chromeCopy.header.actions.wishlist.ariaLabel,
            crossZone: true,
          },
          cart: {
            label: chromeCopy.header.actions.cart.label,
            href: chromeCopy.header.actions.cart.href,
            ariaLabel: chromeCopy.header.actions.cart.ariaLabel,
            count: cartCount,
            ...(zoneContext === 'shell' ? {} : { crossZone: true }),
          },
        }}
        className={navHeaderClassName}
      />
    );

  if (!useStickyShell) {
    return header;
  }

  return (
    <>
      <div key="storefront-chrome-bar" className="sticky top-0 z-40">
        {header}
      </div>
      {belowNav != null ? (
        <div key="storefront-chrome-below-nav" className="contents">
          {belowNav}
        </div>
      ) : null}
    </>
  );
}
