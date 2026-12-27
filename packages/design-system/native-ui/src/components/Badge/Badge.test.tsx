import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Badge, BadgeText } from './Badge';

describe('Badge', () => {
  it('renders default badge cleanly', () => {
    render(
      <Badge data-testid="badge">
        <BadgeText>Active</BadgeText>
      </Badge>,
    );
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('inline-flex', 'rounded-full');
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders order lifecycle statuses correctly', () => {
    const { rerender } = render(
      <Badge action="CONFIRMED" data-testid="status-badge">
        <BadgeText>CONFIRMED</BadgeText>
      </Badge>,
    );
    expect(screen.getByTestId('status-badge')).toHaveClass('bg-primary/15', 'text-primary');

    rerender(
      <Badge action="PROCESSING" data-testid="status-badge">
        <BadgeText>PROCESSING</BadgeText>
      </Badge>,
    );
    expect(screen.getByTestId('status-badge')).toHaveClass('bg-warning/15', 'text-warning');

    rerender(
      <Badge action="SHIPPED" data-testid="status-badge">
        <BadgeText>SHIPPED</BadgeText>
      </Badge>,
    );
    expect(screen.getByTestId('status-badge')).toHaveClass('bg-info/15', 'text-info');

    rerender(
      <Badge action="DELIVERED" data-testid="status-badge">
        <BadgeText>DELIVERED</BadgeText>
      </Badge>,
    );
    expect(screen.getByTestId('status-badge')).toHaveClass('bg-success/15', 'text-success');

    rerender(
      <Badge action="CANCELLED" data-testid="status-badge">
        <BadgeText>CANCELLED</BadgeText>
      </Badge>,
    );
    expect(screen.getByTestId('status-badge')).toHaveClass('bg-destructive/15', 'text-destructive');
  });
});
