import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { VStack } from './VStack';
import { Box } from '../Box';

const meta = {
  title: 'Layout/VStack',
  component: VStack,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof VStack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-64 p-4 border border-border rounded-lg bg-card">
      <Box className="p-3 bg-primary text-primary-foreground rounded text-center text-xs font-semibold">
        Box 1
      </Box>
      <Box className="p-3 bg-secondary text-secondary-foreground rounded text-center text-xs font-semibold">
        Box 2
      </Box>
      <Box className="p-3 bg-accent text-accent-foreground rounded text-center text-xs font-semibold">
        Box 3
      </Box>
    </VStack>
  ),
};
