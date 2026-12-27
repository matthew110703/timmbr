import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { DateRange } from '@daypicker/react';
import { DatePicker } from './DatePicker';

const meta: Meta<typeof DatePicker> = {
  title: 'Forms/DatePicker',
  component: DatePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-[min(100vw-3rem,40rem)]">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof DatePicker>;

export const Default: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <DatePicker
        label="Date"
        clearable
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const Range: Story = {
  render: () => {
    const [range, setRange] = React.useState<DateRange | undefined>({
      from: new Date(2026, 10, 10),
      to: new Date(2026, 10, 14),
    });
    return (
      <DatePicker
        mode="range"
        label="Travel dates"
        placeholder="Select range"
        selected={range}
        onSelect={setRange}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const Multiple: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date[] | undefined>();
    return (
      <DatePicker
        mode="multiple"
        label="Available days"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const WithError: Story = {
  render: () => (
    <DatePicker
      label="Due date"
      error="Date is required"
      helperText="This helper is hidden while an error is shown"
      defaultMonth={new Date(2026, 10, 1)}
    />
  ),
};

export const WithDisabledDays: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <DatePicker
        label="Weekday only"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
        calendarProps={{
          disabled: [{ dayOfWeek: [0, 6] }, new Date(2026, 10, 15)],
        }}
      />
    );
  },
};

export const WithMonthBounds: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <DatePicker
        label="2026 only"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
        startMonth={new Date(2026, 0, 1)}
        endMonth={new Date(2026, 11, 31)}
      />
    );
  },
};

export const MotionOff: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <DatePicker
        motion={false}
        label="Date"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};
