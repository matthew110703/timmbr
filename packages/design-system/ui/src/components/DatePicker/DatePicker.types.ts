import type * as React from 'react';
import type { DateRange } from '@daypicker/react';
import type { InputVariants } from '../Input/Input.styles';
import type { MotionProp } from '../../types/motion';
import type {
  CalendarProps,
  CalendarMultipleProps,
  CalendarRangeProps,
  CalendarSingleProps,
  CaptionLayout,
  NavLayout,
} from '../Calendar/Calendar.types';

type PopoverAlign = 'start' | 'center' | 'end';
type PopoverSide = 'top' | 'right' | 'bottom' | 'left';

type DatePickerFieldProps = Pick<InputVariants, 'variant' | 'size'> & {
  label?: string;
  ariaLabel?: string;
  id?: string;
  placeholder?: string;
  /** Supporting text below the field when there is no error. */
  helperText?: string;
  /** Field-level error. String message or boolean invalid state. */
  error?: string | boolean;
  className?: string;
  containerClassName?: string;
  style?: React.CSSProperties;
  motion?: MotionProp;
  /**
   * Disables the trigger. Calendar day matchers use `calendarProps.disabled`
   * (same DayPicker `disabled` matchers as Calendar).
   */
  disabled?: boolean;
  clearable?: boolean;
  dateFormat?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  popoverAlign?: PopoverAlign;
  popoverSide?: PopoverSide;
  /**
   * Extra Calendar props. Use `calendarProps.disabled` / `hidden` for day
   * matchers so they do not collide with field `disabled`.
   */
  calendarProps?: Omit<CalendarProps, 'selected' | 'onSelect' | 'mode' | 'motion'>;
  /** Caption chrome. Defaults to Calendar's `'label'` (in-popover month/year). */
  captionLayout?: CaptionLayout;
  /** Nav button placement. Defaults to `'around'` via Calendar. */
  navLayout?: NavLayout;
  /** Earliest navigable month. */
  startMonth?: Date;
  /** Latest navigable month. */
  endMonth?: Date;
  /** Day matchers that hide days from the grid. */
  hidden?: CalendarSingleProps['hidden'];
};

type CalendarFieldOmit = keyof DatePickerFieldProps | 'motion' | 'disabled';

export type DatePickerSingleProps = DatePickerFieldProps &
  Omit<CalendarSingleProps, CalendarFieldOmit> & {
    mode?: 'single';
    selected?: Date;
    onSelect?: (date: Date | undefined) => void;
  };

export type DatePickerMultipleProps = DatePickerFieldProps &
  Omit<CalendarMultipleProps, CalendarFieldOmit> & {
    mode: 'multiple';
    selected?: Date[];
    onSelect?: (dates: Date[] | undefined) => void;
  };

export type DatePickerRangeProps = DatePickerFieldProps &
  Omit<CalendarRangeProps, CalendarFieldOmit> & {
    mode: 'range';
    selected?: DateRange;
    onSelect?: (range: DateRange | undefined) => void;
  };

export type DatePickerProps =
  DatePickerSingleProps | DatePickerMultipleProps | DatePickerRangeProps;
