import * as React from 'react';
import { vstackStyle } from './VStack.styles';
import type { VStackProps } from './VStack.types';
import { cn } from '@timmbr/utils';

export const VStack = React.forwardRef<HTMLDivElement, VStackProps>(
  ({ space = 'none', reversed = false, className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(vstackStyle({ space, reversed }), className)} {...props}>
        {children}
      </div>
    );
  },
);

VStack.displayName = 'VStack';
