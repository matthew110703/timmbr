import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Avatar, AvatarFallbackText, AvatarBadge } from './Avatar';

describe('Avatar', () => {
  it('renders avatar with fallback text and badge', () => {
    render(
      <Avatar data-testid="avatar">
        <AvatarFallbackText>JD</AvatarFallbackText>
        <AvatarBadge data-testid="badge" />
      </Avatar>,
    );
    expect(screen.getByTestId('avatar')).toHaveClass('rounded-full', 'bg-secondary');
    expect(screen.getByText('JD')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
  });
});
