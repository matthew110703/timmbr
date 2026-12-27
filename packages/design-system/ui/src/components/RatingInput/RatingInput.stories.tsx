import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { RatingInput } from './RatingInput';

const meta: Meta<typeof RatingInput> = {
  title: 'Forms/RatingInput',
  component: RatingInput,
  tags: ['autodocs'],
  args: { 'aria-label': 'Your rating', size: 'lg' },
  argTypes: { size: { control: 'inline-radio', options: ['md', 'lg'] } },
  render: function Render(args) {
    const [value, setValue] = React.useState(args.value ?? 0);
    return <RatingInput {...args} value={value} onChange={setValue} />;
  },
};

export default meta;
type Story = StoryObj<typeof RatingInput>;

export const Default: Story = { args: { value: 0 } };
export const WithLabels: Story = {
  args: { value: 4, labels: ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'] },
};
export const Medium: Story = { args: { value: 3, size: 'md' } };
export const Disabled: Story = { args: { value: 2, disabled: true } };
