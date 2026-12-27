import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url().default('http://localhost:8000'),
  /**
   * Server-only override for reaching core from Next (SSR, route handlers,
   * proxy). Needed locally when the browser uses a `*.localhost` subdomain,
   * which browsers resolve but Node on Windows does not.
   */
  CORE_API_URL: z.string().url().optional(),
});

const parsedEnv = envSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  CORE_API_URL: process.env.CORE_API_URL || undefined,
});

if (!parsedEnv.success) {
  console.error('Invalid environment variables:', parsedEnv.error.format());
  throw new Error('Invalid environment variables');
}

export const env = parsedEnv.data;

/** Core's origin for this runtime: the browser's public URL, or the server override. */
export function coreApiUrl(): string {
  if (typeof window === 'undefined' && env.CORE_API_URL) return env.CORE_API_URL;
  return env.NEXT_PUBLIC_API_URL;
}
