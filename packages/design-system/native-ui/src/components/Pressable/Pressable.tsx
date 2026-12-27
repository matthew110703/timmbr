import * as React from 'react';
import { pressableStyle } from './Pressable.styles';
import type { PressableProps } from './Pressable.types';
import { cn } from '@timmbr/utils';

export const Pressable = React.forwardRef<HTMLButtonElement, PressableProps>(
  (
    {
      isDisabled = false,
      disabled = false,
      onPress,
      onClick,
      className,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isActuallyDisabled = isDisabled || disabled;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isActuallyDisabled) {
        e.preventDefault();
        return;
      }
      onPress?.(e);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={isActuallyDisabled}
        aria-disabled={isActuallyDisabled}
        className={cn(pressableStyle({ isDisabled: isActuallyDisabled }), className)}
        onClick={handleClick}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Pressable.displayName = 'Pressable';
