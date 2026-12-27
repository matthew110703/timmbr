import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { StorefrontFooter } from './StorefrontFooter';
import type { NavFooterNavigationConfig } from '@timmbr/ui';

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img src={typeof src === 'string' ? src : ''} alt={alt} {...props} />
  ),
}));

const mockAssets = {
  logo: '/logo.svg',
};

const mockNavigation: NavFooterNavigationConfig = {
  sections: [
    {
      id: 'shop',
      title: 'Shop',
      items: [{ id: 'chairs', label: 'Chairs', href: '/category/chairs' }],
    },
  ],
};

describe('StorefrontFooter Social Links', () => {
  it('renders default social links when no social prop is provided', () => {
    render(
      <StorefrontFooter assets={mockAssets} navigation={mockNavigation} zoneContext="shell" />,
    );

    expect(screen.getByText('Follow Us')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    expect(hrefs).toContain('https://instagram.com');
    expect(hrefs).toContain('https://facebook.com');
    expect(hrefs).toContain('https://linkedin.com');
    expect(hrefs).toContain('https://x.com');
  });

  it('renders dynamic social links passed via socialLinks', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        socialLinks={[
          { name: 'instagram', href: 'https://instagram.com/custom-timmbr' },
          { name: 'github', href: 'https://github.com/custom-timmbr' },
        ]}
      />,
    );

    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    expect(hrefs).toContain('https://instagram.com/custom-timmbr');
    expect(hrefs).toContain('https://github.com/custom-timmbr');
    expect(hrefs).not.toContain('https://facebook.com');
  });

  it('renders dynamic social links passed via social array', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        social={[{ name: 'linkedin', href: 'https://linkedin.com/company/timmbr' }]}
      />,
    );

    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    expect(hrefs).toContain('https://linkedin.com/company/timmbr');
    expect(hrefs).not.toContain('https://instagram.com');
  });

  it('renders dynamic social configuration object with custom title and links', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        social={{
          title: 'Stay Connected',
          links: [{ name: 'x', href: 'https://x.com/timmbr' }],
        }}
      />,
    );

    expect(screen.getByText('Stay Connected')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));

    expect(hrefs).toContain('https://x.com/timmbr');
  });

  it('supports custom icon override in dynamic social links', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        socialLinks={[
          {
            name: 'custom-platform',
            href: 'https://example.com',
            icon: <span data-testid="custom-icon">CUSTOM</span>,
          },
        ]}
      />,
    );

    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('hides social links when social is false', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        social={false}
      />,
    );

    expect(screen.queryByText('Follow Us')).not.toBeInTheDocument();
  });

  it('hides social links when social.show is false', () => {
    render(
      <StorefrontFooter
        assets={mockAssets}
        navigation={mockNavigation}
        zoneContext="shell"
        social={{
          show: false,
          links: [{ name: 'instagram', href: 'https://instagram.com' }],
        }}
      />,
    );

    expect(screen.queryByText('Follow Us')).not.toBeInTheDocument();
  });
});
