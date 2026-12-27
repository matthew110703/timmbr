'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { NavFooter } from '@timmbr/ui';
import type { NavFooterNavigationConfig, NavFooterSocialLink } from '@timmbr/ui';
import {
  AppleIcon,
  FacebookIcon,
  GitHubIcon,
  GoogleIcon,
  InstagramIcon,
  LinkedInIcon,
  TwitterXIcon,
} from '@timmbr/icons';
import { chromeCopy } from '../copy/chrome';
import type {
  StorefrontFooterAssets,
  StorefrontSocialLink,
  StorefrontSocialProp,
  StorefrontZoneContext,
} from '../types';

const SOCIAL_ICON_PROPS = {
  width: 24,
  height: 24,
  className: 'shrink-0',
} as const;

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  instagram: <InstagramIcon {...SOCIAL_ICON_PROPS} />,
  facebook: <FacebookIcon {...SOCIAL_ICON_PROPS} />,
  linkedin: <LinkedInIcon {...SOCIAL_ICON_PROPS} />,
  twitter: <TwitterXIcon {...SOCIAL_ICON_PROPS} />,
  x: <TwitterXIcon {...SOCIAL_ICON_PROPS} />,
  github: <GitHubIcon {...SOCIAL_ICON_PROPS} />,
  google: <GoogleIcon {...SOCIAL_ICON_PROPS} />,
  apple: <AppleIcon {...SOCIAL_ICON_PROPS} />,
};

function resolveSocialLinks(
  links: readonly NavFooterSocialLink[] | NavFooterSocialLink[],
): NavFooterSocialLink[] {
  return links.map((link) => ({
    ...link,
    icon: link.icon ?? SOCIAL_ICONS[link.name.toLowerCase()],
  }));
}

export interface StorefrontFooterProps {
  assets: StorefrontFooterAssets;
  navigation: NavFooterNavigationConfig;
  zoneContext: StorefrontZoneContext;
  /** Custom social media configuration, link array, or false to hide. Falls back to chromeCopy defaults. */
  social?: StorefrontSocialProp;
  /** Shorthand array of social links. */
  socialLinks?: StorefrontSocialLink[];
}

export function StorefrontFooter({
  assets,
  navigation,
  zoneContext,
  social,
  socialLinks,
}: StorefrontFooterProps) {
  const useCatalogLinks = zoneContext === 'catalog';

  const resolvedSocial = React.useMemo(() => {
    if (social === false) {
      return { show: false, links: [] };
    }

    if (Array.isArray(social)) {
      return {
        title: chromeCopy.footer.socialTitle,
        links: resolveSocialLinks(social),
      };
    }

    if (social && typeof social === 'object') {
      return {
        title: social.title ?? chromeCopy.footer.socialTitle,
        show: social.show,
        links: resolveSocialLinks(social.links ?? []),
      };
    }

    if (socialLinks) {
      return {
        title: chromeCopy.footer.socialTitle,
        links: resolveSocialLinks(socialLinks),
      };
    }

    return {
      title: chromeCopy.footer.socialTitle,
      links: resolveSocialLinks(chromeCopy.footer.socialLinks),
    };
  }, [social, socialLinks]);

  return (
    <NavFooter
      containerMaxWidth="2xl"
      linkComponent={useCatalogLinks ? Link : undefined}
      branding={{
        logo: (
          <Image
            src={assets.logo}
            alt={chromeCopy.branding.logoAlt}
            width={140}
            height={34}
            className="h-8 w-auto object-contain"
          />
        ),
        description: chromeCopy.footer.tagline,
        href: '/',
        alt: chromeCopy.branding.logoAlt,
        ...(useCatalogLinks ? { zone: 'shell' as const } : {}),
      }}
      navigation={navigation}
      social={resolvedSocial}
      office={{
        title: chromeCopy.footer.office.title,
        address: chromeCopy.footer.office.address,
      }}
      legal={{
        copyright: chromeCopy.footer.copyright,
        links: chromeCopy.footer.legalLinks.map((link) => ({
          id: link.id,
          label: link.label,
          href: link.href,
          crossZone: useCatalogLinks,
        })),
      }}
    />
  );
}
