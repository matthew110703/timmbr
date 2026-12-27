import * as React from 'react';
import {
  actionsheetStyle,
  actionsheetBackdropStyle,
  actionsheetContentStyle,
  actionsheetDragIndicatorWrapperStyle,
  actionsheetDragIndicatorStyle,
  actionsheetItemStyle,
  actionsheetItemTextStyle,
} from './Actionsheet.styles';
import type {
  ActionsheetProps,
  ActionsheetBackdropProps,
  ActionsheetContentProps,
  ActionsheetDragIndicatorWrapperProps,
  ActionsheetDragIndicatorProps,
  ActionsheetItemProps,
  ActionsheetItemTextProps,
  ActionsheetIconProps,
  ActionsheetContextValue,
} from './Actionsheet.types';
import { cn } from '@timmbr/utils';

const ActionsheetContext = React.createContext<ActionsheetContextValue>({
  isOpen: false,
});

export const useActionsheetContext = () => React.useContext(ActionsheetContext);

export const Actionsheet = React.forwardRef<HTMLDivElement, ActionsheetProps>(
  ({ isOpen = false, onClose, className, children, ...props }, ref) => {
    if (!isOpen) return null;

    return (
      <ActionsheetContext.Provider value={{ isOpen, onClose }}>
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          className={cn(actionsheetStyle(), className)}
          {...props}
        >
          {children}
        </div>
      </ActionsheetContext.Provider>
    );
  },
);

Actionsheet.displayName = 'Actionsheet';

export const ActionsheetBackdrop = React.forwardRef<HTMLDivElement, ActionsheetBackdropProps>(
  ({ className, onClick, ...props }, ref) => {
    const { onClose } = useActionsheetContext();
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onClose?.();
      onClick?.(e);
    };

    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(actionsheetBackdropStyle(), className)}
        onClick={handleClick}
        {...props}
      />
    );
  },
);

ActionsheetBackdrop.displayName = 'ActionsheetBackdrop';

export const ActionsheetContent = React.forwardRef<HTMLDivElement, ActionsheetContentProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-slot="actionsheet-content"
        className={cn(actionsheetContentStyle(), className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

ActionsheetContent.displayName = 'ActionsheetContent';

export const ActionsheetDragIndicatorWrapper = React.forwardRef<
  HTMLDivElement,
  ActionsheetDragIndicatorWrapperProps
>(({ className, children, ...props }, ref) => {
  return (
    <div ref={ref} className={cn(actionsheetDragIndicatorWrapperStyle(), className)} {...props}>
      {children}
    </div>
  );
});

ActionsheetDragIndicatorWrapper.displayName = 'ActionsheetDragIndicatorWrapper';

export const ActionsheetDragIndicator = React.forwardRef<
  HTMLDivElement,
  ActionsheetDragIndicatorProps
>(({ className, ...props }, ref) => {
  return <div ref={ref} className={cn(actionsheetDragIndicatorStyle(), className)} {...props} />;
});

ActionsheetDragIndicator.displayName = 'ActionsheetDragIndicator';

export const ActionsheetItem = React.forwardRef<HTMLButtonElement, ActionsheetItemProps>(
  ({ className, children, onPress, onClick, ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onPress?.(e);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        className={cn(actionsheetItemStyle(), className)}
        onClick={handleClick}
        {...props}
      >
        {children}
      </button>
    );
  },
);

ActionsheetItem.displayName = 'ActionsheetItem';

export const ActionsheetItemText = React.forwardRef<HTMLSpanElement, ActionsheetItemTextProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(actionsheetItemTextStyle(), className)} {...props}>
        {children}
      </span>
    );
  },
);

ActionsheetItemText.displayName = 'ActionsheetItemText';

export const ActionsheetIcon = React.forwardRef<HTMLSpanElement, ActionsheetIconProps>(
  ({ as: Component, className, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center shrink-0 size-4 text-muted-foreground',
          className,
        )}
        {...props}
      >
        {Component ? <Component className="size-full" /> : children}
      </span>
    );
  },
);

ActionsheetIcon.displayName = 'ActionsheetIcon';
