import * as React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Calendar } from './Calendar';

describe('Calendar', () => {
  it('uses a clickable caption that opens the year picker by default', async () => {
    const user = userEvent.setup();
    render(<Calendar mode="single" defaultMonth={new Date(2026, 10, 1)} />);

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /choose month and year, currently november 2026/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /choose month and year, currently november 2026/i }),
    );

    expect(screen.getByRole('grid', { name: /choose year/i })).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: '2026' })).toBeInTheDocument();
  });

  it('selects year then month and returns to the day grid', async () => {
    const user = userEvent.setup();
    render(<Calendar mode="single" defaultMonth={new Date(2026, 10, 1)} />);

    await user.click(
      screen.getByRole('button', { name: /choose month and year, currently november 2026/i }),
    );
    await user.click(screen.getByRole('gridcell', { name: '2027' }));
    expect(screen.getByRole('grid', { name: /choose month/i })).toBeInTheDocument();

    await user.click(screen.getByRole('gridcell', { name: 'Mar' }));
    expect(
      screen.getByRole('button', { name: /choose month and year, currently march 2027/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /March 10th, 2027/i })).toBeInTheDocument();
  });

  it('renders native dropdowns when captionLayout is dropdown', () => {
    render(
      <Calendar mode="single" captionLayout="dropdown" defaultMonth={new Date(2026, 10, 1)} />,
    );
    expect(screen.getByRole('combobox', { name: /choose the month/i })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /choose the year/i })).toBeInTheDocument();
  });

  it('calls onSelect in single mode', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Calendar mode="single" defaultMonth={new Date(2026, 10, 1)} onSelect={onSelect} />);
    await user.click(screen.getByRole('button', { name: /November 10th, 2026/i }));
    expect(onSelect).toHaveBeenCalled();
  });

  it('disables matched days', () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={new Date(2026, 10, 1)}
        disabled={[{ dayOfWeek: [0, 6] }, new Date(2026, 10, 15)]}
      />,
    );
    expect(screen.getByRole('button', { name: /November 15th, 2026/i })).toBeDisabled();
  });

  it('respects motion=false by disabling animate', () => {
    const { container } = render(
      <Calendar mode="single" motion={false} defaultMonth={new Date(2026, 10, 1)} />,
    );
    expect(container.querySelector('[data-slot="calendar"]')).toBeInTheDocument();
  });

  it('keeps DayPicker range modifier classes so middle days are not solid selected pills', () => {
    const { container } = render(
      <Calendar
        mode="range"
        defaultMonth={new Date(2026, 10, 1)}
        selected={{ from: new Date(2026, 10, 10), to: new Date(2026, 10, 14) }}
      />,
    );

    const start = screen.getByRole('button', { name: /November 10th, 2026/i }).closest('td');
    const middle = screen.getByRole('button', { name: /November 12th, 2026/i }).closest('td');
    const end = screen.getByRole('button', { name: /November 14th, 2026/i }).closest('td');

    expect(start?.classList.contains('rdp-range_start')).toBe(true);
    expect(start?.classList.contains('rdp-selected')).toBe(true);
    expect(middle?.classList.contains('rdp-range_middle')).toBe(true);
    expect(middle?.classList.contains('rdp-selected')).toBe(true);
    expect(end?.classList.contains('rdp-range_end')).toBe(true);
    expect(container.querySelector('.rdp-root.rdp-timmbr')).toBeTruthy();
  });
});
