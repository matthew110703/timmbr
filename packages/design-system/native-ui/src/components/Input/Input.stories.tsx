import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Input, InputField, InputSlot, InputIcon } from './Input';
import { VStack } from '../VStack';
import { Search } from '@timmbr/icons';

const meta = {
  title: 'Forms/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-80">
      <Input size="md">
        <InputSlot className="pl-3">
          <InputIcon as={Search} />
        </InputSlot>
        <InputField placeholder="Search orders or customers..." />
      </Input>

      <Input size="md" isFocused>
        <InputField placeholder="Focused input (primary ring)" />
      </Input>

      <Input size="md" isInvalid>
        <InputField defaultValue="Invalid order format" />
      </Input>

      <Input size="md" isDisabled>
        <InputField placeholder="Disabled input" />
      </Input>

      <Input variant="underlined">
        <InputField placeholder="Underlined variant..." />
      </Input>
    </VStack>
  ),
};
