import type { Meta, StoryObj } from '@storybook/react';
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
import { Button, ButtonText } from '../Button';
import { Heading } from '../Heading';
import { Text } from '../Text';

const meta = {
  title: 'Overlays/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
      <div className="p-8">
        <Button onPress={() => setIsOpen(true)}>
          <ButtonText>Open Confirmation Modal</ButtonText>
        </Button>

        <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
          <ModalBackdrop />
          <ModalContent>
            <ModalHeader>
              <Heading size="sm">Approve Cancellation</Heading>
              <ModalCloseButton />
            </ModalHeader>
            <ModalBody>
              <Text size="sm">
                Are you sure you want to approve exceptional cancellation for this bespoke walnut
                table order? Material preparation has already been logged.
              </Text>
            </ModalBody>
            <ModalFooter>
              <Button variant="outline" onPress={() => setIsOpen(false)}>
                <ButtonText>Cancel</ButtonText>
              </Button>
              <Button action="negative" onPress={() => setIsOpen(false)}>
                <ButtonText>Approve Cancellation</ButtonText>
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    );
  },
};
