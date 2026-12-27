import * as React from 'react';

export type InputSize = 'sm' | 'md' | 'lg' | 'xl';
export type InputVariant = 'outline' | 'underlined' | 'rounded';

export interface InputContextValue {
  size?: InputSize;
  variant?: InputVariant;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isFocused?: boolean;
}

export interface InputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  size?: InputSize;
  variant?: InputVariant;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isFocused?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export interface InputFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  className?: string;
}

export interface InputSlotProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
  onPress?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export interface InputIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: React.ElementType;
  className?: string;
}
