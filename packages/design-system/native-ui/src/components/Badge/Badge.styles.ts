import { tva } from '../../theme/config';

export const badgeStyle = tva({
  base: 'inline-flex items-center justify-center font-sans font-medium rounded-full tracking-wide select-none',
  variants: {
    action: {
      error: '',
      warning: '',
      success: '',
      info: '',
      muted: '',
      CONFIRMED: '',
      PROCESSING: '',
      SHIPPED: '',
      DELIVERED: '',
      CANCELLED: '',
    },
    variant: {
      solid: '',
      outline: 'bg-transparent border',
      subtle: '',
    },
    size: {
      sm: 'px-2 py-0.5 text-[10px] gap-1',
      md: 'px-2.5 py-0.5 text-xs gap-1.5',
      lg: 'px-3 py-1 text-sm gap-2',
    },
  },
  compoundVariants: [
    { action: 'error', variant: 'solid', class: 'bg-destructive text-destructive-foreground' },
    { action: 'error', variant: 'outline', class: 'border-destructive text-destructive' },
    { action: 'error', variant: 'subtle', class: 'bg-destructive/15 text-destructive' },

    { action: 'warning', variant: 'solid', class: 'bg-warning text-white' },
    { action: 'warning', variant: 'outline', class: 'border-warning text-warning' },
    { action: 'warning', variant: 'subtle', class: 'bg-warning/15 text-warning' },

    { action: 'success', variant: 'solid', class: 'bg-success text-white' },
    { action: 'success', variant: 'outline', class: 'border-success text-success' },
    { action: 'success', variant: 'subtle', class: 'bg-success/15 text-success' },

    { action: 'info', variant: 'solid', class: 'bg-info text-white' },
    { action: 'info', variant: 'outline', class: 'border-info text-info' },
    { action: 'info', variant: 'subtle', class: 'bg-info/15 text-info' },

    { action: 'muted', variant: 'solid', class: 'bg-muted text-muted-foreground' },
    { action: 'muted', variant: 'outline', class: 'border-border text-muted-foreground' },
    { action: 'muted', variant: 'subtle', class: 'bg-muted/40 text-muted-foreground' },

    { action: 'CONFIRMED', variant: 'solid', class: 'bg-primary text-primary-foreground' },
    { action: 'CONFIRMED', variant: 'outline', class: 'border-primary text-primary' },
    { action: 'CONFIRMED', variant: 'subtle', class: 'bg-primary/15 text-primary' },

    { action: 'PROCESSING', variant: 'solid', class: 'bg-warning text-white' },
    { action: 'PROCESSING', variant: 'outline', class: 'border-warning text-warning' },
    { action: 'PROCESSING', variant: 'subtle', class: 'bg-warning/15 text-warning' },

    { action: 'SHIPPED', variant: 'solid', class: 'bg-info text-white' },
    { action: 'SHIPPED', variant: 'outline', class: 'border-info text-info' },
    { action: 'SHIPPED', variant: 'subtle', class: 'bg-info/15 text-info' },

    { action: 'DELIVERED', variant: 'solid', class: 'bg-success text-white' },
    { action: 'DELIVERED', variant: 'outline', class: 'border-success text-success' },
    { action: 'DELIVERED', variant: 'subtle', class: 'bg-success/15 text-success' },

    { action: 'CANCELLED', variant: 'solid', class: 'bg-destructive text-destructive-foreground' },
    { action: 'CANCELLED', variant: 'outline', class: 'border-destructive text-destructive' },
    { action: 'CANCELLED', variant: 'subtle', class: 'bg-destructive/15 text-destructive' },
  ],
  defaultVariants: {
    action: 'muted',
    variant: 'subtle',
    size: 'md',
  },
});

export const badgeTextStyle = tva({
  base: 'leading-none font-semibold tracking-wide',
});
