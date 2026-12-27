import * as React from 'react';

export type CardSize = 'sm' | 'md' | 'lg';
export type CardVariant = 'elevated' | 'outline' | 'ghost';

export interface CardContextValue {
  size?: CardSize;
  variant?: CardVariant;
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: CardSize;
  variant?: CardVariant;
  className?: string;
  children?: React.ReactNode;
}

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}
