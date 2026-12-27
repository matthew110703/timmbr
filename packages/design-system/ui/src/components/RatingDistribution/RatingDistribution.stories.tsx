import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { RatingDistribution } from './RatingDistribution';

const rows = [
  { stars: 5, count: 612 },
  { stars: 4, count: 140 },
  { stars: 3, count: 38 },
  { stars: 2, count: 9 },
  { stars: 1, count: 18 },
];

const meta: Meta<typeof RatingDistribution> = {
  title: 'Data Display/RatingDistribution',
  component: RatingDistribution,
  tags: ['autodocs'],
  args: { rows, className: 'max-w-sm' },
};

export default meta;
type Story = StoryObj<typeof RatingDistribution>;

export const Static: Story = {};

export const AsFilter: Story = {
  render: function Render(args) {
    const [value, setValue] = React.useState<number | null>(null);
    return <RatingDistribution {...args} value={value} onValueChange={setValue} />;
  },
};

export const WithEmptyLevel: Story = {
  args: { rows: rows.map((r) => (r.stars === 2 ? { ...r, count: 0 } : r)) },
  render: function Render(args) {
    const [value, setValue] = React.useState<number | null>(4);
    return <RatingDistribution {...args} value={value} onValueChange={setValue} />;
  },
};
