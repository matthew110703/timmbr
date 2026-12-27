import * as React from 'react';
import { hstackStyle } from './HStack.styles';
import type { HStackProps } from './HStack.types';
import { cn } from '@timmbr/utils';

export const HStack = React.forwardRef<HTMLDivElement, HStackProps>(
  ({ space = 'none', reversed = false, className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(hstackStyle({ space, reversed }), className)} {...props}>
        {children}
      </div>
    );
  },
);

HStack.displayName = 'HStack';
