import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Button, ButtonText, ButtonGroup } from './Button';
import { HStack } from '../HStack';
import { VStack } from '../VStack';

const meta = {
  title: 'Actions/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md">
      <HStack space="md">
        <Button action="primary" variant="solid">
          <ButtonText>Primary Solid</ButtonText>
        </Button>
        <Button action="secondary" variant="solid">
          <ButtonText>Secondary</ButtonText>
        </Button>
        <Button action="positive" variant="solid">
          <ButtonText>Positive</ButtonText>
        </Button>
        <Button action="negative" variant="solid">
          <ButtonText>Negative</ButtonText>
        </Button>
      </HStack>

      <HStack space="md">
        <Button action="primary" variant="outline">
          <ButtonText>Outline</ButtonText>
        </Button>
        <Button action="primary" variant="link">
          <ButtonText>Link Action</ButtonText>
        </Button>
        <Button isLoading>
          <ButtonText>Loading</ButtonText>
        </Button>
        <Button isDisabled>
          <ButtonText>Disabled</ButtonText>
        </Button>
      </HStack>

      <ButtonGroup isAttached>
        <Button variant="outline">
          <ButtonText>Years</ButtonText>
        </Button>
        <Button variant="outline">
          <ButtonText>Months</ButtonText>
        </Button>
        <Button variant="outline">
          <ButtonText>Days</ButtonText>
        </Button>
      </ButtonGroup>
    </VStack>
  ),
};
