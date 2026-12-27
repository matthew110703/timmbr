import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { Button, ButtonText, ButtonGroup } from './Button';

describe('Button', () => {
  it('renders primary solid button with correct classes and tokens', () => {
    render(
      <Button action="primary" variant="solid" data-testid="btn">
        <ButtonText>Confirm Order</ButtonText>
      </Button>,
    );
    const btn = screen.getByTestId('btn');
    expect(btn).toHaveClass('bg-primary', 'text-primary-foreground');
    expect(screen.getByText('Confirm Order')).toBeInTheDocument();
  });

  it('renders outline variant', () => {
    render(
      <Button action="primary" variant="outline" data-testid="btn">
        <ButtonText>Cancel</ButtonText>
      </Button>,
    );
    expect(screen.getByTestId('btn')).toHaveClass('border', 'border-primary', 'text-primary');
  });

  it('handles disabled state cleanly', () => {
    const onPress = vi.fn();
    render(
      <Button isDisabled onPress={onPress}>
        <ButtonText>Disabled</ButtonText>
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(btn);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders loading spinner when isLoading is true', () => {
    render(
      <Button isLoading>
        <ButtonText>Saving</ButtonText>
      </Button>,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders ButtonGroup with attached style', () => {
    render(
      <ButtonGroup isAttached data-testid="group">
        <Button>
          <ButtonText>Left</ButtonText>
        </Button>
        <Button>
          <ButtonText>Right</ButtonText>
        </Button>
      </ButtonGroup>,
    );
    expect(screen.getByTestId('group')).toHaveClass('gap-0');
  });
});
