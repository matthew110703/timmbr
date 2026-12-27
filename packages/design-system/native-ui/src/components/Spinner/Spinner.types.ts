import * as React from 'react';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'small' | 'large';

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize;
  color?: string;
  className?: string;
}
