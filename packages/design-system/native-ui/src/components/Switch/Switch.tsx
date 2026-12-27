import * as React from 'react';
import { switchStyle, switchThumbStyle } from './Switch.styles';
import type { SwitchProps } from './Switch.types';
import { cn } from '@timmbr/utils';

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      value: controlledValue,
      defaultValue = false,
      onValueChange,
      size = 'md',
      isDisabled = false,
      disabled,
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const isActuallyDisabled = isDisabled || disabled;
    const [uncontrolledValue, setUncontrolledValue] = React.useState<boolean>(defaultValue);
    const isChecked = controlledValue !== undefined ? controlledValue : uncontrolledValue;

    const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isActuallyDisabled) return;
      const next = !isChecked;
      if (controlledValue === undefined) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={isChecked}
        disabled={isActuallyDisabled}
        aria-disabled={isActuallyDisabled}
        data-state={isChecked ? 'checked' : 'unchecked'}
        className={cn(switchStyle({ size, isChecked, isDisabled: isActuallyDisabled }), className)}
        onClick={handleToggle}
        {...props}
      >
        <span
          data-state={isChecked ? 'checked' : 'unchecked'}
          className={switchThumbStyle({ size, isChecked })}
        />
      </button>
    );
  },
);

Switch.displayName = 'Switch';
