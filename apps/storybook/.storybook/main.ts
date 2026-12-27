import type { StorybookConfig } from '@storybook/nextjs-vite';
import tailwindcss from '@tailwindcss/vite';

const config: StorybookConfig = {
  stories: [
    '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../../packages/design-system/ui/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../../packages/design-system/icons/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../../../packages/design-system/motion/src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
  ],
  refs: (config, { configType }) => {
    if (configType === 'DEVELOPMENT') {
      return {
        'native-storybook': {
          title: 'Timmbr Native UI (Port 6007)',
          url: 'http://localhost:6007',
          expanded: false,
        },
      };
    }
    return {
      'native-storybook': {
        title: 'Timmbr Native UI',
        url: '/native',
        expanded: false,
      },
    };
  },
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@storybook/addon-themes',
    '@storybook/addon-mcp',
  ],
  framework: '@storybook/nextjs-vite',
  viteFinal: async (viteConfig) => {
    viteConfig.plugins = viteConfig.plugins || [];
    viteConfig.plugins.push(tailwindcss());

    // Deduplicate to ensure single instances of motion and react
    // Prevents dual-context issues with AnimatePresence, LayoutGroup, etc.
    viteConfig.resolve = viteConfig.resolve || {};
    viteConfig.resolve.dedupe = [
      ...(viteConfig.resolve.dedupe || []),
      'react',
      'react-dom',
      'motion',
      'motion/react',
    ];

    return viteConfig;
  },
};

export default config;
