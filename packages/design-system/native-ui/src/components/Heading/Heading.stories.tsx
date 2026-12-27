import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Heading } from './Heading';
import { VStack } from '../VStack';

const meta = {
  title: 'Typography/Heading',
  component: Heading,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md">
      <Heading size="3xl">Hero Display (3xl)</Heading>
      <Heading size="2xl">Section Header (2xl)</Heading>
      <Heading size="xl">Card Title (xl)</Heading>
      <Heading size="lg">Subheader (lg)</Heading>
      <Heading size="sm">Small Heading (sm)</Heading>
    </VStack>
  ),
};
