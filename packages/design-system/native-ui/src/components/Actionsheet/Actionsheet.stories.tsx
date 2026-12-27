import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicatorWrapper,
  ActionsheetDragIndicator,
  ActionsheetItem,
  ActionsheetItemText,
  ActionsheetIcon,
} from './Actionsheet';
import { Button, ButtonText } from '../Button';
import { Check, Truck, AlertCircle } from '@timmbr/icons';

const meta = {
  title: 'Overlays/Actionsheet',
  component: Actionsheet,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Actionsheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [isOpen, setIsOpen] = React.useState(true);

    return (
      <div className="p-8">
        <Button onPress={() => setIsOpen(true)}>
          <ButtonText>Open Order Actions</ButtonText>
        </Button>

        <Actionsheet isOpen={isOpen} onClose={() => setIsOpen(false)}>
          <ActionsheetBackdrop />
          <ActionsheetContent>
            <ActionsheetDragIndicatorWrapper>
              <ActionsheetDragIndicator />
            </ActionsheetDragIndicatorWrapper>

            <ActionsheetItem onClick={() => setIsOpen(false)}>
              <ActionsheetIcon as={Check} />
              <ActionsheetItemText>Acknowledge Order</ActionsheetItemText>
            </ActionsheetItem>

            <ActionsheetItem onClick={() => setIsOpen(false)}>
              <ActionsheetIcon as={Truck} />
              <ActionsheetItemText>Mark Out for Delivery</ActionsheetItemText>
            </ActionsheetItem>

            <ActionsheetItem onClick={() => setIsOpen(false)}>
              <ActionsheetIcon as={AlertCircle} />
              <ActionsheetItemText>Request Manager Cancellation</ActionsheetItemText>
            </ActionsheetItem>
          </ActionsheetContent>
        </Actionsheet>
      </div>
    );
  },
};
