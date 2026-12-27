import * as React from 'react';

export type TextareaSize = 'sm' | 'md' | 'lg' | 'xl';

export interface TextareaContextValue {
  size?: TextareaSize;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isFocused?: boolean;
}

export interface TextareaProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: TextareaSize;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isFocused?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export interface TextareaInputProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string;
}
