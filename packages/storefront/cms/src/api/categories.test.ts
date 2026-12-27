import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategoryTree } from './categories';
import { __resetCoreServerClientForTests } from './core-client';

const mockTree = [
  {
    id: '1',
    name: 'Sofas',
    slug: 'sofas',
    children: [],
  },
];

function json(body: unknown, init: ResponseInit = {}) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      ...init,
    }),
  );
}

describe('getCategoryTree', () => {
  beforeEach(() => {
    __resetCoreServerClientForTests();
    vi.stubEnv('CORE_API_URL', 'http://localhost:8000');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv('CORE_INTERNAL_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    __resetCoreServerClientForTests();
  });

  it('fetches /api/v1/categories/tree with depth and unwraps envelope', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      expect(url).toContain('/api/v1/categories/tree');
      expect(url).toContain('depth=3');
      return json({ success: true, statusCode: 200, data: mockTree });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await getCategoryTree();
    expect(result).toEqual(mockTree);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('uses NEXT_PUBLIC_API_URL when CORE_API_URL is unset', async () => {
    vi.stubEnv('CORE_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://core.example:8000');

    const fetchMock = vi.fn().mockResolvedValue(json({ success: true, data: mockTree }));
    vi.stubGlobal('fetch', fetchMock);

    await getCategoryTree();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      'http://core.example:8000/api/v1/categories/tree',
    );
  });

  it('falls back to localhost core in development when env is unset', async () => {
    vi.stubEnv('CORE_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv('NODE_ENV', 'development');

    const fetchMock = vi.fn().mockResolvedValue(json({ success: true, data: mockTree }));
    vi.stubGlobal('fetch', fetchMock);

    await getCategoryTree();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      'http://localhost:8000/api/v1/categories/tree',
    );
  });

  it('returns fallback when base URL is missing', async () => {
    vi.stubEnv('CORE_API_URL', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv('NODE_ENV', 'production');

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await getCategoryTree();
    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns fallback on HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ message: 'nope' }, { status: 500 })));

    const result = await getCategoryTree();
    expect(result).toEqual([]);
  });

  it('returns fallback when request throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));

    const result = await getCategoryTree();
    expect(result).toEqual([]);
  });
});
