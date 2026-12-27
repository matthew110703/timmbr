import { tva } from '../../theme/config';

export const headingStyle = tva({
  base: 'text-foreground font-display font-normal tracking-tight',
  variants: {
    size: {
      xs: 'text-base leading-6 font-semibold font-sans',
      sm: 'text-lg leading-7 font-semibold font-sans',
      md: 'text-xl leading-7',
      lg: 'text-2xl leading-8',
      xl: 'text-3xl leading-9',
      '2xl': 'text-4xl leading-10',
      '3xl': 'text-5xl leading-none',
      '4xl': 'text-6xl leading-none',
      '5xl': 'text-7xl leading-none',
    },
    sub: {
      true: 'text-muted-foreground',
      false: '',
    },
  },
  defaultVariants: {
    size: 'lg',
    sub: false,
  },
});
