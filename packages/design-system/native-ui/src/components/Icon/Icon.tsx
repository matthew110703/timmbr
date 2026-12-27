import * as React from 'react';
import { iconStyle } from './Icon.styles';
import type { IconProps } from './Icon.types';
import { cn } from '@timmbr/utils';

export const Icon = React.forwardRef<HTMLSpanElement, IconProps>(
  ({ as: Component, size = 'md', color, className, children, style, ...props }, ref) => {
    const isNamedSize = typeof size === 'string';
    const numericSize = typeof size === 'number' ? size : undefined;

    return (
      <span
        ref={ref}
        role="img"
        aria-hidden="true"
        className={cn(
          isNamedSize
            ? iconStyle({ size: size as any })
            : 'inline-flex items-center justify-center',
          className,
        )}
        style={{
          color,
          ...(numericSize ? { width: numericSize, height: numericSize } : {}),
          ...style,
        }}
        {...props}
      >
        {Component ? (
          <Component size={numericSize || '100%'} color={color} className="size-full" />
        ) : (
          children
        )}
      </span>
    );
  },
);

Icon.displayName = 'Icon';
