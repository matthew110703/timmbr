import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Avatar, AvatarFallbackText, AvatarBadge } from './Avatar';
import { HStack } from '../HStack';

const meta = {
  title: 'Data Display/Avatar',
  component: Avatar,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <HStack space="md" className="items-center">
      <Avatar size="xs">
        <AvatarFallbackText>XS</AvatarFallbackText>
      </Avatar>
      <Avatar size="sm">
        <AvatarFallbackText>SM</AvatarFallbackText>
      </Avatar>
      <Avatar size="md">
        <AvatarFallbackText>TC</AvatarFallbackText>
        <AvatarBadge />
      </Avatar>
      <Avatar size="lg">
        <AvatarFallbackText>LG</AvatarFallbackText>
      </Avatar>
      <Avatar size="xl">
        <AvatarFallbackText>XL</AvatarFallbackText>
      </Avatar>
    </HStack>
  ),
};
