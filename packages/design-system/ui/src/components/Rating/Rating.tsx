import * as React from 'react';
import { cn } from '@timmbr/utils';
import { Star } from '@timmbr/icons';
import { ratingVariants } from './Rating.styles';
import type { RatingProps } from './Rating.types';

/** One star per point; partial values fill the last star proportionally. */
function StarRow({ value, max }: { value: number; max: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-flex">
            <Star className="fill-grey-200 text-grey-200 dark:fill-grey-700 dark:text-grey-700" />
            {fill > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star className="fill-warning text-warning" />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Read-only average rating: "4.5 ★ (817)", or a row of stars with `display="stars"`. */
export const Rating = React.forwardRef<HTMLDivElement, RatingProps>(
  (
    {
      value,
      max = 5,
      count,
      locale = 'en-IN',
      label,
      size,
      display = 'compact',
      className,
      ...props
    },
    ref,
  ) => {
    const shown = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
    const counted = count !== undefined ? new Intl.NumberFormat(locale).format(count) : undefined;
    const accessibleName =
      label ??
      `Rated ${shown} out of ${max}${counted !== undefined ? ` from ${counted} ratings` : ''}`;

    return (
      <div
        ref={ref}
        role="img"
        aria-label={accessibleName}
        data-slot="rating"
        className={cn(ratingVariants({ size }), className)}
        {...props}
      >
        {display === 'stars' ? (
          <span aria-hidden="true" className="inline-flex">
            <StarRow value={value} max={max} />
          </span>
        ) : (
          <span aria-hidden="true" className="inline-flex items-center gap-0.5">
            <span className="font-medium">{shown}</span>
            <Star className="fill-warning text-warning" />
          </span>
        )}
        {counted !== undefined && (
          <span aria-hidden="true" className="text-muted-foreground">
            ({counted})
          </span>
        )}
      </div>
    );
  },
);
Rating.displayName = 'Rating';
