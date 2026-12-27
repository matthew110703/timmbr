import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Heading } from './Heading';

describe('Heading', () => {
  it('renders default heading with correct classes and h5 tag', () => {
    render(<Heading>Crafted Timber</Heading>);
    const el = screen.getByText('Crafted Timber');
    expect(el.tagName.toLowerCase()).toBe('h5');
    expect(el).toHaveClass('font-display', 'text-2xl');
  });

  it('renders customized size and tag', () => {
    render(
      <Heading size="5xl" as="h1" data-testid="title">
        Grand Title
      </Heading>,
    );
    const el = screen.getByTestId('title');
    expect(el.tagName.toLowerCase()).toBe('h1');
    expect(el).toHaveClass('text-7xl');
  });
});
