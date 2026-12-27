import { format, isValid } from 'date-fns';
import type { DateRange } from '@daypicker/react';

export type DatePickerMode = 'single' | 'multiple' | 'range';

const defaultDateFormat = 'PPP';

export function formatDateValue(date: Date, dateFormat = defaultDateFormat): string {
  if (!isValid(date)) return '';
  return format(date, dateFormat);
}

export function formatSelectionLabel(
  mode: DatePickerMode,
  selected: Date | Date[] | DateRange | undefined,
  dateFormat = defaultDateFormat,
): string {
  if (!selected) return '';

  if (mode === 'single' && selected instanceof Date) {
    return formatDateValue(selected, dateFormat);
  }

  if (mode === 'multiple' && Array.isArray(selected)) {
    if (selected.length === 0) return '';
    if (selected.length === 1) return formatDateValue(selected[0]!, dateFormat);
    return `${formatDateValue(selected[0]!, dateFormat)} +${selected.length - 1}`;
  }

  if (mode === 'range' && selected && typeof selected === 'object' && !Array.isArray(selected)) {
    const range = selected as DateRange;
    const from = range.from ? formatDateValue(range.from, dateFormat) : '';
    const to = range.to ? formatDateValue(range.to, dateFormat) : '';
    if (from && to) return `${from} – ${to}`;
    if (from) return `${from} – …`;
    return '';
  }

  return '';
}

export function hasSelection(
  mode: DatePickerMode,
  selected: Date | Date[] | DateRange | undefined,
): boolean {
  if (!selected) return false;
  if (mode === 'single') return selected instanceof Date && isValid(selected);
  if (mode === 'multiple') return Array.isArray(selected) && selected.length > 0;
  if (mode === 'range' && typeof selected === 'object' && !Array.isArray(selected)) {
    const range = selected as DateRange;
    return Boolean(range.from || range.to);
  }
  return false;
}

export function shouldCloseOnSelect(
  mode: DatePickerMode,
  next: Date | Date[] | DateRange | undefined,
): boolean {
  if (mode === 'single') return next instanceof Date;
  if (mode === 'range' && next && typeof next === 'object' && !Array.isArray(next)) {
    const range = next as DateRange;
    return Boolean(range.from && range.to);
  }
  return false;
}

export function clearSelection(mode: DatePickerMode): Date | Date[] | DateRange | undefined {
  if (mode === 'multiple') return [];
  return undefined;
}
