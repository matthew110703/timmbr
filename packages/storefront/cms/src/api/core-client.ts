import { createApiClient, type ApiClient } from '@timmbr/utils';

/** timmbr-core host reachable from the zone server (no trailing slash). */
export function resolveCoreBaseUrl(): string | undefined {
  const raw =
    process.env.CORE_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:8000' : undefined);
  return raw?.replace(/\/+$/, '');
}

function coreDefaultHeaders(): Record<string, string> | undefined {
  const key = process.env.CORE_INTERNAL_KEY;
  if (key && key.length >= 32) {
    return { 'x-internal-key': key };
  }
  return undefined;
}

let client: ApiClient | null = null;
let clientBaseUrl: string | undefined;

/** Server-side timmbr-core client (`/api/v1`, envelope unwrap). */
export function getCoreServerClient(): ApiClient | null {
  const baseUrl = resolveCoreBaseUrl();
  if (!baseUrl) return null;

  if (!client || clientBaseUrl !== baseUrl) {
    clientBaseUrl = baseUrl;
    client = createApiClient({
      baseUrl,
      apiPrefix: '/api/v1',
      defaultHeaders: coreDefaultHeaders(),
    });
  }

  return client;
}

/** Test helper: drop cached client between cases. */
export function __resetCoreServerClientForTests() {
  client = null;
  clientBaseUrl = undefined;
}
