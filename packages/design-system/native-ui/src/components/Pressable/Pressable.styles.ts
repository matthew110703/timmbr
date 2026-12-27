import { tva } from '../../theme/config';

export const pressableStyle = tva({
  base: 'inline-flex items-center justify-center transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99] cursor-pointer',
  variants: {
    isDisabled: {
      true: 'opacity-50 pointer-events-none cursor-not-allowed',
      false: '',
    },
  },
  defaultVariants: {
    isDisabled: false,
  },
});
