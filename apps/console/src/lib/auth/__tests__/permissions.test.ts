import { describe, expect, it } from 'vitest';
import {
  CONSOLE_PERMISSIONS,
  canAccessRoute,
  cascadeDeselectPermission,
  getMissingDependencies,
  hasAnyPermission,
  hasPermission,
  isMasterUser,
} from '../permissions';

describe('console permissions & route authorization (AUD-003)', () => {
  it('grants MASTER wildcard access and rejects null/undefined users', () => {
    const master = { role: 'MASTER', permissions: [] };
    expect(isMasterUser(master)).toBe(true);
    expect(hasPermission(master, CONSOLE_PERMISSIONS.TRANSACTIONS_REFUND)).toBe(true);
    expect(hasAnyPermission(master, [CONSOLE_PERMISSIONS.USERS_CREATE])).toBe(true);
    expect(canAccessRoute(master, '/unknown-admin-path')).toBe(true);

    expect(isMasterUser(null)).toBe(false);
    expect(hasPermission(null, CONSOLE_PERMISSIONS.ORDERS_READ)).toBe(false);
    expect(
      hasPermission({ role: 'STAFF', permissions: null }, CONSOLE_PERMISSIONS.ORDERS_READ),
    ).toBe(false);
    expect(canAccessRoute(undefined, '/orders')).toBe(false);
  });

  it('computes missing dependencies including multi-dependency permissions', () => {
    expect(getMissingDependencies(CONSOLE_PERMISSIONS.ORDERS_DELIVER, [])).toEqual([
      CONSOLE_PERMISSIONS.ORDERS_READ,
      CONSOLE_PERMISSIONS.ORDERS_UPDATE,
    ]);
    expect(
      getMissingDependencies(CONSOLE_PERMISSIONS.ORDERS_DELIVER, [CONSOLE_PERMISSIONS.ORDERS_READ]),
    ).toEqual([CONSOLE_PERMISSIONS.ORDERS_UPDATE]);
    expect(getMissingDependencies(CONSOLE_PERMISSIONS.ORDERS_READ, [])).toEqual([]);
  });

  it('transitively cascades permission deselection without affecting unrelated permissions', () => {
    const selected = [
      CONSOLE_PERMISSIONS.ORDERS_READ,
      CONSOLE_PERMISSIONS.ORDERS_UPDATE,
      CONSOLE_PERMISSIONS.ORDERS_DELIVER,
      CONSOLE_PERMISSIONS.CATALOG_READ,
    ];

    expect(cascadeDeselectPermission(CONSOLE_PERMISSIONS.ORDERS_READ, selected)).toEqual([
      CONSOLE_PERMISSIONS.CATALOG_READ,
    ]);
  });

  it('enforces route-level role and permission precedence including query/slash normalization', () => {
    const catalogReader = { role: 'STAFF', permissions: [CONSOLE_PERMISSIONS.CATALOG_READ] };
    const catalogWriter = {
      role: 'STAFF',
      permissions: [CONSOLE_PERMISSIONS.CATALOG_READ, CONSOLE_PERMISSIONS.CATALOG_WRITE],
    };
    const admin = { role: 'ADMIN', permissions: [] };

    // ADMIN-only routes block STAFF even with permissions
    expect(canAccessRoute(admin, '/overview/')).toBe(true);
    expect(canAccessRoute(admin, '/invoices?page=2')).toBe(true);
    expect(canAccessRoute(catalogWriter, '/overview')).toBe(false);
    expect(canAccessRoute(catalogWriter, '/pages')).toBe(false);

    // /products/new requires CATALOG_WRITE, taking precedence over /products (CATALOG_READ)
    expect(canAccessRoute(catalogReader, '/products')).toBe(true);
    expect(canAccessRoute(catalogReader, '/products/new')).toBe(false);
    expect(canAccessRoute(catalogWriter, '/products/new?draft=1')).toBe(true);

    // Unknown route fails closed for non-MASTER users
    expect(canAccessRoute(admin, '/nonexistent')).toBe(false);
  });
});
