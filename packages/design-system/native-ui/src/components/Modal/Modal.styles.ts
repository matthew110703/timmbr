import { tva } from '../../theme/config';

export const modalStyle = tva({
  base: 'fixed inset-0 z-50 flex items-center justify-center p-4 font-sans',
});

export const modalBackdropStyle = tva({
  base: 'fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity',
});

export const modalContentStyle = tva({
  base: 'relative z-10 w-full rounded-2xl bg-card text-card-foreground p-6 shadow-2xl border border-border flex flex-col max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150',
  variants: {
    size: {
      xs: 'max-w-xs',
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      full: 'max-w-full h-full rounded-none',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export const modalHeaderStyle = tva({
  base: 'flex items-center justify-between pb-3 border-b border-border',
});

export const modalCloseButtonStyle = tva({
  base: 'inline-flex items-center justify-center size-8 rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors cursor-pointer',
});

export const modalBodyStyle = tva({
  base: 'py-4 text-sm text-foreground leading-relaxed flex-1',
});

export const modalFooterStyle = tva({
  base: 'flex items-center justify-end gap-2 pt-3 border-t border-border',
});
