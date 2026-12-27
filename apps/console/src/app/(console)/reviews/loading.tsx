import React from 'react';
import { Skeleton } from '@timmbr/ui';
import { PageHeader } from '@/components';
import { strings } from './strings';

/** Mirrors ReviewListView: header, status tabs, toolbar, table. */
export default function ReviewsLoading() {
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <PageHeader title={strings.header.title} description={strings.header.subtitle} />

      <div className="flex gap-4 border-b border-border pb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} variant="text" className="h-5 w-24" />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Skeleton variant="rectangular" className="h-9 w-80 rounded-md" />
        <Skeleton variant="rectangular" className="h-9 w-36 rounded-md" />
        <Skeleton variant="rectangular" className="h-9 w-48 rounded-md" />
        <Skeleton variant="rectangular" className="h-9 w-44 rounded-md" />
      </div>

      <div className="flex-1 rounded-2xl border border-border bg-card overflow-hidden">
        <div className="h-10 border-b border-border bg-muted/40" />
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-6 border-b border-border px-4 py-3 last:border-b-0"
          >
            <div className="w-[320px] space-y-1.5">
              <Skeleton variant="text" className="h-3.5 w-20" />
              <Skeleton variant="text" className="h-4 w-48" />
              <Skeleton variant="text" className="h-3 w-64" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton variant="rectangular" className="size-10 rounded-md" />
              <Skeleton variant="text" className="h-4 w-32" />
            </div>
            <Skeleton variant="text" className="h-4 w-24" />
            <Skeleton variant="rectangular" className="h-5 w-24 rounded-full" />
            <Skeleton variant="text" className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
