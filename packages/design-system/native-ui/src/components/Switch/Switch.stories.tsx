import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Switch } from './Switch';
import { HStack } from '../HStack';
import { Text } from '../Text';
import { VStack } from '../VStack';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [enabled, setEnabled] = React.useState(true);

    return (
      <VStack space="md">
        <HStack space="md">
          <Switch value={enabled} onValueChange={setEnabled} aria-label="Customer update" />
          <Text size="sm">Notify Customer via Email</Text>
        </HStack>

        <HStack space="md">
          <Switch size="sm" defaultValue={false} aria-label="Small switch" />
          <Text size="xs" sub>
            Small variant
          </Text>
        </HStack>

        <HStack space="md">
          <Switch size="lg" defaultValue={true} aria-label="Large switch" />
          <Text size="md">Large variant</Text>
        </HStack>

        <HStack space="md">
          <Switch isDisabled defaultValue={true} aria-label="Disabled switch" />
          <Text size="sm" sub>
            Disabled switch
          </Text>
        </HStack>
      </VStack>
    );
  },
};
