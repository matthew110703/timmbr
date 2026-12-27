import { tva } from '../../theme/config';

export const inputStyle = tva({
  base: 'flex flex-row items-center font-sans transition-colors border bg-background text-foreground focus-within:ring-2',
  variants: {
    variant: {
      outline: 'rounded-md border-border focus-within:border-primary focus-within:ring-primary/20',
      underlined:
        'rounded-none border-b border-t-0 border-x-0 border-b-border focus-within:border-b-primary focus-within:ring-0',
      rounded:
        'rounded-full border-border focus-within:border-primary focus-within:ring-primary/20',
    },
    size: {
      sm: 'h-8 px-2.5 text-xs gap-1.5',
      md: 'h-10 px-3 text-sm gap-2',
      lg: 'h-11 px-3.5 text-base gap-2.5',
      xl: 'h-12 px-4 text-lg gap-3',
    },
    isInvalid: {
      true: 'border-destructive focus-within:border-destructive focus-within:ring-destructive/20 text-destructive',
      false: '',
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
    variant: 'outline',
    size: 'md',
    isInvalid: false,
    isDisabled: false,
    isFocused: false,
  },
});

export const inputFieldStyle = tva({
  base: 'flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground w-full h-full p-0 leading-normal',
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

export const inputSlotStyle = tva({
  base: 'flex items-center justify-center shrink-0 text-muted-foreground select-none',
});
