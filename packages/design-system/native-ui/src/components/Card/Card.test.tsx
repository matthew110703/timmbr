import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Card, CardHeader, CardBody, CardFooter } from './Card';

describe('Card', () => {
  it('renders card with subcomponents', () => {
    render(
      <Card data-testid="card">
        <CardHeader>
          <h3>Card Title</h3>
        </CardHeader>
        <CardBody>
          <p>Card Body</p>
        </CardBody>
        <CardFooter>
          <button>Action</button>
        </CardFooter>
      </Card>,
    );
    expect(screen.getByTestId('card')).toHaveClass('rounded-xl', 'bg-card', 'shadow-sm');
    expect(screen.getByText('Card Title')).toBeInTheDocument();
    expect(screen.getByText('Card Body')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
  });

  it('renders outline variant', () => {
    render(
      <Card variant="outline" data-testid="card-outline">
        Content
      </Card>,
    );
    expect(screen.getByTestId('card-outline')).toHaveClass('border-border', 'shadow-none');
  });
});
