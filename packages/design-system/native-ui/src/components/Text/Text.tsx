import * as React from 'react';
import { textStyle } from './Text.styles';
import type { TextProps } from './Text.types';
import { cn } from '@timmbr/utils';

export const Text = React.forwardRef<HTMLSpanElement, TextProps>(
  (
    {
      size = 'md',
      sub = false,
      highlight = false,
      className,
      children,
      as: Component = 'span',
      ...props
    },
    ref,
  ) => {
    return (
      <Component
        ref={ref}
        className={cn(textStyle({ size, sub, highlight }), className)}
        {...props}
      >
        {children}
      </Component>
    );
  },
);

Text.displayName = 'Text';
