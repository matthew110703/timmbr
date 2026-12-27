import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  it('renders spinner with role status and loading label', () => {
    render(<Spinner />);
    const el = screen.getByRole('status');
    expect(el).toHaveAttribute('aria-label', 'Loading');
    expect(el).toHaveClass('animate-spin', 'text-primary');
  });

  it('applies custom size variant', () => {
    render(<Spinner size="lg" data-testid="spinner-lg" />);
    expect(screen.getByTestId('spinner-lg')).toHaveClass('size-8');
  });
});
