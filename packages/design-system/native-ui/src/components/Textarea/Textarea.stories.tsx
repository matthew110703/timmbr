import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Textarea, TextareaInput } from './Textarea';
import { VStack } from '../VStack';

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-80">
      <Textarea size="md">
        <TextareaInput placeholder="Add custom engraving instructions or workshop notes..." />
      </Textarea>

      <Textarea size="md" isInvalid>
        <TextareaInput defaultValue="Engraving note must be under 200 characters." />
      </Textarea>
    </VStack>
  ),
};
