import { createApiClient } from '@timmbr/utils';
import { env } from '@/env';

const isBrowser = typeof window !== 'undefined';

/**
 * Shared API client for storefront reads & browser BFF mutations.
 *
 * - Browser: requests go through the BFF pass-through (`/api/core/*`), which
 *   adds the session's token from the httpOnly cookie. No token in JS.
 * - Server: public data (CMS, catalog) is fetched from timmbr-core directly
 *   with 60s ISR. On the server, @timmbr/utils also attaches the session
 *   token from the `timmbr_access_token` cookie when one is present.
 */
export const api = createApiClient(
  isBrowser
    ? { baseUrl: '', apiPrefix: '/api/core', defaultRevalidate: 60 }
    : {
        baseUrl: env.NEXT_PUBLIC_API_URL,
        apiPrefix: '/api/v1',
        defaultRevalidate: 60,
      },
);

/** Server-side authenticated Core API client (account & checkout server reads). */
export const coreApi = createApiClient(
  isBrowser
    ? { baseUrl: '', apiPrefix: '/api/core' }
    : {
        baseUrl: env.CORE_API_URL,
        apiPrefix: '/api/v1',
      },
);

/** Server-side Core API client with `x-internal-key` for high-throughput catalog reads. */
export const catalogApi = createApiClient(
  isBrowser
    ? { baseUrl: '', apiPrefix: '/api/core' }
    : {
        baseUrl: env.CORE_API_URL,
        apiPrefix: '/api/v1',
        ...(env.CORE_INTERNAL_KEY && {
          defaultHeaders: { 'x-internal-key': env.CORE_INTERNAL_KEY },
        }),
      },
);

export { ApiError, isApiError } from '@timmbr/utils';
export type {
  RequestOptions,
  ApiClientConfig,
  ApiSuccessResponse,
  ApiErrorResponse,
  PaginatedResult,
  PaginationMeta,
} from '@timmbr/utils';
