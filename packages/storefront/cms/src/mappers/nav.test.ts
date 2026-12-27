import { describe, expect, it } from 'vitest';
import { footerItemCrossZone, isCatalogHref, toFooterLinks, toNavTree } from './nav';

const tree = [
  {
    id: '1',
    name: 'Sofas',
    slug: 'sofas',
    children: [{ id: '2', name: 'Sectionals', slug: 'sectionals' }],
  },
  {
    id: '3',
    name: 'Tables',
    slug: 'tables',
  },
];

describe('nav mappers', () => {
  it('toNavTree trims to nav roots with children', () => {
    const nav = toNavTree(tree);
    expect(nav).toHaveLength(2);
    expect(nav[0].children).toHaveLength(1);
  });

  it('toFooterLinks maps roots to category hrefs', () => {
    const links = toFooterLinks(toNavTree(tree));
    expect(links[0].href).toBe('/category/sofas');
  });

  it('isCatalogHref detects catalog paths', () => {
    expect(isCatalogHref('/products/foo')).toBe(true);
    expect(isCatalogHref('/help/contact')).toBe(false);
  });

  it('footerItemCrossZone inverts for catalog zone', () => {
    expect(footerItemCrossZone('/products', 'default')).toBe(true);
    expect(footerItemCrossZone('/products', 'catalog')).toBe(false);
    expect(footerItemCrossZone('/help/contact', 'catalog')).toBe(true);
  });
});
