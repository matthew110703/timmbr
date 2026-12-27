import { tva } from '../../theme/config';

export const avatarStyle = tva({
  base: 'relative inline-flex items-center justify-center rounded-full bg-secondary text-secondary-foreground font-sans font-semibold select-none overflow-hidden shrink-0 border border-border/40',
  variants: {
    size: {
      xs: 'size-6 text-[10px]',
      sm: 'size-8 text-xs',
      md: 'size-10 text-sm',
      lg: 'size-12 text-base',
      xl: 'size-16 text-xl',
      '2xl': 'size-20 text-2xl',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export const avatarFallbackTextStyle = tva({
  base: 'font-semibold tracking-wider uppercase text-center leading-none',
});

export const avatarImageStyle = tva({
  base: 'size-full object-cover',
});

export const avatarBadgeStyle = tva({
  base: 'absolute bottom-0 right-0 size-3 rounded-full bg-success ring-2 ring-background',
});
