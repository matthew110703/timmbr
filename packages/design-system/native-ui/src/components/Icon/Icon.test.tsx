import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Icon } from './Icon';

describe('Icon', () => {
  it('renders icon with img role', () => {
    render(
      <Icon data-testid="icon">
        <span>★</span>
      </Icon>,
    );
    const el = screen.getByTestId('icon');
    expect(el).toHaveAttribute('role', 'img');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveClass('inline-flex', 'size-5');
  });

  it('supports custom numeric size and color', () => {
    render(<Icon size={32} color="#C0643A" data-testid="icon" />);
    const el = screen.getByTestId('icon');
    expect(el).toHaveStyle({ width: '32px', height: '32px', color: '#C0643A' });
  });
});
