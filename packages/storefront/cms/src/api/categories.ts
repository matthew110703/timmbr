import { safeApiCall } from '@timmbr/utils';
import { FALLBACK_CATEGORY_TREE } from '../fallbacks/categories';
import type { CategoryTreeItem } from '../types';
import { getCoreServerClient } from './core-client';

const DEFAULT_DEPTH = 3;

/**
 * Active category tree from timmbr-core (public, cached). Returns an empty array when
 * core is unreachable or misconfigured.
 */
export async function getCategoryTree(depth: number = DEFAULT_DEPTH): Promise<CategoryTreeItem[]> {
  const core = getCoreServerClient();
  if (!core) {
    console.warn(
      '[CMS] CORE_API_URL (or NEXT_PUBLIC_API_URL) is not set; using empty category tree.',
    );
    return FALLBACK_CATEGORY_TREE;
  }

  return safeApiCall(
    () =>
      core.get<CategoryTreeItem[]>('/categories/tree', {
        params: { depth },
        skipAuth: true,
        next: {
          revalidate: process.env.NODE_ENV === 'development' ? 0 : 600,
          tags: ['categories', 'storefront-category-tree'],
        },
      }),
    FALLBACK_CATEGORY_TREE,
    '[CMS:getCategoryTree]',
  );
}
