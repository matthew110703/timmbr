import * as React from 'react';
import { toastStyle, toastTitleStyle, toastDescriptionStyle } from './Toast.styles';
import type {
  ToastProps,
  ToastTitleProps,
  ToastDescriptionProps,
  ToastContextValue,
} from './Toast.types';
import { cn } from '@timmbr/utils';

const ToastContext = React.createContext<ToastContextValue>({
  action: 'muted',
  variant: 'solid',
});

export const useToastContext = () => React.useContext(ToastContext);

export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ action = 'muted', variant = 'solid', className, children, ...props }, ref) => {
    return (
      <ToastContext.Provider value={{ action, variant }}>
        <div
          ref={ref}
          role="status"
          data-action={action}
          data-variant={variant}
          className={cn(toastStyle({ action, variant }), className)}
          {...props}
        >
          {children}
        </div>
      </ToastContext.Provider>
    );
  },
);

Toast.displayName = 'Toast';

export const ToastTitle = React.forwardRef<HTMLHeadingElement, ToastTitleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <h5 ref={ref} className={cn(toastTitleStyle(), className)} {...props}>
        {children}
      </h5>
    );
  },
);

ToastTitle.displayName = 'ToastTitle';

export const ToastDescription = React.forwardRef<HTMLParagraphElement, ToastDescriptionProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <p ref={ref} className={cn(toastDescriptionStyle(), className)} {...props}>
        {children}
      </p>
    );
  },
);

ToastDescription.displayName = 'ToastDescription';
