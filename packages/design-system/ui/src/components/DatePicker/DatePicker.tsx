'use client';

import * as React from 'react';
import { cn } from '@timmbr/utils';
import { AlertCircle, Calendar as CalendarIcon, Info, X } from '@timmbr/icons';
import { useGlobalAnimation } from '../../providers';
import { resolveMotion } from '../../types/motion';
import { Popover, PopoverContent, PopoverTrigger } from '../Popover';
import { inputWrapperVariants } from '../Input/Input.styles';
import { Calendar } from '../Calendar';
import {
  clearSelection,
  formatSelectionLabel,
  hasSelection,
  shouldCloseOnSelect,
  type DatePickerMode,
} from './DatePicker.helpers';
import { datePickerValueVariants } from './DatePicker.styles';
import type { DatePickerProps } from './DatePicker.types';

export const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>((props, ref) => {
  const {
    label,
    ariaLabel,
    id: customId,
    placeholder = 'Pick a date',
    helperText,
    error,
    className,
    containerClassName,
    style,
    motion,
    disabled,
    clearable,
    dateFormat,
    open: openProp,
    onOpenChange,
    modal = false,
    popoverAlign = 'start',
    popoverSide,
    calendarProps,
    variant,
    size,
    selected,
    onSelect,
    mode: modeProp,
    numberOfMonths,
    defaultMonth,
    startMonth,
    endMonth,
    hidden,
    captionLayout,
    navLayout,
    ...calendarRest
  } = props;

  const mode: DatePickerMode = modeProp ?? 'single';
  const generatedId = React.useId();
  const triggerId = customId ?? generatedId;
  const isError = Boolean(error);
  const errorMessage = typeof error === 'string' ? error : undefined;

  const globalMotion = useGlobalAnimation();
  const { shouldAnimate, motionClass } = resolveMotion(motion, globalMotion);

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = openProp ?? uncontrolledOpen;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [onOpenChange, openProp],
  );

  const displayValue = formatSelectionLabel(mode, selected, dateFormat);
  const isEmpty = !hasSelection(mode, selected);

  const resolvedNumberOfMonths = numberOfMonths ?? (mode === 'range' ? 2 : 1);

  const handleSelect = React.useCallback(
    (value: Date | Date[] | import('@daypicker/react').DateRange | undefined) => {
      if (mode === 'single') {
        (onSelect as ((date: Date | undefined) => void) | undefined)?.(value as Date | undefined);
      } else if (mode === 'multiple') {
        (onSelect as ((dates: Date[] | undefined) => void) | undefined)?.(
          value as Date[] | undefined,
        );
      } else {
        (
          onSelect as
            ((range: import('@daypicker/react').DateRange | undefined) => void) | undefined
        )?.(value as import('@daypicker/react').DateRange | undefined);
      }

      if (shouldCloseOnSelect(mode, value)) {
        setOpen(false);
      }
    },
    [mode, onSelect, setOpen],
  );

  const handleClear = React.useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const cleared = clearSelection(mode);
      handleSelect(cleared);
    },
    [handleSelect, mode],
  );

  const required = 'required' in props ? props.required : undefined;

  const calendarModeProps =
    mode === 'multiple'
      ? {
          mode: 'multiple' as const,
          selected: selected as Date[] | undefined,
          onSelect: handleSelect,
          required,
          min: props.mode === 'multiple' ? props.min : undefined,
          max: props.mode === 'multiple' ? props.max : undefined,
        }
      : mode === 'range'
        ? {
            mode: 'range' as const,
            selected: selected as import('@daypicker/react').DateRange | undefined,
            onSelect: handleSelect,
            required,
            min: props.mode === 'range' ? props.min : undefined,
            max: props.mode === 'range' ? props.max : undefined,
          }
        : {
            mode: 'single' as const,
            selected: selected as Date | undefined,
            onSelect: handleSelect,
            required,
          };

  return (
    <div className={cn('flex w-full flex-col gap-1.5 font-sans', containerClassName)} style={style}>
      {label && (
        <label
          htmlFor={triggerId}
          className="text-body-3 font-semibold tracking-wide text-foreground select-none"
        >
          {label}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen} modal={modal}>
        <PopoverTrigger asChild disabled={disabled}>
          <button
            ref={ref}
            type="button"
            id={triggerId}
            aria-label={ariaLabel ?? (label ? undefined : placeholder)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-invalid={isError ? 'true' : undefined}
            disabled={disabled}
            data-slot="datepicker-trigger"
            className={cn(
              inputWrapperVariants({
                variant,
                size,
                isError,
                isDisabled: disabled,
              }),
              'justify-between gap-2 text-left cursor-pointer select-none',
              'focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary',
              !shouldAnimate && 'transition-none',
              motionClass,
              className,
            )}
          >
            <span
              className={datePickerValueVariants({
                empty: isEmpty,
              })}
            >
              {isEmpty ? placeholder : displayValue}
            </span>

            <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
              {clearable && !isEmpty && !disabled ? (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="Clear date"
                  className="inline-flex rounded-[2px] p-0.5 transition-colors hover:bg-grey-100 hover:text-foreground dark:hover:bg-grey-800"
                  onClick={handleClear}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleClear(event as unknown as React.MouseEvent);
                    }
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                </span>
              ) : null}
              <CalendarIcon className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent
          align={popoverAlign}
          side={popoverSide}
          motion={motion}
          className="w-auto min-w-[17.5rem] max-w-[calc(100vw-2rem)] border border-grey-200 p-3 dark:border-grey-700"
        >
          <Calendar
            {...calendarRest}
            startMonth={startMonth}
            endMonth={endMonth}
            hidden={hidden}
            captionLayout={captionLayout}
            navLayout={navLayout}
            {...calendarModeProps}
            {...calendarProps}
            motion={motion}
            numberOfMonths={calendarProps?.numberOfMonths ?? resolvedNumberOfMonths}
            defaultMonth={calendarProps?.defaultMonth ?? defaultMonth}
            className={cn('shadow-none', calendarProps?.className)}
          />
        </PopoverContent>
      </Popover>

      {errorMessage ? (
        <p className="flex items-center gap-1 text-body-3 text-destructive" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {errorMessage}
        </p>
      ) : helperText ? (
        <p className="flex items-center gap-1 text-body-3 text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0 opacity-70" />
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

DatePicker.displayName = 'DatePicker';
