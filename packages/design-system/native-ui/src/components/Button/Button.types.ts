import * as React from 'react';

export type ButtonAction = 'primary' | 'secondary' | 'positive' | 'negative' | 'default';
export type ButtonVariant = 'solid' | 'outline' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonContextValue {
  action?: ButtonAction;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isDisabled?: boolean;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  action?: ButtonAction;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isDisabled?: boolean;
  isLoading?: boolean;
  onPress?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children?: React.ReactNode;
}

export interface ButtonTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ButtonIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: React.ElementType;
  className?: string;
  size?: number | string;
}

export interface ButtonSpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  color?: string;
}

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  space?: 'xs' | 'sm' | 'md' | 'lg';
  isAttached?: boolean;
  reversed?: boolean;
  className?: string;
  children?: React.ReactNode;
}
