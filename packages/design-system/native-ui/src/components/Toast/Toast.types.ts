import * as React from 'react';

export type ToastAction = 'error' | 'warning' | 'success' | 'info' | 'muted';
export type ToastVariant = 'solid' | 'outline';

export interface ToastContextValue {
  action?: ToastAction;
  variant?: ToastVariant;
}

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  action?: ToastAction;
  variant?: ToastVariant;
  className?: string;
  children?: React.ReactNode;
}

export interface ToastTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ToastDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  className?: string;
  children?: React.ReactNode;
}
