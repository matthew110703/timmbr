import { cva, type VariantProps } from 'class-variance-authority';

export const calendarRootVariants = cva('inline-block font-sans text-foreground', {
  variants: {
    size: {
      default: '',
      compact: 'text-body-3',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export type CalendarVariants = VariantProps<typeof calendarRootVariants>;
export type CalendarSize = NonNullable<CalendarVariants['size']>;
