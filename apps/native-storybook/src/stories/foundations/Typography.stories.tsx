import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';

const meta = {
  title: 'Foundations/Typography',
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
    <div className="max-w-4xl mx-auto space-y-10 p-6 font-sans">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold font-display text-foreground">
          Native Typography Scales
        </h2>
        <p className="text-sm text-muted-foreground">
          Font families and type scales defined in @timmbr/theme for native and mobile interfaces.
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Font Families
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-border bg-card">
            <span className="text-xs font-mono text-muted-foreground">Display</span>
            <p className="text-xl font-display text-primary mt-1">DM Serif Display</p>
            <p className="text-xs text-muted-foreground mt-2">
              Editorial, elegant headers and titles
            </p>
          </div>
          <div className="p-4 rounded-xl border border-border bg-card">
            <span className="text-xs font-mono text-muted-foreground">Sans</span>
            <p className="text-xl font-sans font-semibold text-foreground mt-1">Manrope</p>
            <p className="text-xs text-muted-foreground mt-2">
              Clean, high-legibility UI body and inputs
            </p>
          </div>
          <div className="p-4 rounded-xl border border-border bg-card">
            <span className="text-xs font-mono text-muted-foreground">Title</span>
            <p
              className="text-xl font-title font-bold text-foreground mt-1"
              style={{ fontFamily: '"Outfit", sans-serif' }}
            >
              Outfit
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Numeric callouts, timestamps, page titles
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Display Scale (DM Serif Display)
        </h3>
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">H1 (64px)</span>
            <span className="font-display text-4xl sm:text-5xl text-foreground">
              Artisan Furniture
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">H2 (48px)</span>
            <span className="font-display text-3xl sm:text-4xl text-foreground">
              Workshop Craft
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">H3 (32px)</span>
            <span className="font-display text-2xl text-foreground">Solid American Oak</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">H4 (24px)</span>
            <span className="font-display text-xl text-foreground">Precision Joinery</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <span className="text-xs font-mono text-muted-foreground">H5 (20px)</span>
            <span className="font-display text-lg text-foreground">Handcrafted In Bangalore</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Body Scale (Manrope)
        </h3>
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">Body 1 (16px)</span>
            <span className="font-sans text-base text-foreground">
              Every piece is hand-finished with certified organic oils.
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-border/50 pb-3 gap-1">
            <span className="text-xs font-mono text-muted-foreground">Body 2 (14px)</span>
            <span className="font-sans text-sm text-foreground">
              Order confirmation and milestone tracking details.
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <span className="text-xs font-mono text-muted-foreground">Body 3 (12px)</span>
            <span className="font-sans text-xs text-muted-foreground">
              Last updated 5 minutes ago by Workshop Staff.
            </span>
          </div>
        </div>
      </div>
    </div>
  ),
};
