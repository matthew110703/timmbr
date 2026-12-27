'use client';

import * as React from 'react';
import { DayPicker, type DayPickerProps } from '@daypicker/react';
import { cn } from '@timmbr/utils';
import { ChevronDown } from '@timmbr/icons';
import { useGlobalAnimation } from '../../providers';
import { resolveMotion } from '../../types/motion';
import {
  buildCalendarClassNames,
  buildCalendarComponents,
  resolveCaptionDefaults,
} from './Calendar.helpers';
import { calendarRootVariants } from './Calendar.styles';
import type { CalendarProps } from './Calendar.types';
import { CalendarMonthPicker, CalendarYearPicker } from './subcomponents/CalendarMonthYearPickers';

type CaptionView = 'days' | 'months' | 'years';

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(
  (
    {
      className,
      classNames,
      components,
      formatters,
      motion,
      size,
      showOutsideDays = true,
      fixedWeeks = false,
      captionLayout,
      navLayout,
      startMonth,
      endMonth,
      captionPicker,
      defaultMonth,
      month: monthProp,
      onMonthChange,
      ...props
    },
    ref,
  ) => {
    const globalMotion = useGlobalAnimation();
    const { shouldAnimate } = resolveMotion(motion, globalMotion);

    const captionDefaults = resolveCaptionDefaults({
      captionLayout,
      navLayout,
      startMonth,
      endMonth,
    });

    const useCaptionPicker = captionPicker ?? captionDefaults.captionLayout === 'label';

    const [view, setView] = React.useState<CaptionView>('days');
    const [uncontrolledMonth, setUncontrolledMonth] = React.useState(() =>
      startOfMonth(monthProp ?? defaultMonth ?? new Date()),
    );

    const displayMonth = startOfMonth(monthProp ?? uncontrolledMonth);

    const setDisplayMonth = React.useCallback(
      (next: Date) => {
        const normalized = startOfMonth(next);
        if (monthProp === undefined) {
          setUncontrolledMonth(normalized);
        }
        onMonthChange?.(normalized);
      },
      [monthProp, onMonthChange],
    );

    React.useEffect(() => {
      if (monthProp !== undefined) {
        setUncontrolledMonth(startOfMonth(monthProp));
      }
    }, [monthProp]);

    const mergedClassNames = React.useMemo(
      () => buildCalendarClassNames(size ?? 'default', classNames),
      [classNames, size],
    );

    const openYears = React.useCallback(
      (fromMonth: Date) => {
        setDisplayMonth(fromMonth);
        setView('years');
      },
      [setDisplayMonth],
    );

    const mergedComponents = React.useMemo(() => {
      const base = buildCalendarComponents(components);

      if (!useCaptionPicker || captionDefaults.captionLayout !== 'label') {
        return base;
      }

      return {
        ...base,
        MonthCaption: ({
          calendarMonth,
          displayIndex: _displayIndex,
          className: captionClassName,
          children: _children,
          ...captionProps
        }) => (
          <div
            className={cn(captionClassName, 'flex items-center justify-center')}
            {...captionProps}
          >
            <button
              type="button"
              className={cn(
                mergedClassNames.caption_label,
                'cursor-pointer rounded-[2px] px-1.5 py-1 transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-grey-800',
              )}
              aria-label={`Choose month and year, currently ${calendarMonth.date.toLocaleString(
                'default',
                {
                  month: 'long',
                  year: 'numeric',
                },
              )}`}
              onClick={() => openYears(calendarMonth.date)}
            >
              <span>
                {calendarMonth.date.toLocaleString('default', {
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <ChevronDown className="size-3.5 opacity-70" aria-hidden />
            </button>
          </div>
        ),
      };
    }, [
      captionDefaults.captionLayout,
      components,
      mergedClassNames.caption_label,
      openYears,
      useCaptionPicker,
    ]);

    const dayPickerProps = props as DayPickerProps;

    return (
      <div
        ref={ref}
        data-slot="calendar"
        data-view={view}
        className={cn(calendarRootVariants({ size }), className)}
      >
        {view === 'years' ? (
          <CalendarYearPicker
            displayMonth={displayMonth}
            startMonth={captionDefaults.startMonth}
            endMonth={captionDefaults.endMonth}
            onSelectYear={(year) => {
              setDisplayMonth(new Date(year, displayMonth.getMonth(), 1));
              setView('months');
            }}
            onDecadeChange={(anchorYear) => {
              setDisplayMonth(new Date(anchorYear, displayMonth.getMonth(), 1));
            }}
          />
        ) : view === 'months' ? (
          <CalendarMonthPicker
            displayMonth={displayMonth}
            startMonth={captionDefaults.startMonth}
            endMonth={captionDefaults.endMonth}
            onSelectMonth={(month) => {
              setDisplayMonth(month);
              setView('days');
            }}
            onOpenYears={() => setView('years')}
            onYearChange={(year) => {
              setDisplayMonth(new Date(year, displayMonth.getMonth(), 1));
            }}
          />
        ) : (
          <DayPicker
            showOutsideDays={showOutsideDays}
            fixedWeeks={fixedWeeks}
            animate={shouldAnimate}
            classNames={mergedClassNames}
            captionLayout={captionDefaults.captionLayout}
            navLayout={captionDefaults.navLayout}
            startMonth={captionDefaults.startMonth}
            endMonth={captionDefaults.endMonth}
            defaultMonth={defaultMonth}
            {...dayPickerProps}
            components={mergedComponents}
            month={displayMonth}
            onMonthChange={setDisplayMonth}
            formatters={{
              formatMonthDropdown: (month) => month.toLocaleString('default', { month: 'short' }),
              ...formatters,
            }}
          />
        )}
      </div>
    );
  },
);

Calendar.displayName = 'Calendar';
