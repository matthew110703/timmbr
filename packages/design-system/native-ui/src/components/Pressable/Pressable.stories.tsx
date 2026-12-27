import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Pressable } from './Pressable';
import { Text } from '../Text';
import { Card } from '../Card';

const meta = {
  title: 'Actions/Pressable',
  component: Pressable,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Pressable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [count, setCount] = React.useState(0);

    return (
      <Pressable onPress={() => setCount((c) => c + 1)}>
        <Card className="p-4 border border-primary/40 bg-card hover:bg-muted/30">
          <Text size="sm">Tapped {count} times</Text>
        </Card>
      </Pressable>
    );
  },
};
