import * as React from 'react';
import { spinnerStyle } from './Spinner.styles';
import type { SpinnerProps } from './Spinner.types';
import { cn } from '@timmbr/utils';

export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(
  ({ size = 'md', color, className, ...props }, ref) => {
    return (
      <span
        ref={ref}
        role="status"
        aria-label="Loading"
        className={cn(spinnerStyle({ size }), className)}
        {...props}
      >
        <svg
          className="size-full"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke={color || 'currentColor'}
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill={color || 'currentColor'}
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </span>
    );
  },
);

Spinner.displayName = 'Spinner';
