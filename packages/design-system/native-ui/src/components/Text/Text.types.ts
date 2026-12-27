import * as React from 'react';

export type TextSize =
  '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';

export interface TextProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: TextSize;
  sub?: boolean;
  highlight?: boolean;
  className?: string;
  children?: React.ReactNode;
  as?: React.ElementType;
}
