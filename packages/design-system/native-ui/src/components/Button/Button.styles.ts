import { tva } from '../../theme/config';

export const buttonStyle = tva({
  base: 'inline-flex items-center justify-center font-sans font-medium transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  variants: {
    action: {
      primary: '',
      secondary: '',
      positive: '',
      negative: '',
      default: '',
    },
    variant: {
      solid: '',
      outline: 'bg-transparent border',
      link: 'bg-transparent underline-offset-4 hover:underline p-0 h-auto active:scale-100',
    },
    size: {
      xs: 'h-8 px-2.5 text-xs gap-1.5 rounded',
      sm: 'h-9 px-3 text-xs gap-2 rounded-md',
      md: 'h-10 px-4 text-sm gap-2 rounded-md',
      lg: 'h-11 px-5 text-base gap-2.5 rounded-lg',
    },
    isDisabled: {
      true: 'opacity-50 pointer-events-none cursor-not-allowed',
      false: '',
    },
  },
  compoundVariants: [
    {
      action: 'primary',
      variant: 'solid',
      class: 'bg-primary text-primary-foreground hover:bg-primary/90',
    },
    {
      action: 'primary',
      variant: 'outline',
      class: 'border-primary text-primary hover:bg-primary/10',
    },
    { action: 'primary', variant: 'link', class: 'text-primary' },

    {
      action: 'secondary',
      variant: 'solid',
      class: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    },
    {
      action: 'secondary',
      variant: 'outline',
      class: 'border-secondary-foreground/20 text-secondary-foreground hover:bg-secondary/20',
    },
    { action: 'secondary', variant: 'link', class: 'text-secondary-foreground' },

    { action: 'positive', variant: 'solid', class: 'bg-success text-white hover:bg-success/90' },
    {
      action: 'positive',
      variant: 'outline',
      class: 'border-success text-success hover:bg-success/10',
    },
    { action: 'positive', variant: 'link', class: 'text-success' },

    {
      action: 'negative',
      variant: 'solid',
      class: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    },
    {
      action: 'negative',
      variant: 'outline',
      class: 'border-destructive text-destructive hover:bg-destructive/10',
    },
    { action: 'negative', variant: 'link', class: 'text-destructive' },

    { action: 'default', variant: 'solid', class: 'bg-muted text-foreground hover:bg-muted/80' },
    {
      action: 'default',
      variant: 'outline',
      class: 'border-border text-foreground hover:bg-muted/30',
    },
    { action: 'default', variant: 'link', class: 'text-foreground' },
  ],
  defaultVariants: {
    action: 'primary',
    variant: 'solid',
    size: 'md',
    isDisabled: false,
  },
});

export const buttonTextStyle = tva({
  base: 'font-medium leading-none select-none',
  variants: {
    size: {
      xs: 'text-xs',
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export const buttonIconStyle = tva({
  base: 'shrink-0',
  variants: {
    size: {
      xs: 'size-3.5',
      sm: 'size-4',
      md: 'size-4',
      lg: 'size-5',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export const buttonGroupStyle = tva({
  base: 'inline-flex items-center',
  variants: {
    space: {
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
    },
    isAttached: {
      true: 'gap-0 [&>button:not(:first-child)]:rounded-l-none [&>button:not(:last-child)]:rounded-r-none [&>button:not(:first-child)]:-ml-[1px]',
      false: '',
    },
    reversed: {
      true: 'flex-row-reverse',
      false: 'flex-row',
    },
  },
  defaultVariants: {
    space: 'md',
    isAttached: false,
    reversed: false,
  },
});
