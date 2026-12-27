import * as React from 'react';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface AvatarContextValue {
  size?: AvatarSize;
}

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: AvatarSize;
  className?: string;
  children?: React.ReactNode;
}

export interface AvatarFallbackTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface AvatarImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  className?: string;
}

export interface AvatarBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}
