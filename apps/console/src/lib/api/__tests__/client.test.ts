import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClient, ApiError } from '../client';
import { API_ROUTES } from '../routes';

describe('Console ApiClient (AUD-003)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes trailing slashes and /api/vN suffixes, appends params, and unwraps { success, data }', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { id: 'p-1' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const client = new ApiClient({
      baseUrl: 'https://staging-api.timmbr.com/api/v1/',
      tokenGetter: () => 'tok-123',
    });

    const data = await client.get<{ id: string }>('/products', {
      params: { page: 2, search: 'chair', empty: undefined, nothing: null },
    });

    expect(data).toEqual({ id: 'p-1' });
    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe('https://staging-api.timmbr.com/api/v1/products?page=2&search=chair');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok-123');
  });

  it('omits Authorization header on skipAuth and login routes', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { ok: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const client = new ApiClient({
      baseUrl: 'http://localhost:8000',
      tokenGetter: () => 'should-not-send',
    });

    await client.post(API_ROUTES.AUTH.LOGIN, { email: 'a@b.com' });
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init.headers).get('Authorization')).toBeNull();
  });

  it('coalesces concurrent 401 responses into a single token refresh and retries both requests', async () => {
    let token = 'expired-token';
    const tokenSetter = vi.fn((next: string | null) => {
      token = next ?? '';
    });

    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      const authHeader = new Headers(init?.headers).get('Authorization');
      if (url.endsWith(API_ROUTES.AUTH.REFRESH)) {
        return new Response(
          JSON.stringify({ success: true, data: { accessToken: 'fresh-token' } }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        );
      }
      if (authHeader === 'Bearer expired-token') {
        return new Response(JSON.stringify({ message: 'Token expired' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ success: true, data: { ok: url } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = new ApiClient({
      baseUrl: 'http://localhost:8000',
      tokenGetter: () => token,
      tokenSetter,
    });

    const [a, b] = await Promise.all([
      client.get<{ ok: string }>('/orders'),
      client.get<{ ok: string }>('/products'),
    ]);

    expect(a.ok).toContain('/orders');
    expect(b.ok).toContain('/products');
    expect(tokenSetter).toHaveBeenCalledWith('fresh-token');
    const refreshCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith(API_ROUTES.AUTH.REFRESH),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it('joins array validation errors into ApiError', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: ['field A invalid', 'field B missing'] }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const client = new ApiClient({ baseUrl: 'http://localhost:8000' });
    await expect(client.post('/orders', {})).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: 400,
      message: 'field A invalid, field B missing',
    });
  });

  it('wraps network failures in ApiError(0)', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const client = new ApiClient({ baseUrl: 'http://localhost:8000' });
    await expect(client.get('/orders')).rejects.toBeInstanceOf(ApiError);
  });
});
