import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { buildSignInPath } from '@timmbr/auth/contract';
import { ACCESS_TOKEN_COOKIE, isApiError } from '@timmbr/utils';

/** Relative sign-in URL that opens the storefront auth modal and returns to `returnTo`. */
export function signInUrl(returnTo: string): string {
  return buildSignInPath(returnTo);
}

/** The session's access token (httpOnly cookie kept fresh by the session proxy). */
export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
}

/**
 * Redirect to sign-in when core rejects the session; rethrow anything else.
 * `statuses` defaults to `[401]` and can include `403` for deactivated accounts.
 */
export function redirectIfUnauthorized(
  error: unknown,
  returnTo: string,
  statuses: number[] = [401],
): never {
  if (isApiError(error) && statuses.includes(error.statusCode)) {
    redirect(signInUrl(returnTo));
  }
  throw error;
}
