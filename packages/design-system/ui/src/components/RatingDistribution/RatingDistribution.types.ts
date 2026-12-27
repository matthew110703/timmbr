import type * as React from 'react';

export interface RatingDistributionRow {
  stars: number;
  count: number;
}

export interface RatingDistributionProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'onChange'
> {
  /** One row per star level, in any order; shown highest first. */
  rows: readonly RatingDistributionRow[];
  /** Star level currently used as a filter, if any. */
  value?: number | null;
  /**
   * Makes each row a toggle button: clicking selects that level, clicking the
   * selected row clears it (null). Without it the rows are static.
   */
  onValueChange?: (stars: number | null) => void;
  /** BCP 47 locale for counts and percentages (default `en-IN`). */
  locale?: string;
  /** Accessible name for one row. Default: "5 stars, 120 reviews (64%)". */
  getRowLabel?: (row: RatingDistributionRow, percent: number) => string;
}
