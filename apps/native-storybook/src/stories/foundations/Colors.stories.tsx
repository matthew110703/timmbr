import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { tokens } from '@timmbr/theme';

const meta = {
  title: 'Foundations/Colors',
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface SwatchProps {
  name: string;
  hex: string;
  isBase?: boolean;
}

const ColorSwatch: React.FC<SwatchProps> = ({ name, hex, isBase }) => (
  <div className="flex flex-col items-center">
    <div
      className="w-20 h-20 rounded-xl shadow-xs border border-border relative flex items-center justify-center transition-transform hover:scale-105"
      style={{ backgroundColor: hex }}
    >
      {isBase && (
        <span className="absolute top-1.5 right-1.5 bg-background/90 text-foreground text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
          BASE
        </span>
      )}
    </div>
    <span className="mt-2 text-xs font-semibold text-foreground text-center">{name}</span>
    <span className="text-[11px] font-mono text-muted-foreground uppercase">{hex}</span>
  </div>
);

export const Default: Story = {
  name: 'Default',
  render: () => (
    <div className="max-w-4xl mx-auto space-y-8 p-6 font-sans">
      <div className="border-b border-border pb-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Native Color Tokens</h2>
        <p className="text-sm text-muted-foreground">
          Core tokens mapped from @timmbr/theme for React Native companion app and mobile
          interfaces.
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">Primary Brand Palette</h3>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          <ColorSwatch name="500 (Base)" hex={tokens.colors.primary[500]} isBase />
          <ColorSwatch name="600" hex={tokens.colors.primary[600]} />
          <ColorSwatch name="700" hex={tokens.colors.primary[700]} />
          <ColorSwatch name="400" hex={tokens.colors.primary[400]} />
          <ColorSwatch name="300" hex={tokens.colors.primary[300]} />
          <ColorSwatch name="1000" hex={tokens.colors.primary[1000]} />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">Theme Backgrounds</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ColorSwatch name="Light Background" hex={tokens.colors.greys[50]} />
          <ColorSwatch name="Dark Background" hex={tokens.colors.greys[1000]} />
          <ColorSwatch name="Surface 1" hex={tokens.colors.backgrounds.surface1} />
          <ColorSwatch name="Surface 2" hex={tokens.colors.backgrounds.surface2} />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">Semantic Status Colors</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ColorSwatch name="Success" hex={tokens.colors.semantic.success} />
          <ColorSwatch name="Warning" hex={tokens.colors.semantic.warning} />
          <ColorSwatch name="Error" hex={tokens.colors.semantic.error} />
          <ColorSwatch name="Info" hex={tokens.colors.semantic.info} />
        </div>
      </div>
    </div>
  ),
};
