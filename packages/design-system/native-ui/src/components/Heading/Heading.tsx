import * as React from 'react';
import { headingStyle } from './Heading.styles';
import type { HeadingProps } from './Heading.types';
import { cn } from '@timmbr/utils';

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ size = 'lg', sub = false, className, children, as, ...props }, ref) => {
    const Tag: React.ElementType =
      as ||
      (size === '5xl' || size === '4xl'
        ? 'h1'
        : size === '3xl'
          ? 'h2'
          : size === '2xl'
            ? 'h3'
            : size === 'xl'
              ? 'h4'
              : size === 'lg'
                ? 'h5'
                : 'h6');

    return (
      <Tag ref={ref} className={cn(headingStyle({ size, sub }), className)} {...props}>
        {children}
      </Tag>
    );
  },
);

Heading.displayName = 'Heading';
