import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nx from '@nx/eslint-plugin';
import { moduleBoundaryRule } from '../../eslint.config.mjs';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'android/**',
      'ios/**',
      'dist/**',
      'dist-apk/**',
      'dist-web/**',
      '*.config.js',
      'scripts/**',
    ],
  },
  {
    plugins: {
      '@nx': nx,
    },
    rules: {
      '@nx/enforce-module-boundaries': moduleBoundaryRule,
      'no-empty': ['error', { allowEmptyCatch: true }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
);
