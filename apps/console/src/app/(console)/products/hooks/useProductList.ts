'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDebounce } from '@timmbr/hooks';
import { toast, type RowSelectionState } from '@timmbr/ui';
import { strings } from '../strings';
import type { Product, ProductStatus } from '../types';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function useProductList(initialData: Product[], initialMeta: PaginationMeta) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>(initialData);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);
  const [isLoading, setIsLoading] = useState(false);

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status')?.toUpperCase() || 'ALL',
  );
  const [categoryFilter, setCategoryFilter] = useState<string>(
    searchParams.get('categoryId') || 'ALL',
  );
  const [brandFilter, setBrandFilter] = useState<string>(searchParams.get('brandId') || 'ALL');
  const [pageSize, setPageSize] = useState<number>(initialMeta.limit || 10);
  const [currentPage, setCurrentPage] = useState<number>(initialMeta.page || 1);

  const debouncedSearch = useDebounce(searchQuery, 300);
  const debouncedStatus = useDebounce(statusFilter, 150);

  const fetchProducts = useCallback(
    async (params: {
      search?: string;
      status?: string;
      categoryId?: string;
      brandId?: string;
      page: number;
      limit: number;
    }) => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams();
        query.set('page', String(params.page));
        query.set('limit', String(params.limit));
        if (params.search?.trim()) query.set('search', params.search.trim());
        if (params.status && params.status !== 'ALL') query.set('status', params.status);
        if (params.categoryId && params.categoryId !== 'ALL')
          query.set('categoryId', params.categoryId);
        if (params.brandId && params.brandId !== 'ALL') query.set('brandId', params.brandId);

        const res = await fetch(`/api/products?${query.toString()}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.message || errData?.error || 'Failed to load products');
        }
        const json = (await res.json()) as {
          data: Product[];
          meta: PaginationMeta;
        };
        if (json.data) {
          setProducts(json.data);
          setMeta(json.meta);
        }

        const newUrl = query.toString() ? `/products?${query.toString()}` : '/products';
        window.history.replaceState(null, '', newUrl);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : strings.toasts.error);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProducts({
      search: debouncedSearch,
      status: debouncedStatus,
      categoryId: categoryFilter,
      brandId: brandFilter,
      page: currentPage,
      limit: pageSize,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, debouncedStatus, categoryFilter, brandFilter, currentPage, pageSize]);

  const handleRefresh = useCallback(() => {
    fetchProducts({
      search: searchQuery,
      status: statusFilter,
      categoryId: categoryFilter,
      brandId: brandFilter,
      page: currentPage,
      limit: pageSize,
    });
    router.refresh();
  }, [
    fetchProducts,
    searchQuery,
    statusFilter,
    categoryFilter,
    brandFilter,
    currentPage,
    pageSize,
    router,
  ]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setBrandFilter('ALL');
    setCurrentPage(1);
  };

  const handlePageChange = (nextPage: number) => setCurrentPage(nextPage);

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handleStatusChange = (newStatus: string) => {
    setStatusFilter(newStatus as ProductStatus | 'ALL');
    setCurrentPage(1);
  };

  const handleCategoryChange = (newCatId: string) => {
    setCategoryFilter(newCatId);
    setCurrentPage(1);
  };

  const handleBrandChange = (newBrandId: string) => {
    setBrandFilter(newBrandId);
    setCurrentPage(1);
  };

  const isFiltered = Boolean(
    searchQuery.trim() ||
    statusFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    brandFilter !== 'ALL',
  );

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length;

  const selectedIds = Object.entries(rowSelection)
    .filter(([, selected]) => selected)
    .map(([id]) => id);

  return {
    products,
    meta,
    isLoading,
    rowSelection,
    setRowSelection,
    searchQuery,
    setSearchQuery,
    statusFilter,
    categoryFilter,
    brandFilter,
    pageSize,
    currentPage,
    isFiltered,
    selectedCount,
    selectedIds,
    handleRefresh,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
    handleStatusChange,
    handleCategoryChange,
    handleBrandChange,
  };
}
