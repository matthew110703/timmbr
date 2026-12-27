import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Palette, Smartphone } from '@timmbr/icons';

import nativeUiPkg from '../../../../packages/design-system/native-ui/package.json';
import themePkg from '../../../../packages/design-system/theme/package.json';

const meta: Meta = {
  title: 'Overview/Packages',
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { page: null },
    options: { showPanel: false },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  name: 'Default',
  render: () => (
    <div className="min-h-screen bg-[#FDFAF6] font-sans text-[#0B0B0B]">
      <div className="bg-[#F7F1E6] border-b border-[#DDD5CA] px-8 py-10">
        <div className="max-w-4xl mx-auto space-y-3">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#6D6D6D]">
            Mobile Architecture
          </p>
          <h1 className="text-2xl font-bold text-[#0B0B0B]">Native Packages</h1>
          <p className="text-sm text-[#545454] max-w-xl leading-relaxed">
            Packages consumed by timmbr-companion (Expo React Native mobile app) and native UI
            surfaces.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-8 space-y-8">
        <div className="p-6 rounded-xl border border-[#DDD5CA] bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-[#C0643A]">
              <Smartphone className="size-5" />
              <h2 className="font-mono text-base font-bold text-[#0B0B0B]">@timmbr/native-ui</h2>
            </div>
            <span className="font-mono text-xs text-[#6D6D6D] bg-[#F5EDE0] px-2 py-0.5 rounded">
              v{nativeUiPkg.version}
            </span>
          </div>
          <p className="text-xs text-[#545454] leading-relaxed">
            Unbundled Gluestack UI v2 primitives with shared Timmbr design tokens for React Native
            and Web. Implements 20 primitives with subcomponents, style contexts, and NativeWind
            vars().
          </p>
          <div className="bg-[#3C3C3C] text-white p-3 rounded-md font-mono text-xs">
            <span className="text-[#9D9D9D]">$ </span>
            <span className="text-emerald-400">pnpm add @timmbr/native-ui @timmbr/theme</span>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-[#DDD5CA] bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-[#C0643A]">
              <Palette className="size-5" />
              <h2 className="font-mono text-base font-bold text-[#0B0B0B]">@timmbr/theme</h2>
            </div>
            <span className="font-mono text-xs text-[#6D6D6D] bg-[#F5EDE0] px-2 py-0.5 rounded">
              v{themePkg.version}
            </span>
          </div>
          <p className="text-xs text-[#545454] leading-relaxed">
            Centralized design tokens extracted from Figma specifications: colors, typography
            scales, corner radii, spacing, and elevation shadows.
          </p>
        </div>
      </div>
    </div>
  ),
};
