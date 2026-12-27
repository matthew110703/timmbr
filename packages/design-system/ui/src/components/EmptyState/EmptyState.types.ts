import type * as React from 'react';
import type { EmptyStateVariants } from './EmptyState.styles';
import type { MotionProp } from '../../types/motion';
import type { HeadingProps } from '../Heading/Heading.types';

export interface EmptyStateProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>, EmptyStateVariants {
  /**
   * Main illustration, icon, or SVG node.
   */
  icon?: React.ReactNode;
  /**
   * Primary title or heading.
   */
  title?: React.ReactNode;
  /**
   * Semantic HTML heading tag for the title.
   * @default 'h3'
   */
  titleAs?: HeadingProps['as'];
  /**
   * Font family for the title heading (when `title` is a string).
   * @default 'display'
   */
  titleFont?: HeadingProps['font'];
  /**
   * Explanatory description copy.
   */
  description?: React.ReactNode;
  /**
   * Primary call to action button or element.
   */
  action?: React.ReactNode;
  /**
   * Secondary action button or link.
   */
  secondaryAction?: React.ReactNode;
  /**
   * Motion transition control.
   */
  motion?: MotionProp;
}
