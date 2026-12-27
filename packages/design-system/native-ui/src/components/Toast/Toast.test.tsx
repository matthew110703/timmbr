import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { Toast, ToastTitle, ToastDescription } from './Toast';

describe('Toast', () => {
  it('renders toast with title and description', () => {
    render(
      <Toast action="success" data-testid="toast">
        <ToastTitle>Order Saved</ToastTitle>
        <ToastDescription>Milestone updated successfully.</ToastDescription>
      </Toast>,
    );
    expect(screen.getByTestId('toast')).toHaveClass('bg-success', 'rounded-xl');
    expect(screen.getByText('Order Saved')).toBeInTheDocument();
    expect(screen.getByText('Milestone updated successfully.')).toBeInTheDocument();
  });
});
