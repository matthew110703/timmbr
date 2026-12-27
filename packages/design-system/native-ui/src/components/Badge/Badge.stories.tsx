import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Badge, BadgeText } from './Badge';
import { HStack } from '../HStack';
import { VStack } from '../VStack';

const meta = {
  title: 'Data Display/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md">
      <HStack space="sm">
        <Badge action="CONFIRMED">
          <BadgeText>CONFIRMED</BadgeText>
        </Badge>
        <Badge action="PROCESSING">
          <BadgeText>PROCESSING</BadgeText>
        </Badge>
        <Badge action="SHIPPED">
          <BadgeText>SHIPPED</BadgeText>
        </Badge>
        <Badge action="DELIVERED">
          <BadgeText>DELIVERED</BadgeText>
        </Badge>
        <Badge action="CANCELLED">
          <BadgeText>CANCELLED</BadgeText>
        </Badge>
      </HStack>

      <HStack space="sm">
        <Badge action="CONFIRMED" variant="solid">
          <BadgeText>CONFIRMED</BadgeText>
        </Badge>
        <Badge action="PROCESSING" variant="solid">
          <BadgeText>PROCESSING</BadgeText>
        </Badge>
        <Badge action="SHIPPED" variant="solid">
          <BadgeText>SHIPPED</BadgeText>
        </Badge>
        <Badge action="DELIVERED" variant="solid">
          <BadgeText>DELIVERED</BadgeText>
        </Badge>
        <Badge action="CANCELLED" variant="solid">
          <BadgeText>CANCELLED</BadgeText>
        </Badge>
      </HStack>

      <HStack space="sm">
        <Badge action="info" variant="outline">
          <BadgeText>Info Outline</BadgeText>
        </Badge>
        <Badge action="warning" variant="outline">
          <BadgeText>Warning</BadgeText>
        </Badge>
        <Badge action="error" variant="outline">
          <BadgeText>Error</BadgeText>
        </Badge>
        <Badge action="success" variant="outline">
          <BadgeText>Success</BadgeText>
        </Badge>
      </HStack>
    </VStack>
  ),
};
