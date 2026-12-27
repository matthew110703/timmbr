import { ACCESS_TOKEN_COOKIE } from '@timmbr/utils';

/**
 * Access-token cookie for Timmbr Console.
 *
 * On localhost, cookies are not port-scoped, so :3000 and :5000 share a jar.
 * Use a console-specific name in development so storefront (USER) and console
 * (ADMIN/MASTER) sessions do not overwrite each other.
 */
export const ACCESS_TOKEN_COOKIE_NAME =
  process.env.ACCESS_TOKEN_COOKIE?.trim() ||
  (process.env.NODE_ENV === 'development' ? 'timmbr_console_access_token' : ACCESS_TOKEN_COOKIE);
