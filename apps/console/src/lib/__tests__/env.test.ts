import { afterEach, describe, expect, it, vi } from 'vitest';

describe('Console env validation & coreApiUrl (AUD-003)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it('prefers CORE_API_URL on the server and falls back to NEXT_PUBLIC_API_URL when unset', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://public-api.timmbr.com';
    process.env.CORE_API_URL = 'http://127.0.0.1:8000';
    vi.resetModules();
    const mod1 = await import('../env');
    expect(mod1.coreApiUrl()).toBe('http://127.0.0.1:8000');

    process.env.CORE_API_URL = '';
    vi.resetModules();
    const mod2 = await import('../env');
    expect(mod2.coreApiUrl()).toBe('https://public-api.timmbr.com');
  });

  it('throws on malformed NEXT_PUBLIC_API_URL', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'not-a-valid-url';
    vi.resetModules();
    await expect(import('../env')).rejects.toThrow('Invalid environment variables');
  });
});
