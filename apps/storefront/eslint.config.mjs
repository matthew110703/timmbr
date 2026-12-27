import nextConfig from 'eslint-config-next';
import nx from '@nx/eslint-plugin';
import { moduleBoundaryRule } from '../../eslint.config.mjs';

const eslintConfig = [
  ...nextConfig,
  {
    plugins: {
      '@nx': nx,
    },
    rules: {
      '@nx/enforce-module-boundaries': moduleBoundaryRule,
    },
  },
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/out/**',
      '**/*.tsbuildinfo',
      '**/test-results/**',
      '**/playwright-report/**',
    ],
  },
];

export default eslintConfig;
