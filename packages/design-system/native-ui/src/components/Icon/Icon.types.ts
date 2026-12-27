import * as React from 'react';

export type IconSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: React.ElementType;
  size?: IconSize;
  color?: string;
  className?: string;
}
