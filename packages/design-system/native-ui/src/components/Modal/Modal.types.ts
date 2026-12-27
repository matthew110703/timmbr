import * as React from 'react';

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'full';

export interface ModalContextValue {
  isOpen: boolean;
  onClose?: () => void;
  size?: ModalSize;
}

export interface ModalProps extends React.HTMLAttributes<HTMLDivElement> {
  isOpen?: boolean;
  onClose?: () => void;
  size?: ModalSize;
  className?: string;
  children?: React.ReactNode;
}

export interface ModalBackdropProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export interface ModalContentProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ModalCloseButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ModalBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}

export interface ModalFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
}
