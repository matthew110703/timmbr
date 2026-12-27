'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Inline,
  Input,
  Select,
  TablePagination,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@timmbr/ui';
import { useDebounce } from '@timmbr/hooks';
import { History, ImageIcon, MessageSquareText, Search, X } from 'lucide-react';
import { PageHeader } from '@/components';
import { strings } from '../strings';
import { createReviewColumns } from '../columns';
import {
  isFiltered as hasFilters,
  PAGE_SIZES,
  reviewListHref,
  type ReviewQuery,
  type ReviewStatusTab,
} from '../lib/reviewQuery';
import type { PaginatedResult } from '@/types/api';
import type { AdminReview, ReviewSortPreset, ReviewStatusCounts } from '../types';

const TABS: ReviewStatusTab[] = ['PENDING', 'PUBLISHED', 'HIDDEN', 'REJECTED', 'ALL'];

export interface ReviewListViewProps {
  query: ReviewQuery;
  reviews: AdminReview[];
  meta: PaginatedResult<AdminReview>['meta'];
  counts: ReviewStatusCounts | null;
}

/** A pressed-state filter toggle styled like the other toolbar controls. */
function FilterToggle({
  pressed,
  onPressedChange,
  icon,
  children,
}: {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={pressed ? 'secondary' : 'outline'}
      aria-pressed={pressed}
      leftIcon={icon}
      className={pressed ? 'ring-1 ring-primary/30' : undefined}
      onClick={() => onPressedChange(!pressed)}
    >
      {children}
    </Button>
  );
}

export const ReviewListView: React.FC<ReviewListViewProps> = ({ query, reviews, meta, counts }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(query.search);
  const debouncedSearch = useDebounce(search, 300);

  const navigate = (patch: Partial<ReviewQuery>, keepPage = false) =>
    startTransition(() => {
      router.replace(
        reviewListHref({
          ...query,
          ...(keepPage ? {} : { page: 1 }),
          ...patch,
        }),
        {
          scroll: false,
        },
      );
    });

  useEffect(() => {
    if (debouncedSearch.trim() !== query.search) navigate({ search: debouncedSearch.trim() });
    // Only the debounced input should trigger a search navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const columns = useMemo(() => createReviewColumns(), []);
  const filtered = hasFilters(query);

  const clearFilters = () => {
    setSearch('');
    navigate({
      search: '',
      rating: undefined,
      hasPendingRevision: false,
      hasMedia: false,
    });
  };

  const ratingOptions = [
    { value: 'any', label: strings.toolbar.ratingAll },
    ...[5, 4, 3, 2, 1].map((n) => ({
      value: String(n),
      label: strings.toolbar.rating(n),
    })),
  ];
  const sortOptions = (Object.keys(strings.toolbar.sort) as ReviewSortPreset[]).map((value) => ({
    value,
    label: strings.toolbar.sort[value],
  }));

  const tabCount = (tab: ReviewStatusTab) =>
    counts ? (tab === 'ALL' ? counts.total : counts[tab]) : undefined;

  const emptyKey = query.tab === 'PENDING' ? 'PENDING' : 'other';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="shrink-0">
        <PageHeader title={strings.header.title} description={strings.header.subtitle} />
      </div>

      <Tabs
        value={query.tab}
        onValueChange={(tab) => navigate({ tab: tab as ReviewStatusTab })}
        variant="underline"
        className="shrink-0"
      >
        <TabsList aria-label={strings.tabs.label}>
          {TABS.map((tab) => {
            const count = tabCount(tab);
            return (
              <TabsTrigger key={tab} value={tab} className="gap-2">
                {strings.tabs[tab]}
                {count !== undefined && (
                  <Badge
                    size="sm"
                    variant={tab === 'PENDING' && count > 0 ? 'warning' : 'subtle'}
                    className="tabular-nums"
                  >
                    {count}
                  </Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <Inline gap={2} align="center" wrap className="shrink-0">
        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:max-w-sm">
          <Input
            aria-label={strings.toolbar.searchLabel}
            placeholder={strings.toolbar.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAdornment={<Search className="size-4 text-muted-foreground" aria-hidden />}
            rightAdornment={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
                  aria-label={strings.toolbar.clearSearch}
                >
                  <X className="size-4" />
                </button>
              ) : undefined
            }
          />
        </div>
        <Select
          aria-label={strings.toolbar.ratingLabel}
          containerClassName="w-36 shrink-0"
          options={ratingOptions}
          value={query.rating ? String(query.rating) : 'any'}
          onValueChange={(v) => navigate({ rating: v === 'any' ? undefined : Number(v) })}
        />
        <FilterToggle
          pressed={query.hasPendingRevision}
          onPressedChange={(hasPendingRevision) => navigate({ hasPendingRevision })}
          icon={<History className="size-4" aria-hidden />}
        >
          {strings.toolbar.pendingRevision}
        </FilterToggle>
        <FilterToggle
          pressed={query.hasMedia}
          onPressedChange={(hasMedia) => navigate({ hasMedia })}
          icon={<ImageIcon className="size-4" aria-hidden />}
        >
          {strings.toolbar.hasMedia}
        </FilterToggle>
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            leftIcon={<X className="size-4" aria-hidden />}
          >
            {strings.toolbar.clearFilters}
          </Button>
        )}
        <Select
          aria-label={strings.toolbar.sortLabel}
          containerClassName="w-40 shrink-0 sm:ml-auto"
          options={sortOptions}
          value={query.sort}
          onValueChange={(v) => navigate({ sort: v as ReviewSortPreset })}
        />
      </Inline>

      {reviews.length === 0 && !isPending ? (
        <Card
          variant="subtle"
          className="flex-1 min-h-[260px] flex items-center justify-center border border-dashed border-border rounded-2xl bg-card"
        >
          <EmptyState
            fullWidth
            icon={<MessageSquareText className="size-8 text-primary" aria-hidden />}
            title={filtered ? strings.table.emptyFiltered : strings.table.emptyTitle[emptyKey]}
            description={filtered ? undefined : strings.table.empty[emptyKey]}
            action={
              filtered ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  leftIcon={<X className="size-4" aria-hidden />}
                >
                  {strings.toolbar.clearFilters}
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
          <DataTable
            data={reviews}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={isPending}
            stickyHeader
            containerClassName="flex-1 min-h-0 h-full overflow-auto border-0 rounded-none [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-muted/40"
            onRowClick={(row) => router.push(`/reviews/${row.original.id}`)}
            emptyMessage={
              <div className="p-8 text-center text-muted-foreground">
                {strings.table.emptyFiltered}
              </div>
            }
          />
          <TablePagination
            className="shrink-0 bg-card border-t border-border"
            page={meta.page}
            totalPages={meta.totalPages}
            totalItems={meta.total}
            pageSize={query.limit}
            pageSizeOptions={[...PAGE_SIZES]}
            onPageChange={(page) => navigate({ page }, true)}
            onPageSizeChange={(limit) => navigate({ limit })}
          />
        </div>
      )}
    </div>
  );
};
