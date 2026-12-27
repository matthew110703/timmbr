import { tva } from '../../theme/config';

export const iconStyle = tva({
  base: 'inline-flex items-center justify-center shrink-0 leading-none select-none',
  variants: {
    size: {
      '2xs': 'size-3',
      xs: 'size-3.5',
      sm: 'size-4',
      md: 'size-5',
      lg: 'size-6',
      xl: 'size-8',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});
