import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { tokens } from '@timmbr/theme';

const meta = {
  title: 'Foundations/Spacing',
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
        <h2 className="text-2xl font-bold font-display text-foreground">Spacing Scale</h2>
        <p className="text-sm text-muted-foreground">Standard spacing tokens from @timmbr/theme.</p>
      </div>

      <div className="space-y-3">
        {Object.entries(tokens.spacing).map(([key, value]) => (
          <div
            key={key}
            className="flex items-center gap-4 p-3 rounded-lg border border-border bg-card"
          >
            <span className="w-16 font-mono text-xs font-semibold text-primary">{key}</span>
            <span className="w-20 font-mono text-xs text-muted-foreground">{value}</span>
            <div className="flex-1 bg-muted/30 h-6 rounded flex items-center">
              <div className="h-full bg-primary/40 rounded" style={{ width: value }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
};
