import * as React from 'react';
import { getDefaultClassNames, type ClassNames, type CustomComponents } from '@daypicker/react';
import { cn } from '@timmbr/utils';
import { ChevronDown, ChevronLeft, ChevronRight } from '@timmbr/icons';
import type { CalendarSize } from './Calendar.styles';
import type { CaptionLayout, NavLayout } from './Calendar.types';

const selectedDayButton =
  '[&_button]:bg-primary [&_button]:text-primary-foreground [&_button]:hover:bg-primary [&_button]:hover:text-primary-foreground';

const baseDayButton =
  'inline-flex h-full w-full items-center justify-center rounded-[2px] text-body-3 font-medium text-inherit transition-colors duration-150 hover:bg-grey-100 hover:text-foreground dark:hover:bg-grey-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1';

const navButton =
  'z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] text-foreground transition-colors hover:bg-grey-100 dark:hover:bg-grey-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40';

const dropdownChrome =
  'h-8 rounded-[2px] border border-grey-300 bg-background pl-2 pr-1 text-body-3 font-medium text-foreground dark:border-grey-700 dark:bg-grey-900 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20';

export type CaptionDefaultsInput = {
  captionLayout?: CaptionLayout;
  navLayout?: NavLayout;
  startMonth?: Date;
  endMonth?: Date;
  today?: Date;
};

export type CaptionDefaults = {
  captionLayout: CaptionLayout;
  navLayout?: NavLayout;
  startMonth?: Date;
  endMonth?: Date;
};

/**
 * Resolves Calendar caption chrome defaults when consumers omit layout/bounds.
 * Default is a clickable label caption (in-popover month/year grids) with around-nav.
 * Native DayPicker dropdowns remain available via `captionLayout="dropdown"`.
 * Bounds default to 100y back / 10y forward when both startMonth and endMonth are omitted.
 */
export function resolveCaptionDefaults({
  captionLayout: captionLayoutProp,
  navLayout: navLayoutProp,
  startMonth: startMonthProp,
  endMonth: endMonthProp,
  today,
}: CaptionDefaultsInput): CaptionDefaults {
  const captionLayout: CaptionLayout = captionLayoutProp ?? 'label';

  const navLayout: NavLayout | undefined = navLayoutProp !== undefined ? navLayoutProp : 'around';

  let startMonth = startMonthProp;
  let endMonth = endMonthProp;

  if (startMonth === undefined && endMonth === undefined) {
    const year = (today ?? new Date()).getFullYear();
    startMonth = new Date(year - 100, 0, 1);
    endMonth = new Date(year + 10, 11, 31);
  }

  return { captionLayout, navLayout, startMonth, endMonth };
}

/**
 * DayPicker replaces default classNames per key. Always keep the `rdp-*`
 * tokens so style.css + theme bridge (range trail gradients, middle band)
 * still match. Selected white text must never win on `.rdp-range_middle`.
 */
