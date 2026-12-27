import * as React from 'react';

export interface PressableProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'disabled'
> {
  isDisabled?: boolean;
  disabled?: boolean;
  onPress?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children?: React.ReactNode;
}
