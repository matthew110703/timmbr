import { cva, type VariantProps } from 'class-variance-authority';

export const ratingInputVariants = cva('inline-flex items-center font-sans', {
  variants: {
    size: {
      md: 'gap-3 [&_svg]:size-6',
      lg: 'gap-4 [&_svg]:size-8',
    },
  },
  defaultVariants: { size: 'lg' },
});

export type RatingInputVariants = VariantProps<typeof ratingInputVariants>;
