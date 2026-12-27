import { tva } from '../../theme/config';

export const cardStyle = tva({
  base: 'rounded-xl bg-card text-card-foreground transition-shadow',
  variants: {
    size: {
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-6',
    },
    variant: {
      elevated: 'shadow-sm border border-border/40',
      outline: 'border border-border shadow-none',
      ghost: 'bg-transparent shadow-none border-none',
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'elevated',
  },
});

export const cardHeaderStyle = tva({
  base: 'flex flex-col space-y-1.5 pb-2',
});

export const cardBodyStyle = tva({
  base: 'flex-1 py-1 text-sm text-muted-foreground',
});

export const cardFooterStyle = tva({
  base: 'flex items-center pt-3',
});
