import { tva } from '../../theme/config';

export const textStyle = tva({
  base: 'text-foreground font-sans tracking-normal',
  variants: {
    size: {
      '2xs': 'text-[10px] leading-tight',
      xs: 'text-xs leading-4',
      sm: 'text-sm leading-5',
      md: 'text-base leading-6',
      lg: 'text-lg leading-7',
      xl: 'text-xl leading-7',
      '2xl': 'text-2xl leading-8',
      '3xl': 'text-3xl leading-9',
      '4xl': 'text-4xl leading-10',
      '5xl': 'text-5xl leading-none',
      '6xl': 'text-6xl leading-none',
    },
    sub: {
      true: 'text-muted-foreground',
      false: '',
    },
    highlight: {
      true: 'bg-primary/10 text-primary px-1 rounded',
      false: '',
    },
  },
  defaultVariants: {
    size: 'md',
    sub: false,
    highlight: false,
  },
});
