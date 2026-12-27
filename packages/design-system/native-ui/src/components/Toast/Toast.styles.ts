import { tva } from '../../theme/config';

export const toastStyle = tva({
  base: 'flex flex-col p-4 rounded-xl shadow-lg font-sans border gap-1 max-w-sm w-full',
  variants: {
    action: {
      error: '',
      warning: '',
      success: '',
      info: '',
      muted: '',
    },
    variant: {
      solid: '',
      outline: 'bg-card',
    },
  },
  compoundVariants: [
    { action: 'success', variant: 'solid', class: 'bg-success text-white border-success' },
    { action: 'success', variant: 'outline', class: 'border-success text-success' },

    {
      action: 'error',
      variant: 'solid',
      class: 'bg-destructive text-destructive-foreground border-destructive',
    },
    { action: 'error', variant: 'outline', class: 'border-destructive text-destructive' },

    { action: 'warning', variant: 'solid', class: 'bg-warning text-white border-warning' },
    { action: 'warning', variant: 'outline', class: 'border-warning text-warning' },

    { action: 'info', variant: 'solid', class: 'bg-info text-white border-info' },
    { action: 'info', variant: 'outline', class: 'border-info text-info' },

    { action: 'muted', variant: 'solid', class: 'bg-card text-card-foreground border-border' },
    { action: 'muted', variant: 'outline', class: 'border-border text-foreground' },
  ],
  defaultVariants: {
    action: 'muted',
    variant: 'solid',
  },
});

export const toastTitleStyle = tva({
  base: 'text-sm font-semibold leading-tight',
});

export const toastDescriptionStyle = tva({
  base: 'text-xs opacity-90 leading-normal',
});
