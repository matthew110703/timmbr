import * as React from 'react';

export type BadgeAction =
  | 'error'
  | 'warning'
  | 'success'
  | 'info'
  | 'muted'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type BadgeVariant = 'solid' | 'outline' | 'subtle';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeContextValue {
  action?: BadgeAction;
  variant?: BadgeVariant;
  size?: BadgeSize;
}

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  action?: BadgeAction;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
  children?: React.ReactNode;
}

export interface BadgeTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface BadgeIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: React.ElementType;
  className?: string;
}
