import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Card, CardHeader, CardBody, CardFooter } from './Card';
import { Heading } from '../Heading';
import { Text } from '../Text';
import { Button, ButtonText } from '../Button';
import { VStack } from '../VStack';

const meta = {
  title: 'Data Display/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <VStack space="md" className="w-80">
      <Card variant="elevated">
        <CardHeader>
          <Heading size="md">Custom Walnut Table</Heading>
        </CardHeader>
        <CardBody>
          <Text size="sm" sub>
            Handcrafted solid American black walnut dining table with brass inlays.
          </Text>
        </CardBody>
        <CardFooter>
          <Button size="sm">
            <ButtonText>View Details</ButtonText>
          </Button>
        </CardFooter>
      </Card>

      <Card variant="outline">
        <CardHeader>
          <Heading size="sm">Outline Variant</Heading>
        </CardHeader>
        <CardBody>
          <Text size="xs">Flat subtle border styling without elevation shadow.</Text>
        </CardBody>
      </Card>
    </VStack>
  ),
};
