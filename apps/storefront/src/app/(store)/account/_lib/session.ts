import { cache } from 'react';
import { redirect } from 'next/navigation';
import { coreApi } from '@/lib/api/client';
import { getAccessToken, redirectIfUnauthorized, signInUrl } from '@/lib/session';
import type { UserProfile } from '@/app/(store)/account/_lib/api/types';

export { getAccessToken, redirectIfUnauthorized, signInUrl };

/**
 * The signed-in user, verified by timmbr-core. Without a valid session (no
 * cookie, or an expired token) redirects to the storefront sign-in modal.
 *
 * Cached per request: the layout and the page share one `/user/me` call.
 */
export const requireUser = cache(async (returnTo: string = '/account'): Promise<UserProfile> => {
  const token = await getAccessToken();
  if (!token) redirect(signInUrl(returnTo));

  try {
    return await coreApi.get<UserProfile>('/user/me', {
      token,
      cache: 'no-store',
    });
  } catch (error) {
    return redirectIfUnauthorized(error, returnTo, [401, 403]);
  }
});
