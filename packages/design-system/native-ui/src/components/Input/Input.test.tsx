import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Input, InputField } from './Input';

describe('Input', () => {
  it('renders input field with default outline classes', () => {
    render(
      <Input data-testid="input-root">
        <InputField placeholder="Enter order ID..." />
      </Input>,
    );
    expect(screen.getByTestId('input-root')).toHaveClass('border-border', 'rounded-md');
    expect(screen.getByPlaceholderText('Enter order ID...')).toBeInTheDocument();
  });

  it('renders invalid state with destructive border', () => {
    render(
      <Input isInvalid data-testid="input-invalid">
        <InputField placeholder="Invalid input" />
      </Input>,
    );
    expect(screen.getByTestId('input-invalid')).toHaveClass(
      'border-destructive',
      'text-destructive',
    );
  });

  it('disables input field when isDisabled is passed', () => {
    render(
      <Input isDisabled>
        <InputField placeholder="Disabled" />
      </Input>,
    );
    expect(screen.getByPlaceholderText('Disabled')).toBeDisabled();
  });
});
