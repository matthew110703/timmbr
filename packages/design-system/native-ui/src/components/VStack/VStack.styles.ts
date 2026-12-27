import { tva } from '../../theme/config';

export const vstackStyle = tva({
  base: 'flex flex-col',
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
      true: 'flex-col-reverse',
      false: 'flex-col',
    },
  },
  defaultVariants: {
    space: 'none',
    reversed: false,
  },
});
