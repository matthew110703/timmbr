import { tva } from '../../theme/config';

export const tabsStyle = tva({
  base: 'flex flex-col w-full font-sans',
});

export const tabsListStyle = tva({
  base: 'inline-flex h-11 items-center justify-start rounded-lg bg-secondary/50 p-1 text-muted-foreground border border-border/50 gap-1',
});

export const tabsTriggerStyle = tva({
  base: 'inline-flex items-center justify-center whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
  variants: {
    isActive: {
      true: 'bg-card text-foreground shadow-sm font-semibold border border-border/40',
      false: 'hover:text-foreground hover:bg-card/50',
    },
  },
  defaultVariants: {
    isActive: false,
  },
});

export const tabsTriggerTextStyle = tva({
  base: 'leading-none',
});

export const tabsContentStyle = tva({
  base: 'mt-3 focus-visible:outline-none',
  variants: {
    isActive: {
      true: 'block',
      false: 'hidden',
    },
  },
  defaultVariants: {
    isActive: false,
  },
});
