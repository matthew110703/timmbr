import { tva } from '../../theme/config';

export const actionsheetStyle = tva({
  base: 'fixed inset-0 z-50 flex items-end justify-center font-sans pointer-events-auto',
});

export const actionsheetBackdropStyle = tva({
  base: 'fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity',
});

export const actionsheetContentStyle = tva({
  base: 'relative z-10 w-full max-w-lg rounded-t-2xl bg-card text-card-foreground p-5 pb-8 shadow-xl border-t border-border flex flex-col max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-200',
});

export const actionsheetDragIndicatorWrapperStyle = tva({
  base: 'w-full flex items-center justify-center py-1 mb-3 cursor-grab',
});

export const actionsheetDragIndicatorStyle = tva({
  base: 'w-12 h-1.5 rounded-full bg-muted-foreground/30',
});

export const actionsheetItemStyle = tva({
  base: 'flex flex-row items-center w-full px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors hover:bg-muted/50 active:bg-muted/80 disabled:opacity-50 disabled:pointer-events-none gap-3 select-none cursor-pointer',
});

export const actionsheetItemTextStyle = tva({
  base: 'flex-1 text-foreground font-medium text-sm leading-normal',
});
