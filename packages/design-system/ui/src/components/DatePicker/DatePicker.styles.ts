import { cva } from 'class-variance-authority';

export const datePickerValueVariants = cva('flex-1 truncate text-left', {
  variants: {
    empty: {
      true: 'text-muted-foreground',
      false: 'text-foreground',
    },
  },
  defaultVariants: {
    empty: true,
  },
});
