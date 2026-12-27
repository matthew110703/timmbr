import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicatorWrapper,
  ActionsheetDragIndicator,
  ActionsheetItem,
  ActionsheetItemText,
} from './Actionsheet';

describe('Actionsheet', () => {
  it('renders bottom action sheet when isOpen is true', () => {
    const onClose = vi.fn();
    render(
      <Actionsheet isOpen onClose={onClose}>
        <ActionsheetBackdrop data-testid="sheet-backdrop" />
        <ActionsheetContent data-testid="sheet-content">
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <ActionsheetItem>
            <ActionsheetItemText>Acknowledge Order</ActionsheetItemText>
          </ActionsheetItem>
        </ActionsheetContent>
      </Actionsheet>,
    );

    const content = screen.getByTestId('sheet-content');
    expect(content).toHaveClass('bg-card', 'rounded-t-2xl');
    expect(screen.getByText('Acknowledge Order')).toBeInTheDocument();

    const backdrop = screen.getByTestId('sheet-backdrop');
    expect(backdrop).toHaveClass('bg-black/50');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when isOpen is false', () => {
    render(
      <Actionsheet isOpen={false}>
        <ActionsheetContent>Hidden Content</ActionsheetContent>
      </Actionsheet>,
    );
    expect(screen.queryByText('Hidden Content')).not.toBeInTheDocument();
  });
});
