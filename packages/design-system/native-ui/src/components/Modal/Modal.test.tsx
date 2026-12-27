import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import {
  Modal,
  ModalBackdrop,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
} from './Modal';

describe('Modal', () => {
  it('renders modal dialog when isOpen is true', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen onClose={onClose}>
        <ModalBackdrop data-testid="backdrop" />
        <ModalContent data-testid="content">
          <ModalHeader>
            <span>Confirm Action</span>
            <ModalCloseButton />
          </ModalHeader>
          <ModalBody>Modal message body</ModalBody>
          <ModalFooter>
            <button>Proceed</button>
          </ModalFooter>
        </ModalContent>
      </Modal>,
    );

    expect(screen.getByTestId('content')).toHaveClass('bg-card', 'rounded-2xl');
    expect(screen.getByText('Confirm Action')).toBeInTheDocument();
    expect(screen.getByText('Modal message body')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
