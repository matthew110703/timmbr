import * as React from 'react';

export interface ActionsheetContextValue {
  isOpen: boolean;
  onClose?: () => void;
}

export interface ActionsheetProps extends React.HTMLAttributes<HTMLDivElement> {
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export interface ActionsheetBackdropProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export interface ActionsheetContentProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ActionsheetDragIndicatorWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ActionsheetDragIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export interface ActionsheetItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onPress?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children?: React.ReactNode;
}

export interface ActionsheetItemTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ActionsheetIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: React.ElementType;
  className?: string;
}
