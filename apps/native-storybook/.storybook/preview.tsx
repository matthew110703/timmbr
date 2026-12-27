import type { Preview } from '@storybook/react';
import { withThemeByClassName } from '@storybook/addon-themes';
import * as React from 'react';
import { TimmbrNativeProvider } from '@timmbr/native-ui';
import '../src/globals.css';

if (typeof window !== 'undefined') {
  (window as any).__TIMMBR_INSPECT__ = (
    selector = '[data-slot], button, input, [role="switch"], [role="checkbox"], [data-state], [data-action]',
  ) => {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) {
      return {
        found: false,
        selector,
        availableSlots: Array.from(document.querySelectorAll('[data-slot]')).map((e) =>
          e.getAttribute('data-slot'),
        ),
      };
    }
    const computed = window.getComputedStyle(el);
    return {
      found: true,
      tagName: el.tagName.toLowerCase(),
      slot: el.getAttribute('data-slot') || null,
      action: el.getAttribute('data-action') || null,
      variant: el.getAttribute('data-variant') || null,
      size: el.getAttribute('data-size') || null,
      state: el.getAttribute('data-state') || null,
      disabled: (el as any).disabled ?? el.getAttribute('aria-disabled') === 'true',
      aria: Object.fromEntries(
        Array.from(el.attributes)
          .filter((a) => a.name.startsWith('aria-'))
          .map((a) => [a.name, a.value]),
      ),
      className: el.className,
      computedStyles: {
        backgroundColor: computed.backgroundColor,
        color: computed.color,
        borderColor: computed.borderColor,
        borderRadius: computed.borderRadius,
        fontSize: computed.fontSize,
        fontWeight: computed.fontWeight,
        height: computed.height,
        padding: computed.padding,
      },
      boundingBox: {
        width: Math.round(el.getBoundingClientRect().width),
        height: Math.round(el.getBoundingClientRect().height),
      },
    };
  };
}

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    nextjs: {
      appDirectory: true,
    },
    viewport: {
      viewports: {
        iphone14: {
          name: 'iPhone 14 / Standard Mobile (390x844)',
          styles: { width: '390px', height: '844px' },
          type: 'mobile',
        },
        androidPixel: {
          name: 'Android Pixel (412x915)',
          styles: { width: '412px', height: '915px' },
          type: 'mobile',
        },
      },
      defaultViewport: 'iphone14',
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#ffffff' },
        { name: 'dark', value: '#0B0B0B' },
      ],
    },
    options: {
      storySort: {
        order: [
          'Overview',
          ['Home', 'Packages'],
          'Foundations',
          ['Colors', 'Typography', 'Spacing', 'Radius', 'Shadows'],
          'Layout',
          'Typography',
          'Actions',
          'Forms',
          'Data Display',
          'Feedback',
          'Overlays',
          'Navigation',
        ],
      },
    },
  },
  decorators: [
    (Story, ctx) => {
      const isFullscreen = ctx.parameters?.layout === 'fullscreen';
      const isDocs = ctx.viewMode === 'docs';
      const activeTheme = (ctx.globals?.theme as 'light' | 'dark' | undefined) || 'light';

      if (isFullscreen) {
        return (
          <TimmbrNativeProvider mode={activeTheme}>
            <Story />
          </TimmbrNativeProvider>
        );
      }

      return (
        <TimmbrNativeProvider mode={activeTheme}>
          <div
            className={`w-full flex justify-center items-center transition-colors duration-150 ${
              isDocs ? 'py-4' : 'min-h-screen p-4 sm:p-6'
            }`}
          >
            {/* Realistic mobile viewport container (390px width) */}
            <div className="w-full max-w-[390px] border border-border rounded-[28px] shadow-sm p-5 bg-background text-foreground relative overflow-hidden transition-all duration-200">
              {/* Subtle mobile status bar indicator */}
              <div className="w-16 h-1 bg-muted-foreground/20 rounded-full mx-auto mb-4" />
              <Story />
            </div>
          </div>
        </TimmbrNativeProvider>
      );
    },
    withThemeByClassName({
      themes: {
        light: '',
        dark: 'dark',
      },
      defaultTheme: 'light',
    }),
  ],
};

export default preview;
