import * as React from 'react';
import { badgeStyle, badgeTextStyle } from './Badge.styles';
import type { BadgeProps, BadgeTextProps, BadgeIconProps, BadgeContextValue } from './Badge.types';
import { cn } from '@timmbr/utils';

const BadgeContext = React.createContext<BadgeContextValue>({
  action: 'muted',
  variant: 'subtle',
  size: 'md',
});

export const useBadgeContext = () => React.useContext(BadgeContext);

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ action = 'muted', variant = 'subtle', size = 'md', className, children, ...props }, ref) => {
    const contextValue = React.useMemo<BadgeContextValue>(
      () => ({
        action,
        variant,
        size,
      }),
      [action, variant, size],
    );

    return (
      <BadgeContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-action={action}
          data-variant={variant}
          data-size={size}
          className={cn(badgeStyle({ action, variant, size }), className)}
          {...props}
        >
          {children}
        </div>
      </BadgeContext.Provider>
    );
  },
);

Badge.displayName = 'Badge';

export const BadgeText = React.forwardRef<HTMLSpanElement, BadgeTextProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(badgeTextStyle(), className)} {...props}>
        {children}
      </span>
    );
  },
);

BadgeText.displayName = 'BadgeText';

export const BadgeIcon = React.forwardRef<HTMLSpanElement, BadgeIconProps>(
  ({ as: Component, className, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn('shrink-0 size-3', className)} {...props}>
        {Component ? <Component className="size-full" /> : children}
      </span>
    );
  },
);

BadgeIcon.displayName = 'BadgeIcon';
