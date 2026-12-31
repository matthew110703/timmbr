# Security & Authorization Rules

1. **Server-side authorization always:** Enforce authentication, RBAC, and user/tenant scoping in `services/core` guards/services on every protected endpoint. Never trust client-supplied user IDs, roles, prices, or order totals.
2. **Secret isolation:** Never place server-only secrets (`CORE_INTERNAL_KEY`, `JWT_*`, `COOKIE_SECRET`, `DATABASE_URL`, `REDIS_URL`, `RAZORPAY_*`, `STORAGE_*`, `RESEND_API_KEY`, `CRON_SECRET`) in `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`, client components, tracked files, checkpoints, or logs.
3. **Validate all trust boundaries:** Use `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) in Core, Zod env validation at process startup, and strict URL/content validation on external downloads (block private/loopback/link-local SSRF targets in Forge media downloads).
4. **Webhook & payment integrity:** Verify webhook signatures against raw request bodies (Razorpay), enforce replay protection/idempotency keys (`webhook_event`), and lock inventory rows inside PostgreSQL transactions.
5. **Safe errors & CORS:** Never leak stack traces, SQL errors, or secrets in API responses. Keep CORS origins explicitly configured—never pair wildcard `origin: '*'` with `credentials: true` in production.
6. **PII hygiene:** Redact tokens, passwords, cookies, and sensitive customer PII from structured logs and test artifacts.
