import type { ClassNames, CustomComponents, DayPickerProps, DateRange } from '@daypicker/react';
import type { MotionProp } from '../../types/motion';
import type { CalendarVariants } from './Calendar.styles';

/** Caption chrome layout for month/year navigation. */
export type CaptionLayout = NonNullable<DayPickerProps['captionLayout']>;

/** Previous/next button placement relative to the caption. */
export type NavLayout = NonNullable<DayPickerProps['navLayout']>;

type CalendarChromeProps = Omit<
  DayPickerProps,
  'mode' | 'selected' | 'onSelect' | 'required' | 'min' | 'max'
> & {
  motion?: MotionProp;
  classNames?: Partial<ClassNames>;
  components?: Partial<CustomComponents>;
  /**
   * Caption chrome. Defaults to `'label'` with an in-popover month/year picker.
   * Pass `'dropdown'` / `'dropdown-months'` / `'dropdown-years'` for native selects.
   */
  captionLayout?: CaptionLayout;
  /**
   * Nav button placement. Defaults to `'around'`.
   */
  navLayout?: NavLayout;
  /**
   * When `captionLayout` is `'label'` (default), clicking the caption replaces
   * the day grid with year → month pickers inside the same surface.
   * Defaults to `true` for label captions; ignored for dropdown captions.
   */
  captionPicker?: boolean;
  /**
   * Earliest navigable month. When both `startMonth` and `endMonth` are omitted,
   * defaults to Jan 1 of (currentYear - 100).
   */
  startMonth?: Date;
  /**
   * Latest navigable month. When both `startMonth` and `endMonth` are omitted,
   * defaults to Dec 31 of (currentYear + 10).
   */
  endMonth?: Date;
  /**
   * Day matchers that disable interaction (dates, ranges, day-of-week, etc.).
   * @see https://daypicker.dev/docs/selection-modes#disabled
   */
  disabled?: DayPickerProps['disabled'];
  /**
   * Day matchers that hide days from the grid.
   * @see https://daypicker.dev/docs/selection-modes#hidden
   */
  hidden?: DayPickerProps['hidden'];
} & CalendarVariants;

export type CalendarSingleProps = CalendarChromeProps & {
  mode?: 'single';
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
  /** Require a selected date (DayPicker single-mode required). */
  required?: boolean;
};

export type CalendarMultipleProps = CalendarChromeProps & {
  mode: 'multiple';
  selected?: Date[];
  onSelect?: (dates: Date[] | undefined) => void;
  /** Minimum number of selected days. */
  min?: number;
  /** Maximum number of selected days. */
  max?: number;
  required?: boolean;
};

export type CalendarRangeProps = CalendarChromeProps & {
  mode: 'range';
  selected?: DateRange;
  onSelect?: (range: DateRange | undefined) => void;
  /** Minimum number of days in the range. */
  min?: number;
  /** Maximum number of days in the range. */
  max?: number;
  required?: boolean;
};

export type CalendarUncontrolledProps = CalendarChromeProps & {
  mode?: undefined;
  selected?: undefined;
  onSelect?: undefined;
  required?: undefined;
};

export type CalendarProps =
  CalendarSingleProps | CalendarMultipleProps | CalendarRangeProps | CalendarUncontrolledProps;

export type { DateRange };
