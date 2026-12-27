import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DatePicker } from './DatePicker';

describe('DatePicker', () => {
  it('renders label and placeholder', () => {
    render(
      <DatePicker
        label="Ship date"
        placeholder="Choose date"
        defaultMonth={new Date(2026, 10, 1)}
      />,
    );
    expect(screen.getByText('Ship date')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ship date/i })).toBeInTheDocument();
  });

  it('shows formatted value when selected', () => {
    render(
      <DatePicker
        label="Ship date"
        selected={new Date(2026, 10, 10)}
        defaultMonth={new Date(2026, 10, 1)}
      />,
    );
    expect(screen.getByRole('button')).not.toHaveTextContent('Pick a date');
  });

  it('renders error state', () => {
    render(<DatePicker label="Due" error="Required" defaultMonth={new Date(2026, 10, 1)} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.getByRole('button')).toHaveAttribute('aria-invalid', 'true');
  });

  it('opens with a clickable caption that replaces the grid (no native dropdowns)', () => {
    render(
      <DatePicker
        label="Ship date"
        open
        motion={false}
        defaultMonth={new Date(2026, 10, 1)}
        startMonth={new Date(2020, 0, 1)}
        endMonth={new Date(2030, 11, 31)}
      />,
    );

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /choose month and year, currently november 2026/i }),
    ).toBeInTheDocument();
  });

  it('forwards disabled day matchers to Calendar', () => {
    render(
      <DatePicker
        label="Ship date"
        open
        motion={false}
        defaultMonth={new Date(2026, 10, 1)}
        startMonth={new Date(2026, 0, 1)}
        endMonth={new Date(2026, 11, 31)}
        calendarProps={{
          disabled: [{ dayOfWeek: [0, 6] }, new Date(2026, 10, 15)],
        }}
      />,
    );

    const dayBtn = screen.getByRole('button', { name: /November 15th, 2026/i });
    expect(dayBtn).toBeDisabled();
  });

  it('forwards startMonth and endMonth bounds into the year picker', () => {
    render(
      <DatePicker
        label="Ship date"
        open
        motion={false}
        defaultMonth={new Date(2026, 10, 1)}
        startMonth={new Date(2026, 0, 1)}
        endMonth={new Date(2026, 11, 31)}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: /choose month and year, currently november 2026/i }),
    );

    expect(screen.getByRole('gridcell', { name: '2026' })).toBeEnabled();
    expect(screen.getByRole('gridcell', { name: '2025' })).toBeDisabled();
    expect(screen.getByRole('gridcell', { name: '2027' })).toBeDisabled();
  });

  it('calls onSelect when clear is used', () => {
    const onSelect = vi.fn();
    render(
      <DatePicker
        clearable
        selected={new Date(2026, 10, 10)}
        onSelect={onSelect}
        defaultMonth={new Date(2026, 10, 1)}
      />,
    );
    fireEvent.click(screen.getByLabelText('Clear date'));
    expect(onSelect).toHaveBeenCalledWith(undefined);
  });
});
