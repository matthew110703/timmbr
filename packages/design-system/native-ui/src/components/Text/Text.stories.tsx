import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Text } from './Text';
import { VStack } from '../VStack';

const meta = {
  title: 'Typography/Text',
  component: Text,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="sm">
      <Text size="2xl">Heading Size (2xl)</Text>
      <Text size="lg">Large Body (lg)</Text>
      <Text size="md">Default Body (md)</Text>
      <Text size="sm">Small Body (sm)</Text>
      <Text size="xs" sub>
        Subtext Muted (xs)
      </Text>
      <Text size="sm" highlight>
        Highlighted Text
      </Text>
    </VStack>
  ),
};
