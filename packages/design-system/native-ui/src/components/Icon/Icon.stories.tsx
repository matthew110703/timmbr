import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Icon } from './Icon';
import { HStack } from '../HStack';
import { Star, Truck, Check, Package } from '@timmbr/icons';

const meta = {
  title: 'Data Display/Icon',
  component: Icon,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <HStack space="lg" className="items-center text-primary">
      <Icon as={Star} size="xs" />
      <Icon as={Truck} size="sm" />
      <Icon as={Check} size="md" />
      <Icon as={Package} size="lg" />
      <Icon as={Star} size={36} color="#C0643A" />
    </HStack>
  ),
};
