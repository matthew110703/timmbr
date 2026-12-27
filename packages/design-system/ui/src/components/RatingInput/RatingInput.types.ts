import type * as React from 'react';
import type { RatingInputVariants } from './RatingInput.styles';

export interface RatingInputProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    RatingInputVariants {
  /** Selected rating; 0 means nothing chosen yet. */
  value: number;
  onChange: (value: number) => void;
  /** Highest selectable rating (default 5). */
  max?: number;
  /**
   * Word for each value, lowest first (e.g. ["Poor", …, "Excellent"]). Shown
   * next to the stars and used as each star's accessible name.
   */
  labels?: readonly string[];
  disabled?: boolean;
  /** Marks the group invalid for assistive tech (pair with a visible error). */
  invalid?: boolean;
}
