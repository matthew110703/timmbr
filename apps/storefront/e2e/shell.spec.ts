import { test, expect } from '@playwright/test';

test.describe('Storefront Critical Journeys @smoke', () => {
  test('serves healthy liveness probe on /health', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.status).toBe('healthy');
    expect(data.app).toBe('storefront');
    expect(data.port).toBe(3000);
  });

  test('renders platform shell homepage with design system header', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/timmbr/i);

    const header = page.getByRole('banner');

    // Brand logo
    await expect(header.getByAltText('timmbr - Solid Wood Furniture').first()).toBeVisible();

    // Action buttons
    // Signed out, the profile action is a button that opens the auth modal
    await expect(
      header.getByRole('button', { name: /log in or create an account/i }).first(),
    ).toBeVisible();
    await expect(header.getByRole('link', { name: /shopping cart/i }).first()).toBeVisible();
    await expect(header.getByRole('link', { name: /wishlist/i }).first()).toBeVisible();

    // Search trigger
    await expect(header.getByRole('button', { name: /open search bar/i }).first()).toBeVisible();

    // Page landmarks render cleanly without a live backend API
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
  });
});
