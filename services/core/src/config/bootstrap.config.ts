/**
 * Pure bootstrap helpers for CORS origin policy and listen port resolution.
 * Extracted from `main.ts` so they are directly unit-testable.
 */
export function resolveCorsOrigin(corsOrigins: string[], nodeEnv: string): string[] | false {
  if (corsOrigins.length > 0) {
    return corsOrigins;
  }
  if (nodeEnv === 'prod') {
    throw new Error(
      'CORS origin allowlist is empty in production. Set STOREFRONT_ORIGIN, ADMIN_CONSOLE_ORIGIN, or ALLOWED_ORIGIN.',
    );
  }
  // Never reflect arbitrary origins (`'*'`) when `credentials: true` is enabled.
  return false;
}

export function resolveListenPort(port?: number): number {
  return port ?? 8000;
}
