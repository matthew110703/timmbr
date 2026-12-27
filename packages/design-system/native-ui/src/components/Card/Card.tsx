import * as React from 'react';
import { cardStyle, cardHeaderStyle, cardBodyStyle, cardFooterStyle } from './Card.styles';
import type {
  CardProps,
  CardHeaderProps,
  CardBodyProps,
  CardFooterProps,
  CardContextValue,
} from './Card.types';
import { cn } from '@timmbr/utils';

const CardContext = React.createContext<CardContextValue>({
  size: 'md',
  variant: 'elevated',
});

export const useCardContext = () => React.useContext(CardContext);

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ size = 'md', variant = 'elevated', className, children, ...props }, ref) => {
    const contextValue = React.useMemo<CardContextValue>(
      () => ({ size, variant }),
      [size, variant],
    );

    return (
      <CardContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-size={size}
          data-variant={variant}
          className={cn(cardStyle({ size, variant }), className)}
          {...props}
        >
          {children}
        </div>
      </CardContext.Provider>
    );
  },
);

Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(cardHeaderStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

CardHeader.displayName = 'CardHeader';

export const CardBody = React.forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(cardBodyStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

CardBody.displayName = 'CardBody';

export const CardFooter = React.forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(cardFooterStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

CardFooter.displayName = 'CardFooter';
