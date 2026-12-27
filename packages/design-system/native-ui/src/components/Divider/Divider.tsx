import * as React from 'react';
import { dividerStyle } from './Divider.styles';
import type { DividerProps } from './Divider.types';
import { cn } from '@timmbr/utils';

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ orientation = 'horizontal', className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="separator"
        aria-orientation={orientation}
        className={cn(dividerStyle({ orientation }), className)}
        {...props}
      />
    );
  },
);

Divider.displayName = 'Divider';
