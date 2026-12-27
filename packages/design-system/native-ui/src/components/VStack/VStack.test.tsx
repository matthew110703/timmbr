import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { VStack } from './VStack';

describe('VStack', () => {
  it('renders children with default classes', () => {
    render(
      <VStack data-testid="vstack">
        <div>Item 1</div>
        <div>Item 2</div>
      </VStack>,
    );
    const el = screen.getByTestId('vstack');
    expect(el).toHaveClass('flex', 'flex-col', 'gap-0');
  });

  it('applies space variant correctly', () => {
    render(
      <VStack space="md" data-testid="vstack">
        <div>Item 1</div>
      </VStack>,
    );
    expect(screen.getByTestId('vstack')).toHaveClass('gap-3');
  });

  it('supports reversed prop', () => {
    render(
      <VStack reversed data-testid="vstack">
        <div>Item 1</div>
      </VStack>,
    );
    expect(screen.getByTestId('vstack')).toHaveClass('flex-col-reverse');
  });
});
