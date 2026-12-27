import * as React from 'react';
import { buttonStyle, buttonTextStyle, buttonIconStyle, buttonGroupStyle } from './Button.styles';
import type {
  ButtonProps,
  ButtonTextProps,
  ButtonIconProps,
  ButtonSpinnerProps,
  ButtonGroupProps,
  ButtonContextValue,
} from './Button.types';
import { cn } from '@timmbr/utils';

const ButtonContext = React.createContext<ButtonContextValue>({
  action: 'primary',
  variant: 'solid',
  size: 'md',
  isDisabled: false,
});

export const useButtonContext = () => React.useContext(ButtonContext);

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      action = 'primary',
      variant = 'solid',
      size = 'md',
      isDisabled = false,
      isLoading = false,
      className,
      children,
      onPress,
      onClick,
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isActuallyDisabled = isDisabled || isLoading || disabled;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isActuallyDisabled) {
        e.preventDefault();
        return;
      }
      onPress?.(e);
      onClick?.(e);
    };

    const contextValue = React.useMemo<ButtonContextValue>(
      () => ({
        action,
        variant,
        size,
        isDisabled: isActuallyDisabled,
      }),
      [action, variant, size, isActuallyDisabled],
    );

    return (
      <ButtonContext.Provider value={contextValue}>
        <button
          ref={ref}
          type={type}
          disabled={isActuallyDisabled}
          aria-disabled={isActuallyDisabled}
          data-action={action}
          data-variant={variant}
          data-size={size}
          className={cn(
            buttonStyle({ action, variant, size, isDisabled: isActuallyDisabled }),
            className,
          )}
          onClick={handleClick}
          {...props}
        >
          {isLoading && <ButtonSpinner />}
          {children}
        </button>
      </ButtonContext.Provider>
    );
  },
);

Button.displayName = 'Button';

export const ButtonText = React.forwardRef<HTMLSpanElement, ButtonTextProps>(
  ({ className, children, ...props }, ref) => {
    const { size } = useButtonContext();
    return (
      <span ref={ref} className={cn(buttonTextStyle({ size }), className)} {...props}>
        {children}
      </span>
    );
  },
);

ButtonText.displayName = 'ButtonText';

export const ButtonIcon = React.forwardRef<HTMLSpanElement, ButtonIconProps>(
  ({ as: Component, className, size: iconSizeProp, children, ...props }, ref) => {
    const { size } = useButtonContext();
    return (
      <span ref={ref} className={cn(buttonIconStyle({ size }), className)} {...props}>
        {Component ? <Component size={iconSizeProp} /> : children}
      </span>
    );
  },
);

ButtonIcon.displayName = 'ButtonIcon';

export const ButtonSpinner = React.forwardRef<HTMLSpanElement, ButtonSpinnerProps>(
  ({ className, color = 'currentColor', ...props }, ref) => {
    return (
      <span
        ref={ref}
        role="status"
        aria-label="Loading"
        className={cn('inline-block animate-spin shrink-0 size-4', className)}
        {...props}
      >
        <svg
          className="size-full"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke={color} strokeWidth="4" />
          <path
            className="opacity-75"
            fill={color}
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </span>
    );
  },
);

ButtonSpinner.displayName = 'ButtonSpinner';

export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({ space = 'md', isAttached = false, reversed = false, className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="group"
        className={cn(buttonGroupStyle({ space, isAttached, reversed }), className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

ButtonGroup.displayName = 'ButtonGroup';
