import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Switch } from './Switch';

describe('Switch', () => {
  it('toggles value and fires onValueChange', () => {
    const onValueChange = vi.fn();
    render(<Switch onValueChange={onValueChange} aria-label="Toggle notifications" />);
    const el = screen.getByRole('switch');
    expect(el).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(el);
    expect(onValueChange).toHaveBeenCalledWith(true);
    expect(el).toHaveAttribute('aria-checked', 'true');
  });

  it('prevents interaction when disabled', () => {
    const onValueChange = vi.fn();
    render(<Switch isDisabled onValueChange={onValueChange} aria-label="Disabled" />);
    const el = screen.getByRole('switch');
    expect(el).toBeDisabled();
    fireEvent.click(el);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
