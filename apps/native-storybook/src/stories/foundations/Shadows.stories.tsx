import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { tokens } from '@timmbr/theme';

const meta = {
  title: 'Foundations/Shadows',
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
        <h2 className="text-2xl font-bold font-display text-foreground">Elevation Shadows</h2>
        <p className="text-sm text-muted-foreground">Elevation depth tokens from @timmbr/theme.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {Object.entries(tokens.shadows).map(([key, value]) => (
          <div
            key={key}
            className="p-6 rounded-xl bg-card border border-border/40 flex flex-col justify-between h-32"
            style={{ boxShadow: value }}
          >
            <div>
              <span className="font-mono text-xs font-bold text-primary uppercase">{key}</span>
              <p className="text-xs text-muted-foreground mt-1">Depth elevation token</p>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground truncate">{value}</span>
          </div>
        ))}
      </div>
    </div>
  ),
};
