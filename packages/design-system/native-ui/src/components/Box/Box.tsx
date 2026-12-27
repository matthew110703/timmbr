import * as React from 'react';
import { boxStyle } from './Box.styles';
import type { BoxProps } from './Box.types';
import { cn } from '@timmbr/utils';

export const Box = React.forwardRef<HTMLDivElement, BoxProps>(
  ({ className, children, onPress, onClick, as: Component = 'div', ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onPress?.(e);
      onClick?.(e);
    };

    return (
      <Component ref={ref} className={cn(boxStyle(), className)} onClick={handleClick} {...props}>
        {children}
      </Component>
    );
  },
);

Box.displayName = 'Box';
