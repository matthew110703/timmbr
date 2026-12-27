import * as React from 'react';
import {
  avatarStyle,
  avatarFallbackTextStyle,
  avatarImageStyle,
  avatarBadgeStyle,
} from './Avatar.styles';
import type {
  AvatarProps,
  AvatarFallbackTextProps,
  AvatarImageProps,
  AvatarBadgeProps,
  AvatarContextValue,
} from './Avatar.types';
import { cn } from '@timmbr/utils';

const AvatarContext = React.createContext<AvatarContextValue>({
  size: 'md',
});

export const useAvatarContext = () => React.useContext(AvatarContext);

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ size = 'md', className, children, ...props }, ref) => {
    return (
      <AvatarContext.Provider value={{ size }}>
        <div ref={ref} data-size={size} className={cn(avatarStyle({ size }), className)} {...props}>
          {children}
        </div>
      </AvatarContext.Provider>
    );
  },
);

Avatar.displayName = 'Avatar';

export const AvatarFallbackText = React.forwardRef<HTMLSpanElement, AvatarFallbackTextProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(avatarFallbackTextStyle(), className)} {...props}>
        {children}
      </span>
    );
  },
);

AvatarFallbackText.displayName = 'AvatarFallbackText';

export const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(
  ({ className, alt = 'Avatar', ...props }, ref) => {
    return <img ref={ref} alt={alt} className={cn(avatarImageStyle(), className)} {...props} />;
  },
);

AvatarImage.displayName = 'AvatarImage';

export const AvatarBadge = React.forwardRef<HTMLDivElement, AvatarBadgeProps>(
  ({ className, ...props }, ref) => {
    return (
      <div ref={ref} aria-hidden="true" className={cn(avatarBadgeStyle(), className)} {...props} />
    );
  },
);

AvatarBadge.displayName = 'AvatarBadge';
