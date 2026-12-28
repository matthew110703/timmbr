import { test, expect } from '@playwright/test';

test.describe('Storefront Critical Journeys @smoke', () => {
  test('serves healthy liveness probe on /health', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.status).toBe('healthy');
    expect(data.zone).toBe('shell');
    expect(data.port).toBe(3000);
  });

  test('renders platform shell homepage with design system header', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/timmbr/i);

    const header = page.getByRole('banner');

    // Brand logo
    await expect(header.getByAltText('timmbr - Solid Wood Furniture').first()).toBeVisible();

    // Navigation links
    await expect(header.getByRole('link', { name: 'Living Room' }).first()).toBeVisible();
    await expect(header.getByRole('link', { name: 'Dining Room' }).first()).toBeVisible();
    await expect(header.getByRole('link', { name: 'Bedroom' }).first()).toBeVisible();

    // Action buttons
    // Signed out, the profile action is a button that opens the auth modal
    await expect(header.getByRole('button', { name: /user account/i }).first()).toBeVisible();
    await expect(header.getByRole('link', { name: /cart/i }).first()).toBeVisible();

    // Search trigger
    await expect(header.getByRole('button', { name: /search/i }).first()).toBeVisible();
  });
});
