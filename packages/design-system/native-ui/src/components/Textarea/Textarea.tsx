import * as React from 'react';
import { textareaStyle, textareaInputStyle } from './Textarea.styles';
import type { TextareaProps, TextareaInputProps, TextareaContextValue } from './Textarea.types';
import { cn } from '@timmbr/utils';

const TextareaContext = React.createContext<TextareaContextValue>({
  size: 'md',
  isInvalid: false,
  isDisabled: false,
  isFocused: false,
});

export const useTextareaContext = () => React.useContext(TextareaContext);

export const Textarea = React.forwardRef<HTMLDivElement, TextareaProps>(
  (
    {
      size = 'md',
      isInvalid = false,
      isDisabled = false,
      isFocused = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const contextValue = React.useMemo<TextareaContextValue>(
      () => ({
        size,
        isInvalid,
        isDisabled,
        isFocused,
      }),
      [size, isInvalid, isDisabled, isFocused],
    );

    return (
      <TextareaContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-size={size}
          data-invalid={isInvalid}
          data-disabled={isDisabled}
          aria-disabled={isDisabled}
          className={cn(textareaStyle({ size, isInvalid, isDisabled, isFocused }), className)}
          {...props}
        >
          {children}
        </div>
      </TextareaContext.Provider>
    );
  },
);

Textarea.displayName = 'Textarea';

export const TextareaInput = React.forwardRef<HTMLTextAreaElement, TextareaInputProps>(
  ({ className, disabled, ...props }, ref) => {
    const { size, isDisabled, isInvalid } = useTextareaContext();
    return (
      <textarea
        ref={ref}
        disabled={isDisabled || disabled}
        aria-invalid={isInvalid}
        className={cn(textareaInputStyle({ size }), className)}
        {...props}
      />
    );
  },
);

TextareaInput.displayName = 'TextareaInput';
