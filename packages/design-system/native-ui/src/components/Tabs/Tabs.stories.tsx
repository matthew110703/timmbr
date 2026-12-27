import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsTriggerText, TabsContent } from './Tabs';
import { Card, CardHeader, CardBody } from '../Card';
import { Heading } from '../Heading';
import { Text } from '../Text';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="w-80">
      <Tabs defaultValue="details">
        <TabsList className="w-full justify-around">
          <TabsTrigger value="details" className="flex-1">
            <TabsTriggerText>Details</TabsTriggerText>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex-1">
            <TabsTriggerText>Activity</TabsTriggerText>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <Card variant="outline">
            <CardHeader>
              <Heading size="sm">Order Details</Heading>
            </CardHeader>
            <CardBody>
              <Text size="sm">Items, dimensions, delivery address, and notes.</Text>
            </CardBody>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card variant="outline">
            <CardHeader>
              <Heading size="sm">Timeline Activity</Heading>
            </CardHeader>
            <CardBody>
              <Text size="sm">Chronological shop-floor status and milestone events.</Text>
            </CardBody>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  ),
};
