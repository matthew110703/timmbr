import '@testing-library/jest-dom/vitest';
import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RatingInput } from './RatingInput';

function Controlled({ onChange }: { onChange?: (value: number) => void }) {
  const [value, setValue] = React.useState(0);
  return (
    <RatingInput
      aria-label="Your rating"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

describe('RatingInput', () => {
  it('exposes a labelled radio group with one checked star', () => {
    render(<RatingInput aria-label="Your rating" value={3} onChange={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'Your rating' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(5);
    expect(screen.getByRole('radio', { name: '3 stars' })).toHaveAttribute('aria-checked', 'true');
    expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
  });

  it('keeps a single tab stop and moves with arrow keys', () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const first = screen.getByRole('radio', { name: '1 star' });
    expect(screen.getAllByRole('radio').filter((r) => r.tabIndex === 0)).toEqual([first]);

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    const second = screen.getByRole('radio', { name: '2 stars' });
    expect(second).toHaveFocus();
    expect(second.tabIndex).toBe(0);

    fireEvent.keyDown(second, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(5);
    fireEvent.keyDown(screen.getByRole('radio', { name: '5 stars' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  it('uses custom labels as accessible names and visible text', () => {
    render(
      <RatingInput
        aria-label="Rating"
        value={4}
        onChange={() => {}}
        labels={['Poor', 'Fair', 'Good', 'Very good', 'Excellent']}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Very good' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText('Very good', { selector: 'span' })).toBeInTheDocument();
  });

  it('selects on click', () => {
    const onChange = vi.fn();
    render(<RatingInput aria-label="Rating" value={0} onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
});
