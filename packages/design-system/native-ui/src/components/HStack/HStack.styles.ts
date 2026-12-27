import { tva } from '../../theme/config';

export const hstackStyle = tva({
  base: 'flex flex-row items-center',
  variants: {
    space: {
      none: 'gap-0',
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
      xl: 'gap-6',
      '2xl': 'gap-8',
      '3xl': 'gap-12',
      '4xl': 'gap-16',
    },
    reversed: {
      true: 'flex-row-reverse',
      false: 'flex-row',
    },
  },
  defaultVariants: {
    space: 'none',
    reversed: false,
  },
});
