import '@testing-library/jest-dom/vitest';
import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RatingDistribution } from './RatingDistribution';

const rows = [
  { stars: 1, count: 5 },
  { stars: 5, count: 15 },
  { stars: 3, count: 0 },
];

describe('RatingDistribution', () => {
  it('lists rows highest first with counts and percentages', () => {
    render(<RatingDistribution rows={rows} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((i) => i.getAttribute('aria-label'))).toEqual([
      '5 stars, 15 reviews (75%)',
      '3 stars, 0 reviews (0%)',
      '1 star, 5 reviews (25%)',
    ]);
  });

  it('toggles a single star filter', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<RatingDistribution rows={rows} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^5 stars/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(5);

    rerender(<RatingDistribution rows={rows} value={5} onValueChange={onValueChange} />);
    const five = screen.getByRole('button', { name: /^5 stars/ });
    expect(five).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(five);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it('disables empty levels', () => {
    render(<RatingDistribution rows={rows} onValueChange={() => {}} />);
    expect(screen.getByRole('button', { name: /^3 stars/ })).toBeDisabled();
  });
});
