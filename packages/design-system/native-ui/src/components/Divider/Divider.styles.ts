import { tva } from '../../theme/config';

export const dividerStyle = tva({
  base: 'bg-border shrink-0',
  variants: {
    orientation: {
      horizontal: 'h-[1px] w-full',
      vertical: 'w-[1px] h-full self-stretch min-h-[16px]',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
});
