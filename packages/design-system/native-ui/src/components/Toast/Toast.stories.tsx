import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Toast, ToastTitle, ToastDescription } from './Toast';
import { VStack } from '../VStack';

const meta = {
  title: 'Feedback/Toast',
  component: Toast,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-80">
      <Toast action="success">
        <ToastTitle>Order Acknowledged</ToastTitle>
        <ToastDescription>Order #TMB-4921 has been marked acknowledged.</ToastDescription>
      </Toast>

      <Toast action="error">
        <ToastTitle>Sync Failed</ToastTitle>
        <ToastDescription>Unable to connect to timmbr-core backend.</ToastDescription>
      </Toast>

      <Toast action="info" variant="outline">
        <ToastTitle>Milestone Update</ToastTitle>
        <ToastDescription>Customer notified of quality check completion.</ToastDescription>
      </Toast>
    </VStack>
  ),
};
