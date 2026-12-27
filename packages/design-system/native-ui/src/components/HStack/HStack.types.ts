import * as React from 'react';

export type HStackSpace = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

export interface HStackProps extends React.HTMLAttributes<HTMLDivElement> {
  space?: HStackSpace;
  reversed?: boolean;
  className?: string;
  children?: React.ReactNode;
}
