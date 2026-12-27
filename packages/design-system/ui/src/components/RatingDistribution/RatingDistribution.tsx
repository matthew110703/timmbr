'use client';

import * as React from 'react';
import { cn } from '@timmbr/utils';
import { Star } from '@timmbr/icons';
import type { RatingDistributionProps, RatingDistributionRow } from './RatingDistribution.types';

const defaultRowLabel = (row: RatingDistributionRow, percent: number) =>
  `${row.stars} star${row.stars === 1 ? '' : 's'}, ${row.count} review${row.count === 1 ? '' : 's'} (${percent}%)`;

/**
 * Star histogram. With `onValueChange`, each bar doubles as a single-select
 * filter: shoppers expect to click a bar to read only those reviews.
 */
export const RatingDistribution = React.forwardRef<HTMLDivElement, RatingDistributionProps>(
  (
    {
      rows,
      value,
      onValueChange,
      locale = 'en-IN',
      getRowLabel = defaultRowLabel,
      className,
      ...props
    },
    ref,
  ) => {
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    const sorted = [...rows].sort((a, b) => b.stars - a.stars);
    const number = new Intl.NumberFormat(locale);
    const interactive = onValueChange !== undefined;

    return (
      <div
        ref={ref}
        role={interactive ? 'group' : 'list'}
        data-slot="rating-distribution"
        className={cn('flex flex-col gap-1 font-sans', className)}
        {...props}
      >
        {sorted.map((row) => {
          const percent = total > 0 ? Math.round((row.count / total) * 100) : 0;
          const selected = value === row.stars;
          const content = (
            <>
              <span className="inline-flex w-8 shrink-0 items-center gap-0.5 text-body-3 font-medium text-foreground">
                {row.stars}
                <Star className="size-3 fill-warning text-warning" />
              </span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-grey-800">
                <span
                  className={cn(
                    'absolute inset-y-0 left-0 rounded-full transition-[width] duration-500',
                    selected || value == null ? 'bg-warning' : 'bg-warning/40',
                  )}
                  style={{ width: `${percent}%` }}
                />
              </span>
              <span className="w-12 shrink-0 text-right text-body-3 tabular-nums text-muted-foreground">
                {number.format(row.count)}
              </span>
            </>
          );
          const rowClass = 'flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left';

          if (!interactive) {
            return (
              <div
                key={row.stars}
                role="listitem"
                aria-label={getRowLabel(row, percent)}
                className={rowClass}
              >
                <span aria-hidden="true" className="contents">
                  {content}
                </span>
              </div>
            );
          }

          return (
            <button
              key={row.stars}
              type="button"
              aria-pressed={selected}
              aria-label={getRowLabel(row, percent)}
              disabled={row.count === 0 && !selected}
              onClick={() => onValueChange(selected ? null : row.stars)}
              className={cn(
                rowClass,
                'transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent dark:hover:bg-grey-900',
                selected && 'bg-warning/10 hover:bg-warning/15',
              )}
            >
              <span aria-hidden="true" className="contents">
                {content}
              </span>
            </button>
          );
        })}
      </div>
    );
  },
);
RatingDistribution.displayName = 'RatingDistribution';
