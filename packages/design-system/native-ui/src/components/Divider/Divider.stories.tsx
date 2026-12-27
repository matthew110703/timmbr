import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Divider } from './Divider';
import { VStack } from '../VStack';
import { HStack } from '../HStack';
import { Text } from '../Text';

const meta = {
  title: 'Layout/Divider',
  component: Divider,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-80">
      <Text size="sm">Top Section</Text>
      <Divider />
      <Text size="sm">Bottom Section</Text>
      <Divider />
      <HStack space="md" className="h-6 items-center">
        <Text size="xs">Blog</Text>
        <Divider orientation="vertical" />
        <Text size="xs">Docs</Text>
        <Divider orientation="vertical" />
        <Text size="xs">Storybook</Text>
      </HStack>
    </VStack>
  ),
};
