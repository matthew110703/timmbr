import { getCategoryTree } from '../api/categories';
import { footerItemCrossZone, toFooterLinks, toNavTree } from '../mappers/nav';
import { chromeCopy } from '../copy/chrome';
import { StorefrontFooter } from './StorefrontFooter';
import type {
  StorefrontFooterAssets,
  StorefrontSocialLink,
  StorefrontSocialProp,
  StorefrontZoneContext,
} from '../types';

export interface GlobalFooterProps {
  assets: StorefrontFooterAssets;
  zoneContext?: StorefrontZoneContext;
  /** Custom social media configuration, link array, or false to hide. Falls back to chromeCopy defaults. */
  social?: StorefrontSocialProp;
  /** Shorthand array of social links. */
  socialLinks?: StorefrontSocialLink[];
}

export async function GlobalFooter({
  assets,
  zoneContext = 'shell',
  social,
  socialLinks,
}: GlobalFooterProps) {
  const categories = toNavTree(await getCategoryTree());
  const shopLinks = toFooterLinks(categories);
  const footerZone = zoneContext === 'catalog' ? 'catalog' : 'default';

  const sections = [
    ...(shopLinks.length
      ? [{ id: 'shop', title: chromeCopy.footer.shopTitle, items: shopLinks }]
      : []),
    ...chromeCopy.footer.sections,
  ];

  const navigation = {
    sections: sections.map((section) => ({
      id: section.id,
      title: section.title,
      items: section.items.map((item) => ({
        id: item.id,
        label: item.label,
        href: item.href,
        crossZone: footerItemCrossZone(item.href, footerZone),
      })),
    })),
  };

  return (
    <StorefrontFooter
      assets={assets}
      navigation={navigation}
      zoneContext={zoneContext}
      social={social}
      socialLinks={socialLinks}
    />
  );
}
