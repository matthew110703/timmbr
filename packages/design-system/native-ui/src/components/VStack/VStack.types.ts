import * as React from 'react';

export type VStackSpace = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

export interface VStackProps extends React.HTMLAttributes<HTMLDivElement> {
  space?: VStackSpace;
  reversed?: boolean;
  className?: string;
  children?: React.ReactNode;
}
