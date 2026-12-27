import { tva } from '../../theme/config';

export const textareaStyle = tva({
  base: 'flex flex-col font-sans transition-colors border rounded-md bg-background text-foreground focus-within:ring-2 focus-within:border-primary focus-within:ring-primary/20',
  variants: {
    size: {
      sm: 'p-2 text-xs',
      md: 'p-3 text-sm',
      lg: 'p-3.5 text-base',
      xl: 'p-4 text-lg',
    },
    isInvalid: {
      true: 'border-destructive focus-within:border-destructive focus-within:ring-destructive/20 text-destructive',
      false: 'border-border',
    },
    isDisabled: {
      true: 'opacity-50 cursor-not-allowed bg-muted/20 pointer-events-none',
      false: '',
    },
    isFocused: {
      true: 'border-primary ring-2 ring-primary/20',
      false: '',
    },
  },
  defaultVariants: {
    size: 'md',
    isInvalid: false,
    isDisabled: false,
    isFocused: false,
  },
});

export const textareaInputStyle = tva({
  base: 'w-full h-full min-h-[80px] bg-transparent border-none outline-none resize-y text-foreground placeholder:text-muted-foreground p-0 leading-relaxed',
  variants: {
    size: {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
      xl: 'text-lg',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
