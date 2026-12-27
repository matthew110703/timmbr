import * as React from 'react';
import {
  tabsStyle,
  tabsListStyle,
  tabsTriggerStyle,
  tabsTriggerTextStyle,
  tabsContentStyle,
} from './Tabs.styles';
import type {
  TabsProps,
  TabsListProps,
  TabsTriggerProps,
  TabsTriggerTextProps,
  TabsContentProps,
  TabsContextValue,
} from './Tabs.types';
import { cn } from '@timmbr/utils';

const TabsContext = React.createContext<TabsContextValue>({
  value: '',
  onValueChange: () => {},
});

export const useTabsContext = () => React.useContext(TabsContext);

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  (
    { value: controlledValue, defaultValue = '', onValueChange, className, children, ...props },
    ref,
  ) => {
    const [uncontrolledValue, setUncontrolledValue] = React.useState<string>(defaultValue);
    const currentValue = controlledValue !== undefined ? controlledValue : uncontrolledValue;

    const handleValueChange = React.useCallback(
      (newValue: string) => {
        if (controlledValue === undefined) {
          setUncontrolledValue(newValue);
        }
        onValueChange?.(newValue);
      },
      [controlledValue, onValueChange],
    );

    const contextValue = React.useMemo<TabsContextValue>(
      () => ({
        value: currentValue,
        onValueChange: handleValueChange,
      }),
      [currentValue, handleValueChange],
    );

    return (
      <TabsContext.Provider value={contextValue}>
        <div ref={ref} className={cn(tabsStyle(), className)} {...props}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  },
);

Tabs.displayName = 'Tabs';

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div ref={ref} role="tablist" className={cn(tabsListStyle(), className)} {...props}>
        {children}
      </div>
    );
  },
);

TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ value, className, children, onClick, ...props }, ref) => {
    const { value: activeValue, onValueChange } = useTabsContext();
    const isActive = activeValue === value;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onValueChange(value);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        aria-selected={isActive}
        data-state={isActive ? 'active' : 'inactive'}
        className={cn(tabsTriggerStyle({ isActive }), className)}
        onClick={handleClick}
        {...props}
      >
        {children}
      </button>
    );
  },
);

TabsTrigger.displayName = 'TabsTrigger';

export const TabsTriggerText = React.forwardRef<HTMLSpanElement, TabsTriggerTextProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(tabsTriggerTextStyle(), className)} {...props}>
        {children}
      </span>
    );
  },
);

TabsTriggerText.displayName = 'TabsTriggerText';

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ value, className, children, ...props }, ref) => {
    const { value: activeValue } = useTabsContext();
    const isActive = activeValue === value;

    if (!isActive) return null;

    return (
      <div
        ref={ref}
        role="tabpanel"
        data-state={isActive ? 'active' : 'inactive'}
        className={cn(tabsContentStyle({ isActive }), className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

TabsContent.displayName = 'TabsContent';
