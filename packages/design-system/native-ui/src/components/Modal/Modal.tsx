import * as React from 'react';
import {
  modalStyle,
  modalBackdropStyle,
  modalContentStyle,
  modalHeaderStyle,
  modalCloseButtonStyle,
  modalBodyStyle,
  modalFooterStyle,
} from './Modal.styles';
import type {
  ModalProps,
  ModalBackdropProps,
  ModalContentProps,
  ModalHeaderProps,
  ModalCloseButtonProps,
  ModalBodyProps,
  ModalFooterProps,
  ModalContextValue,
} from './Modal.types';
import { cn } from '@timmbr/utils';

const ModalContext = React.createContext<ModalContextValue>({
  isOpen: false,
  size: 'md',
});

export const useModalContext = () => React.useContext(ModalContext);

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(
  ({ isOpen = false, onClose, size = 'md', className, children, ...props }, ref) => {
    if (!isOpen) return null;

    return (
      <ModalContext.Provider value={{ isOpen, onClose, size }}>
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          className={cn(modalStyle(), className)}
          {...props}
        >
          {children}
        </div>
      </ModalContext.Provider>
    );
  },
);

Modal.displayName = 'Modal';

export const ModalBackdrop = React.forwardRef<HTMLDivElement, ModalBackdropProps>(
  ({ className, onClick, ...props }, ref) => {
    const { onClose } = useModalContext();
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onClose?.();
      onClick?.(e);
    };

    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(modalBackdropStyle(), className)}
        onClick={handleClick}
        {...props}
      />
    );
  },
);

ModalBackdrop.displayName = 'ModalBackdrop';

export const ModalContent = React.forwardRef<HTMLDivElement, ModalContentProps>(
  ({ className, children, ...props }, ref) => {
    const { size } = useModalContext();
    return (
      <div ref={ref} className={cn(modalContentStyle({ size }), className)} {...props}>
        {children}
      </div>
    );
  },
);

ModalContent.displayName = 'ModalContent';

export const ModalHeader = React.forwardRef<HTMLDivElement, ModalHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(modalHeaderStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

ModalHeader.displayName = 'ModalHeader';

export const ModalCloseButton = React.forwardRef<HTMLButtonElement, ModalCloseButtonProps>(
  ({ className, children, onClick, ...props }, ref) => {
    const { onClose } = useModalContext();
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClose?.();
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        aria-label="Close"
        className={cn(modalCloseButtonStyle(), className)}
        onClick={handleClick}
        {...props}
      >
        {children || '✕'}
      </button>
    );
  },
);

ModalCloseButton.displayName = 'ModalCloseButton';

export const ModalBody = React.forwardRef<HTMLDivElement, ModalBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(modalBodyStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

ModalBody.displayName = 'ModalBody';

export const ModalFooter = React.forwardRef<HTMLDivElement, ModalFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(modalFooterStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

ModalFooter.displayName = 'ModalFooter';
