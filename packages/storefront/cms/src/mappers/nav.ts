import { mapTree } from '@timmbr/utils';
import type { NavMenuData, NavMenuGroup, NavMenuTile } from '@timmbr/ui';
import type { CategoryNavNode, CategoryTreeItem } from '../types';

/** Roots shown in the header and footer (no ranking yet: the first by name). */
export const NAV_ROOT_LIMIT = 5;
/** Subcategory links under one heading before a "View all" link takes over. */
export const NAV_LINKS_PER_GROUP = 8;

export interface CategoryNavCopy {
  viewAll: (name: string) => string;
  viewMore: string;
}

export const categoryHref = (slug: string) => `/category/${slug}`;

const navRoots = <T>(tree: T[]) => tree.slice(0, NAV_ROOT_LIMIT);

const link = (node: CategoryNavNode, label = node.name) => ({
  id: node.id,
  label,
  href: categoryHref(node.slug),
});

export function toNavTree(tree: CategoryTreeItem[]): CategoryNavNode[] {
  return mapTree(navRoots(tree), (node, children: CategoryNavNode[]) => ({
    id: node.id,
    name: node.name,
    slug: node.slug,
    logoUrl: node.logoUrl ?? null,
    children,
  }));
}

export function toMenuGroups(root: CategoryNavNode, copy: CategoryNavCopy): NavMenuGroup[] {
  const children = root.children ?? [];
  const leaves = children.filter((child) => !child.children?.length);
  const branches = children.filter((child) => child.children?.length);

  const rootGroup: NavMenuGroup = {
    id: root.id,
    title: root.name,
    links: [link(root, copy.viewAll(root.name)), ...leaves.map((node) => link(node))],
  };

  const childGroups = branches.map((child): NavMenuGroup => {
    const grandchildren = child.children ?? [];
    return {
      id: child.id,
      title: child.name,
      links: [
        link(child, copy.viewAll(child.name)),
        ...grandchildren.slice(0, NAV_LINKS_PER_GROUP).map((node) => link(node)),
      ],
      more:
        grandchildren.length > NAV_LINKS_PER_GROUP
          ? { label: copy.viewMore, href: categoryHref(child.slug) }
          : undefined,
    };
  });

  return [rootGroup, ...childGroups];
}

export function toMenuTiles(root: CategoryNavNode, copy: CategoryNavCopy): NavMenuTile[] {
  const children = root.children ?? [];
  return [
    {
      ...link(root, copy.viewAll(root.name)),
      imageSrc: root.logoUrl ?? children.find((c) => c.logoUrl)?.logoUrl,
    },
    ...children.map((child) => ({ ...link(child), imageSrc: child.logoUrl })),
  ];
}

export function toCategoryMenus(tree: CategoryNavNode[], copy: CategoryNavCopy): NavMenuData[] {
  return navRoots(tree).map((root) => ({
    id: root.id,
    label: root.name,
    groups: toMenuGroups(root, copy),
    tiles: toMenuTiles(root, copy),
  }));
}

export function toFooterLinks(tree: CategoryNavNode[]) {
  return navRoots(tree).map((root) => link(root));
}

const CATALOG_PREFIXES = ['/products', '/category'];

/** True when href targets the catalog zone (cross-zone from shell/account). */
export function isCatalogHref(href: string) {
  const path = href.split(/[?#]/)[0];
  return CATALOG_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/** Footer nav item: crossZone when leaving the rendering zone. */
export function footerItemCrossZone(href: string, zone: 'catalog' | 'default') {
  const catalog = isCatalogHref(href);
  return zone === 'catalog' ? !catalog : catalog;
}
