import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { HStack } from './HStack';

describe('HStack', () => {
  it('renders children with default classes', () => {
    render(
      <HStack data-testid="hstack">
        <div>Item 1</div>
        <div>Item 2</div>
      </HStack>,
    );
    const el = screen.getByTestId('hstack');
    expect(el).toHaveClass('flex', 'flex-row', 'items-center', 'gap-0');
  });

  it('applies space variant correctly', () => {
    render(
      <HStack space="lg" data-testid="hstack">
        <div>Item 1</div>
      </HStack>,
    );
    expect(screen.getByTestId('hstack')).toHaveClass('gap-4');
  });

  it('supports reversed prop', () => {
    render(
      <HStack reversed data-testid="hstack">
        <div>Item 1</div>
      </HStack>,
    );
    expect(screen.getByTestId('hstack')).toHaveClass('flex-row-reverse');
  });
});
