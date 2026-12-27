import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { tokens } from '@timmbr/theme';

const meta = {
  title: 'Foundations/Radius',
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: 'Default',
  render: () => (
    <div className="max-w-4xl mx-auto space-y-6 p-6 font-sans">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Corner Radii Scale</h2>
        <p className="text-sm text-muted-foreground">Border radius tokens from @timmbr/theme.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {Object.entries(tokens.radius).map(([key, value]) => (
          <div
            key={key}
            className="p-4 rounded-xl border border-border bg-card flex flex-col items-center"
          >
            <div
              className="size-20 bg-primary/20 border-2 border-primary flex items-center justify-center text-xs font-mono font-bold text-primary mb-3"
              style={{ borderRadius: value }}
            >
              {key}
            </div>
            <span className="font-mono text-xs font-semibold text-foreground">{key}</span>
            <span className="font-mono text-[11px] text-muted-foreground">{value}</span>
          </div>
        ))}
      </div>
    </div>
  ),
};
