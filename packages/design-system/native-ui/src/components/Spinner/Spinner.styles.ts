import { tva } from '../../theme/config';

export const spinnerStyle = tva({
  base: 'inline-block animate-spin text-primary shrink-0',
  variants: {
    size: {
      xs: 'size-3.5',
      sm: 'size-4',
      md: 'size-6',
      lg: 'size-8',
      small: 'size-4',
      large: 'size-8',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
