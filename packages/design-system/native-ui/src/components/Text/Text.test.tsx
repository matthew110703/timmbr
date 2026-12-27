import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Text } from './Text';

describe('Text', () => {
  it('renders default text with base classes', () => {
    render(<Text>Timmbr Typography</Text>);
    const el = screen.getByText('Timmbr Typography');
    expect(el).toHaveClass('text-foreground', 'font-sans', 'text-base');
  });

  it('renders sizes correctly', () => {
    render(
      <Text size="xs" data-testid="text-xs">
        Small
      </Text>,
    );
    expect(screen.getByTestId('text-xs')).toHaveClass('text-xs');
  });

  it('supports sub variant for muted text', () => {
    render(
      <Text sub data-testid="text-sub">
        Subtext
      </Text>,
    );
    expect(screen.getByTestId('text-sub')).toHaveClass('text-muted-foreground');
  });
});
