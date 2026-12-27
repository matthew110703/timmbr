import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const nav = vi.hoisted(() => ({ pathname: '/account' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

import { AccountChrome } from './AccountChrome';
import { strings } from '@/app/(store)/account/strings';

const renderChrome = () =>
  render(
    <AccountChrome header={<h1>Your account</h1>} nav={<nav aria-label="Account">side nav</nav>}>
      <p>page</p>
    </AccountChrome>,
  );

describe('AccountChrome', () => {
  it('hub (/account): header shown on every screen, no back link', () => {
    nav.pathname = '/account';
    renderChrome();
    expect(screen.getByTestId('account-header').className).not.toContain('hidden');
    expect(screen.queryByRole('link', { name: strings.account.backLabel })).toBeNull();
  });

  it('section page: phones get only a back link to the hub', () => {
    nav.pathname = '/account/addresses';
    renderChrome();
    expect(screen.getByTestId('account-header').className).toContain('hidden lg:block');
    const back = screen.getByRole('link', { name: strings.account.backLabel });
    expect(back).toHaveAttribute('href', '/account');
    expect(back.className).toContain('lg:hidden');
  });

  it('keeps the side nav for desktop only', () => {
    renderChrome();
    expect(screen.getByTestId('account-nav').className).toContain('hidden');
    expect(screen.getByTestId('account-nav').className).toContain('lg:block');
  });
});
