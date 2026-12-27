'use client';

import * as React from 'react';
import { cn } from '@timmbr/utils';
import { Star } from '@timmbr/icons';
import { ratingInputVariants } from './RatingInput.styles';
import type { RatingInputProps } from './RatingInput.types';

/**
 * Star picker built as a radio group: one tab stop, arrow keys move and select,
 * Home/End jump to the ends. Hover previews the value before it is chosen.
 */
export const RatingInput = React.forwardRef<HTMLDivElement, RatingInputProps>(
  ({ value, onChange, max = 5, labels, disabled, invalid, size, className, ...props }, ref) => {
    const [hovered, setHovered] = React.useState(0);
    const buttons = React.useRef<(HTMLButtonElement | null)[]>([]);
    const shown = hovered || value;
    const labelFor = (star: number) => labels?.[star - 1] ?? `${star} star${star === 1 ? '' : 's'}`;

    const select = (star: number) => {
      const next = Math.min(max, Math.max(1, star));
      onChange(next);
      buttons.current[next - 1]?.focus();
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, star: number) => {
      const moves: Record<string, number> = {
        ArrowRight: star + 1,
        ArrowUp: star + 1,
        ArrowLeft: star - 1,
        ArrowDown: star - 1,
        Home: 1,
        End: max,
      };
      if (!(event.key in moves)) return;
      event.preventDefault();
      select(moves[event.key]);
    };

    return (
      <div
        ref={ref}
        role="radiogroup"
        aria-invalid={invalid || undefined}
        aria-disabled={disabled || undefined}
        data-slot="rating-input"
        className={cn(ratingInputVariants({ size }), className)}
        {...props}
      >
        <span className="inline-flex" onMouseLeave={() => setHovered(0)}>
          {Array.from({ length: max }, (_, i) => {
            const star = i + 1;
            const checked = star === value;
            // Roving tabindex: the chosen star, or the first one before anything is chosen.
            const focusable = value ? checked : star === 1;
            return (
              <button
                key={star}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={labelFor(star)}
                tabIndex={focusable ? 0 : -1}
                disabled={disabled}
                onClick={() => select(star)}
                onKeyDown={(event) => onKeyDown(event, star)}
                onMouseEnter={() => !disabled && setHovered(star)}
                className="rounded-md p-0.5 text-grey-300 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 enabled:hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Star
                  aria-hidden="true"
                  className={cn(
                    'transition-colors',
                    star <= shown ? 'fill-warning text-warning' : 'fill-transparent',
                  )}
                />
              </button>
            );
          })}
        </span>
        {labels && (
          <span
            aria-hidden="true"
            className={cn(
              'min-w-[6rem] text-body-2 font-medium',
              shown ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {shown ? labelFor(shown) : ' '}
          </span>
        )}
      </div>
    );
  },
);
RatingInput.displayName = 'RatingInput';
