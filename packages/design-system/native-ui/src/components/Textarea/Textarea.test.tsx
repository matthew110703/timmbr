import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Textarea, TextareaInput } from './Textarea';

describe('Textarea', () => {
  it('renders textarea with placeholder', () => {
    render(
      <Textarea data-testid="textarea-root">
        <TextareaInput placeholder="Order notes..." />
      </Textarea>,
    );
    expect(screen.getByTestId('textarea-root')).toHaveClass('rounded-md');
    expect(screen.getByPlaceholderText('Order notes...')).toBeInTheDocument();
  });

  it('handles invalid state', () => {
    render(
      <Textarea isInvalid data-testid="textarea-invalid">
        <TextareaInput placeholder="Notes..." />
      </Textarea>,
    );
    expect(screen.getByTestId('textarea-invalid')).toHaveClass('border-destructive');
  });
});
