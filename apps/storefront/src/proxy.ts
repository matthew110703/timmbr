import type { NextRequest, NextResponse } from 'next/server';
import { createSessionProxy } from '@/lib/auth/server/session/proxy';

/** Storefront paths that require a signed-in user. */
const PROTECTED_PREFIXES = ['/account', '/checkout'];

function isProtected(path: string) {
  return PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function securityHeaders(response: NextResponse, request: NextRequest) {
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-DNS-Prefetch-Control', 'on');

  const correlationId = request.headers.get('x-correlation-id') || crypto.randomUUID();
  response.headers.set('x-correlation-id', correlationId);
}

export const proxy = createSessionProxy({
  protect: isProtected,
  decorate: securityHeaders,
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};
