import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { HStack } from './HStack';
import { Box } from '../Box';

const meta = {
  title: 'Layout/HStack',
  component: HStack,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof HStack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <HStack space="md" className="p-4 border border-border rounded-lg bg-card">
      <Box className="p-3 bg-primary text-primary-foreground rounded text-xs font-semibold">
        One
      </Box>
      <Box className="p-3 bg-secondary text-secondary-foreground rounded text-xs font-semibold">
        Two
      </Box>
      <Box className="p-3 bg-accent text-accent-foreground rounded text-xs font-semibold">
        Three
      </Box>
    </HStack>
  ),
};
