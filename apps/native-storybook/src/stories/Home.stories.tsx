import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Smartphone, Palette, ExternalLink, Package, ArrowRight } from '@timmbr/icons';

import nativeUiPkg from '../../../../packages/design-system/native-ui/package.json';
import themePkg from '../../../../packages/design-system/theme/package.json';

const PRIMITIVE_COUNT = 20;

const meta: Meta = {
  title: 'Overview/Home',
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { page: null },
    options: { showPanel: false },
  },
};

export default meta;
type Story = StoryObj;

const primitives = [
  { name: 'Box', category: 'Layout', story: 'layout-box--default' },
  { name: 'VStack', category: 'Layout', story: 'layout-vstack--default' },
  { name: 'HStack', category: 'Layout', story: 'layout-hstack--default' },
  { name: 'Divider', category: 'Layout', story: 'layout-divider--default' },
  { name: 'Text', category: 'Typography', story: 'typography-text--default' },
  { name: 'Heading', category: 'Typography', story: 'typography-heading--default' },
  { name: 'Button', category: 'Actions', story: 'actions-button--default' },
  { name: 'Pressable', category: 'Actions', story: 'actions-pressable--default' },
  { name: 'Input', category: 'Forms', story: 'forms-input--default' },
  { name: 'Textarea', category: 'Forms', story: 'forms-textarea--default' },
  { name: 'Switch', category: 'Forms', story: 'forms-switch--default' },
  { name: 'Badge', category: 'Data Display', story: 'data-display-badge--default' },
  { name: 'Card', category: 'Data Display', story: 'data-display-card--default' },
  { name: 'Avatar', category: 'Data Display', story: 'data-display-avatar--default' },
  { name: 'Icon', category: 'Data Display', story: 'data-display-icon--default' },
  { name: 'Spinner', category: 'Feedback', story: 'feedback-spinner--default' },
  { name: 'Toast', category: 'Feedback', story: 'feedback-toast--default' },
  { name: 'Actionsheet', category: 'Overlays', story: 'overlays-actionsheet--default' },
  { name: 'Modal', category: 'Overlays', story: 'overlays-modal--default' },
  { name: 'Tabs', category: 'Navigation', story: 'navigation-tabs--default' },
];

export const Default: Story = {
  name: 'Default',
  render: () => (
    <div className="min-h-screen bg-[#FDFAF6] font-sans text-[#0B0B0B]">
      <div className="bg-[#3C3C3C] text-white px-6 py-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Smartphone className="size-4 text-emerald-400" />
          <span className="font-medium text-[#F7F1E6]">Mobile UI Storybook Environment</span>
          <span className="bg-[#545454] text-[#E7E7E7] px-2 py-0.5 rounded text-[10px] font-mono">
            /native/
          </span>
        </div>
        <a
          href="/"
          target="_parent"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#C0643A] hover:bg-[#AD5A34] text-white font-medium transition-colors cursor-pointer text-xs no-underline"
        >
          <span>Switch to Web UI (/)</span>
          <ExternalLink className="size-3" />
        </a>
      </div>

      <div className="bg-[#F7F1E6] border-b border-[#DDD5CA] px-8 py-10">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center gap-3">
            <span
              className="text-3xl font-bold tracking-tight"
              style={{ fontFamily: '"DM Serif Display", serif', color: '#C0643A' }}
            >
              timmbr
            </span>
            <span className="text-xs font-semibold text-[#6D6D6D] font-mono tracking-widest uppercase">
              Native UI
            </span>
          </div>
          <p className="text-sm text-[#545454] max-w-xl leading-relaxed">
            Unbundled Gluestack UI v2 primitives designed for Expo React Native and mobile
            interfaces with shared Timmbr design tokens and NativeWind compatibility.
          </p>
        </div>
      </div>

      <div className="bg-white border-b border-[#DDD5CA] px-8 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#545454]">
          <div className="flex items-center gap-1.5">
            <Package className="size-3.5 text-[#C0643A]" />
            <span>
              Package: <strong className="font-mono text-[#0B0B0B]">@timmbr/native-ui</strong>
            </span>
          </div>
          <span className="text-[#DDD5CA]">·</span>
          <div className="flex items-center gap-1.5">
            <span>
              Version: <strong className="font-mono text-[#0B0B0B]">v{nativeUiPkg.version}</strong>
            </span>
          </div>
          <span className="text-[#DDD5CA]">·</span>
          <div className="flex items-center gap-1.5">
            <Package className="size-3.5 text-[#C0643A]" />
            <span>
              Primitives: <strong className="font-mono text-[#0B0B0B]">{PRIMITIVE_COUNT}</strong>
            </span>
          </div>
          <span className="text-[#DDD5CA]">·</span>
          <div className="flex items-center gap-1.5">
            <Palette className="size-3.5 text-[#C0643A]" />
            <span>
              Tokens:{' '}
              <strong className="font-mono text-[#0B0B0B]">
                @timmbr/theme (v{themePkg.version})
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-8 space-y-10">
        <section className="space-y-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#6D6D6D]">
            Foundations &amp; Tokens
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { name: 'Colors', story: 'foundations-colors--default' },
              { name: 'Typography', story: 'foundations-typography--default' },
              { name: 'Spacing', story: 'foundations-spacing--default' },
              { name: 'Radius', story: 'foundations-radius--default' },
            ].map((f) => (
              <a
                key={f.name}
                href={`/?path=/story/${f.story}`}
                target="_parent"
                className="p-3 rounded-lg border border-[#DDD5CA] bg-white hover:border-[#C0643A]/60 transition-colors block no-underline"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[#0B0B0B]">
                  <span>{f.name}</span>
                  <ArrowRight className="size-3 text-[#C0643A]" />
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-[#6D6D6D]">
              20 Gluestack UI v2 Primitives
            </h2>
            <span className="text-xs font-mono text-[#6D6D6D] bg-[#F5EDE0] px-2 py-0.5 rounded">
              {PRIMITIVE_COUNT} Components
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {primitives.map((p) => (
              <a
                key={p.name}
                href={`/?path=/story/${p.story}`}
                target="_parent"
                className="p-3.5 rounded-lg border border-[#DDD5CA] bg-white hover:border-[#C0643A]/60 transition-all block no-underline hover:shadow-xs"
              >
                <span className="text-[10px] font-mono text-[#9D9D9D] uppercase tracking-wider block mb-1">
                  {p.category}
                </span>
                <span className="text-sm font-semibold text-[#0B0B0B] block">{p.name}</span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  ),
};
