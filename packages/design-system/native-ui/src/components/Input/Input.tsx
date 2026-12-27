import * as React from 'react';
import { inputStyle, inputFieldStyle, inputSlotStyle } from './Input.styles';
import type {
  InputProps,
  InputFieldProps,
  InputSlotProps,
  InputIconProps,
  InputContextValue,
} from './Input.types';
import { cn } from '@timmbr/utils';

const InputContext = React.createContext<InputContextValue>({
  size: 'md',
  variant: 'outline',
  isInvalid: false,
  isDisabled: false,
  isFocused: false,
});

export const useInputContext = () => React.useContext(InputContext);

export const Input = React.forwardRef<HTMLDivElement, InputProps>(
  (
    {
      size = 'md',
      variant = 'outline',
      isInvalid = false,
      isDisabled = false,
      isFocused = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const contextValue = React.useMemo<InputContextValue>(
      () => ({
        size,
        variant,
        isInvalid,
        isDisabled,
        isFocused,
      }),
      [size, variant, isInvalid, isDisabled, isFocused],
    );

    return (
      <InputContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-size={size}
          data-variant={variant}
          data-invalid={isInvalid}
          data-disabled={isDisabled}
          aria-disabled={isDisabled}
          className={cn(inputStyle({ size, variant, isInvalid, isDisabled, isFocused }), className)}
          {...props}
        >
          {children}
        </div>
      </InputContext.Provider>
    );
  },
);

Input.displayName = 'Input';

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ className, disabled, ...props }, ref) => {
    const { size, isDisabled, isInvalid } = useInputContext();
    return (
      <input
        ref={ref}
        disabled={isDisabled || disabled}
        aria-invalid={isInvalid}
        className={cn(inputFieldStyle({ size }), className)}
        {...props}
      />
    );
  },
);

InputField.displayName = 'InputField';

export const InputSlot = React.forwardRef<HTMLDivElement, InputSlotProps>(
  ({ className, children, onPress, onClick, ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onPress?.(e);
      onClick?.(e);
    };

    return (
      <div ref={ref} onClick={handleClick} className={cn(inputSlotStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

InputSlot.displayName = 'InputSlot';

export const InputIcon = React.forwardRef<HTMLSpanElement, InputIconProps>(
  ({ as: Component, className, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn('inline-flex items-center justify-center size-4', className)}
        {...props}
      >
        {Component ? <Component className="size-full" /> : children}
      </span>
    );
  },
);

InputIcon.displayName = 'InputIcon';
