'use client';

import * as React from 'react';
import { cn } from '@timmbr/utils';
import { ChevronDown, ChevronLeft, ChevronRight } from '@timmbr/icons';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const cellButton =
  'inline-flex h-10 w-full items-center justify-center rounded-[2px] text-body-3 font-medium text-foreground transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-grey-800';

const selectedCell =
  'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground dark:hover:bg-primary';

const navButton =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] text-foreground transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-grey-800';

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function isBeforeMonth(a: Date, b: Date): boolean {
  return (
    a.getFullYear() < b.getFullYear() ||
    (a.getFullYear() === b.getFullYear() && a.getMonth() < b.getMonth())
  );
}

function isAfterMonth(a: Date, b: Date): boolean {
  return (
    a.getFullYear() > b.getFullYear() ||
    (a.getFullYear() === b.getFullYear() && a.getMonth() > b.getMonth())
  );
}

function decadeStart(year: number): number {
  return Math.floor(year / 12) * 12;
}

export type CalendarMonthPickerProps = {
  displayMonth: Date;
  startMonth?: Date;
  endMonth?: Date;
  onSelectMonth: (month: Date) => void;
  onOpenYears: () => void;
  onYearChange: (year: number) => void;
  className?: string;
};

export function CalendarMonthPicker({
  displayMonth,
  startMonth,
  endMonth,
  onSelectMonth,
  onOpenYears,
  onYearChange,
  className,
}: CalendarMonthPickerProps) {
  const year = displayMonth.getFullYear();
  const selectedMonth = displayMonth.getMonth();

  const canPrevYear =
    !startMonth || !isBeforeMonth(new Date(year - 1, 11, 1), startOfMonth(startMonth));
  const canNextYear = !endMonth || !isAfterMonth(new Date(year + 1, 0, 1), startOfMonth(endMonth));

  return (
    <div
      data-slot="calendar-month-picker"
      className={cn('flex w-full min-w-[17.5rem] flex-col gap-3', className)}
    >
      <div className="relative flex h-9 w-full items-center justify-center px-9">
        <button
          type="button"
          aria-label="Previous year"
          className={cn(navButton, 'absolute left-0 top-0')}
          disabled={!canPrevYear}
          onClick={() => onYearChange(year - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          className="inline-flex h-9 items-center justify-center gap-1 rounded-[2px] px-1.5 text-body-3 font-semibold text-foreground transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-grey-800"
          aria-label={`Choose year, currently ${year}`}
          onClick={onOpenYears}
        >
          {year}
          <ChevronDown className="size-3.5 opacity-70" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Next year"
          className={cn(navButton, 'absolute right-0 top-0')}
          disabled={!canNextYear}
          onClick={() => onYearChange(year + 1)}
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>

      <div role="grid" aria-label="Choose month" className="grid grid-cols-3 gap-1">
        {MONTH_LABELS.map((label, monthIndex) => {
          const candidate = new Date(year, monthIndex, 1);
          const disabled =
            (startMonth !== undefined && isBeforeMonth(candidate, startOfMonth(startMonth))) ||
            (endMonth !== undefined && isAfterMonth(candidate, startOfMonth(endMonth)));
          const selected = monthIndex === selectedMonth;

          return (
            <button
              key={label}
              type="button"
              role="gridcell"
              aria-selected={selected}
              disabled={disabled}
              className={cn(cellButton, selected && selectedCell)}
              onClick={() => onSelectMonth(candidate)}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type CalendarYearPickerProps = {
  displayMonth: Date;
  startMonth?: Date;
  endMonth?: Date;
  onSelectYear: (year: number) => void;
  onDecadeChange: (anchorYear: number) => void;
  className?: string;
};

export function CalendarYearPicker({
  displayMonth,
  startMonth,
  endMonth,
  onSelectYear,
  onDecadeChange,
  className,
}: CalendarYearPickerProps) {
  const selectedYear = displayMonth.getFullYear();
  const start = decadeStart(selectedYear);
  const years = Array.from({ length: 12 }, (_, index) => start + index);
  const minYear = startMonth?.getFullYear();
  const maxYear = endMonth?.getFullYear();

  const canPrev = minYear === undefined || start - 12 >= minYear;
  const canNext = maxYear === undefined || start + 12 <= maxYear;

  return (
    <div
      data-slot="calendar-year-picker"
      className={cn('flex w-full min-w-[17.5rem] flex-col gap-3', className)}
    >
      <div className="relative flex h-9 w-full items-center justify-center px-9">
        <button
          type="button"
          aria-label="Previous years"
          className={cn(navButton, 'absolute left-0 top-0')}
          disabled={!canPrev}
          onClick={() => onDecadeChange(start - 12)}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className="text-body-3 font-semibold text-foreground select-none">
          {years[0]} – {years[years.length - 1]}
        </span>
        <button
          type="button"
          aria-label="Next years"
          className={cn(navButton, 'absolute right-0 top-0')}
          disabled={!canNext}
          onClick={() => onDecadeChange(start + 12)}
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>

      <div role="grid" aria-label="Choose year" className="grid grid-cols-3 gap-1">
        {years.map((year) => {
          const disabled =
            (minYear !== undefined && year < minYear) || (maxYear !== undefined && year > maxYear);
          const selected = year === selectedYear;

          return (
            <button
              key={year}
              type="button"
              role="gridcell"
              aria-selected={selected}
              disabled={disabled}
              className={cn(cellButton, selected && selectedCell)}
              onClick={() => onSelectYear(year)}
            >
              {year}
            </button>
          );
        })}
      </div>
    </div>
  );
}
