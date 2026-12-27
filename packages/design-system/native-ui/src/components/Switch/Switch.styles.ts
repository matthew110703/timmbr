import { tva } from '../../theme/config';

export const switchStyle = tva({
  base: 'inline-flex items-center shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 p-0.5',
  variants: {
    size: {
      sm: 'h-5 w-9',
      md: 'h-6 w-11',
      lg: 'h-7 w-14',
    },
    isChecked: {
      true: 'bg-primary',
      false: 'bg-muted-foreground/30',
    },
    isDisabled: {
      true: 'opacity-50 pointer-events-none cursor-not-allowed',
      false: '',
    },
  },
  defaultVariants: {
    size: 'md',
    isChecked: false,
    isDisabled: false,
  },
});

export const switchThumbStyle = tva({
  base: 'pointer-events-none block rounded-full bg-white shadow-lg ring-0 transition-transform duration-200 ease-in-out',
  variants: {
    size: {
      sm: 'size-4',
      md: 'size-5',
      lg: 'size-6',
    },
    isChecked: {
      true: '',
      false: 'translate-x-0',
    },
  },
  compoundVariants: [
    { size: 'sm', isChecked: true, class: 'translate-x-4' },
    { size: 'md', isChecked: true, class: 'translate-x-5' },
    { size: 'lg', isChecked: true, class: 'translate-x-7' },
  ],
  defaultVariants: {
    size: 'md',
    isChecked: false,
  },
});
