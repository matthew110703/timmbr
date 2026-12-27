/** Shared storefront chrome copy (header, footer, branding). */
export const chromeCopy = {
  branding: {
    logoAlt: 'timmbr - Solid Wood Furniture',
    miniLogoAlt: 'timmbr leaf icon',
  },
  header: {
    search: {
      placeholder: 'Search solid wood furniture, collections, artisanal pieces...',
      ariaLabel: 'Search products',
      recentTitle: 'Recent searches',
      clearRecent: 'Clear',
      removeRecent: (query: string) => `Remove “${query}” from recent searches`,
      resultsTitle: 'Products',
      noResults: 'No products match',
      seeAll: (query: string) => `See all results for “${query}”`,
    },
    categoryNav: {
      viewAll: (name: string) => `All ${name}`,
      viewMore: 'View all',
    },
    actions: {
      account: {
        href: '/account',
        menu: [
          { id: 'orders', label: 'My orders', href: '/account/orders' },
          { id: 'account', label: 'Your account', href: '/account/security' },
        ],
      },
      wishlist: {
        label: 'WISH LIST',
        ariaLabel: 'Wishlist',
        href: '/account/wishlist',
      },
      cart: {
        label: 'CART',
        ariaLabel: 'Shopping Cart',
        href: '/checkout',
      },
    },
    secure: 'Secure checkout',
  },
  footer: {
    tagline:
      'Handcrafted solid wood furniture built with precision, finished slowly, and made to last generations.',
    office: {
      title: 'Registered Office:',
      address:
        'Timmbr Furnitures, SABN Kallappa Layout, Ashwini Extension, Chintamani, Karnataka 563125',
    },
    shopTitle: 'Shop',
    sections: [
      {
        id: 'craft',
        title: 'Craft',
        items: [
          { id: 'materials', label: 'Our materials', href: '/craft/materials' },
          { id: 'workshop', label: 'The workshop', href: '/craft/workshop' },
          {
            id: 'sustainability',
            label: 'Sustainability',
            href: '/craft/sustainability',
          },
          { id: 'care', label: 'Care guide', href: '/craft/care-guide' },
        ],
      },
      {
        id: 'help',
        title: 'Help',
        items: [
          { id: 'contact', label: 'Contact us', href: '/help/contact' },
          {
            id: 'shipping',
            label: 'Shipping & delivery',
            href: '/help/shipping',
          },
          {
            id: 'warranty',
            label: 'Warranty & returns',
            href: '/help/warranty',
          },
          { id: 'trade', label: 'Trade & commercial', href: '/help/trade' },
        ],
      },
    ],
    socialTitle: 'Follow Us',
    socialLinks: [
      { name: 'instagram', href: 'https://instagram.com' },
      { name: 'facebook', href: 'https://facebook.com' },
      { name: 'linkedin', href: 'https://linkedin.com' },
      { name: 'twitter', href: 'https://x.com' },
    ],
    copyright: '© 2026 Timmbr Furniture Co. All rights reserved.',
    legalLinks: [
      { id: 'privacy', label: 'Privacy policy', href: '/legal/privacy' },
      { id: 'terms', label: 'Terms of service', href: '/legal/terms' },
      { id: 'cookies', label: 'Cookie preferences', href: '/legal/cookies' },
    ],
  },
} as const;
