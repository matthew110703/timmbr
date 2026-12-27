import * as React from 'react';

export interface BoxProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
  onPress?: (event: React.MouseEvent<HTMLDivElement>) => void;
  as?: React.ElementType;
}