export function buildCalendarClassNames(
  size: CalendarSize = 'default',
  overrides?: Partial<ClassNames>,
): Partial<ClassNames> {
  const compact = size === 'compact';
  const dcn = getDefaultClassNames();

  const defaults: Partial<ClassNames> = {
    root: cn(
      dcn.root,
      'rdp-timmbr p-0 bg-transparent',
      // Keep around-nav metrics in sync with size-9 chrome so caption padding matches.
      '[--rdp-nav_button-width:2.25rem] [--rdp-nav_button-height:2.25rem] [--rdp-nav-height:2.25rem]',
      compact && 'text-body-3',
    ),
    // Keep months on one row. Wrapping stacks dual-month range calendars and
    // strands around-nav arrows on opposite months (broken caption chrome).
    months: cn(dcn.months, 'relative flex flex-row flex-nowrap items-start gap-4'),
    month: cn(dcn.month, 'relative flex w-max min-w-[17.5rem] flex-col gap-3'),
    // DayPicker around-nav adds margin-inline equal to nav width. Combined with
    // w-full that overflows right and optically shifts the caption. Use equal
    // padding instead so the label stays centered between the arrows.
    month_caption: cn(
      dcn.month_caption,
      'relative flex h-9 w-full items-center justify-center px-9',
      '![margin-inline:0]',
    ),
    caption_label: cn(
      dcn.caption_label,
      'inline-flex items-center justify-center gap-1 text-body-3 font-semibold text-foreground select-none',
      '[&_svg]:size-3.5 [&_svg]:opacity-70',
    ),
    dropdowns: cn(
      dcn.dropdowns,
      'relative z-[1] inline-flex h-9 items-center justify-center gap-1.5',
    ),
    // Visible chrome wraps the caption_label; native <select> is an invisible hit target.
    dropdown_root: cn(dcn.dropdown_root, 'relative inline-flex items-center', dropdownChrome),
    dropdown: cn(
      dcn.dropdown,
      'absolute inset-0 z-[2] m-0 h-full w-full cursor-pointer opacity-0 appearance-none',
    ),
    months_dropdown: cn(dcn.months_dropdown),
    years_dropdown: cn(dcn.years_dropdown),
    nav: cn(dcn.nav, 'absolute inset-x-0 top-0 z-[1] flex h-9 items-center justify-between'),
    // Positioning comes from DayPicker `[data-nav-layout=around]` — keep size in sync with px-9.
    button_previous: cn(dcn.button_previous, navButton),
    button_next: cn(dcn.button_next, navButton),
    month_grid: cn(dcn.month_grid, 'w-full border-collapse'),
    weekdays: cn(dcn.weekdays, 'flex'),
    weekday: cn(
      dcn.weekday,
      'w-10 flex-1 text-center text-caption font-semibold uppercase text-muted-foreground select-none',
      compact && 'w-9',
    ),
    week: cn(dcn.week, 'mt-1 flex w-full'),
    day: cn(
      dcn.day,
      'relative h-10 w-10 p-0 text-center text-body-3 text-foreground focus-within:z-10',
      compact && 'h-9 w-9',
    ),
    day_button: cn(dcn.day_button, baseDayButton),
    selected: cn(
      dcn.selected,
      '[&:not(.rdp-range_middle)]:[&_button]:bg-primary [&:not(.rdp-range_middle)]:[&_button]:text-primary-foreground',
      '[&:not(.rdp-range_middle)]:[&_button]:hover:bg-primary [&:not(.rdp-range_middle)]:[&_button]:hover:text-primary-foreground',
    ),
    today: cn(
      dcn.today,
      'font-semibold text-primary [&:not([data-selected])]:border [&:not([data-selected])]:border-primary/60',
    ),
    outside: cn(
      dcn.outside,
      'text-muted-foreground opacity-50',
      '[&:not(.rdp-range_middle)]:aria-selected:bg-primary/20 [&:not(.rdp-range_middle)]:aria-selected:text-primary-foreground',
    ),
    disabled: cn(dcn.disabled, 'pointer-events-none text-muted-foreground opacity-40'),
    hidden: cn(dcn.hidden, 'invisible'),
    // Primary fill on the day_button only. Cell keeps DayPicker half-cell
    // gradient tokens so the trail connects into the middle band.
    range_start: cn(dcn.range_start, selectedDayButton, '[&_button]:rounded-[2px]'),
    range_end: cn(dcn.range_end, selectedDayButton, '[&_button]:rounded-[2px]'),
    range_middle: cn(
      dcn.range_middle,
      // DayPicker `.rdp-selected` sets large/bold on every selected day — reset trail only.
      'rounded-none bg-primary/20 text-body-3 font-normal text-foreground',
      '[&_button]:rounded-none [&_button]:bg-transparent [&_button]:text-body-3 [&_button]:font-normal [&_button]:text-foreground [&_button]:shadow-none',
      '[&_button]:hover:bg-transparent [&_button]:hover:text-foreground',
    ),
    chevron: cn(dcn.chevron, 'size-3.5 shrink-0 fill-current text-foreground opacity-70'),
  };

  if (!overrides) {
    return defaults;
  }

  const merged: Partial<ClassNames> = { ...defaults };
  for (const key of Object.keys(overrides) as (keyof ClassNames)[]) {
    const value = overrides[key];
    if (value === undefined) continue;
    const base = defaults[key];
    merged[key] = base ? cn(base, value) : value;
  }
  return merged;
}

export function buildCalendarComponents(
  overrides?: Partial<CustomComponents>,
): Partial<CustomComponents> {
  const Chevron: NonNullable<CustomComponents['Chevron']> = ({
    className,
    orientation = 'right',
    ...props
  }) => {
    const Icon =
      orientation === 'left'
        ? ChevronLeft
        : orientation === 'down' || orientation === 'up'
          ? ChevronDown
          : ChevronRight;
    return (
      <Icon
        className={cn(
          'size-4 shrink-0 text-foreground',
          orientation === 'up' && 'rotate-180',
          className,
        )}
        aria-hidden
        {...props}
      />
    );
  };

  return {
    Chevron,
    ...overrides,
  };
}
