import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import type { DateRange } from '@daypicker/react';
import { Calendar } from './Calendar';

const meta: Meta<typeof Calendar> = {
  title: 'Forms/Calendar',
  component: Calendar,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof Calendar>;

export const Default: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <Calendar
        mode="single"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const CaptionDropdown: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <Calendar
        mode="single"
        captionLayout="dropdown"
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
      <Calendar
        mode="range"
        numberOfMonths={2}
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
      <Calendar
        mode="multiple"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const WithDisabledDays: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    const disabled = [{ dayOfWeek: [0, 6] }, new Date(2026, 10, 15)];
    return (
      <Calendar
        mode="single"
        selected={selected}
        onSelect={setSelected}
        disabled={disabled}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const WithBounds: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <Calendar
        mode="single"
        selected={selected}
        onSelect={setSelected}
        startMonth={new Date(2026, 0, 1)}
        endMonth={new Date(2026, 11, 31)}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};

export const MotionOff: Story = {
  render: () => {
    const [selected, setSelected] = React.useState<Date | undefined>();
    return (
      <Calendar
        mode="single"
        motion={false}
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 10, 1)}
      />
    );
  },
};
