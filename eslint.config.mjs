import nx from '@nx/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';

export const moduleBoundaryRule = [
  'error',
  {
    enforceBuildableLibDependency: false,
    allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?js$'],
    depConstraints: [
      // 1. Apps and services can never be imported by any other project
      {
        sourceTag: '*',
        notDependOnLibsWithTags: ['type:app', 'type:service'],
      },

      // 2. Explicit negative platform exclusions (strict AND enforcement alongside scope rules)
      {
        sourceTag: 'platform:native',
        notDependOnLibsWithTags: ['platform:web', 'platform:node', 'platform:rust'],
      },
      {
        sourceTag: 'platform:node',
        notDependOnLibsWithTags: ['platform:web', 'platform:native', 'platform:rust'],
      },
      {
        sourceTag: 'platform:universal',
        notDependOnLibsWithTags: [
          'platform:web',
          'platform:native',
          'platform:node',
          'platform:rust',
        ],
      },

      // 3. Explicit scope exclusions & allowlists
      {
        sourceTag: 'scope:storefront',
        notDependOnLibsWithTags: [
          'scope:console',
          'scope:companion',
          'scope:backend',
          'platform:native',
          'platform:node',
        ],
      },
      {
        sourceTag: 'scope:console',
        notDependOnLibsWithTags: [
          'scope:storefront',
          'scope:companion',
          'scope:backend',
          'platform:native',
          'platform:node',
        ],
      },
      {
        sourceTag: 'scope:companion',
        notDependOnLibsWithTags: ['scope:storefront', 'scope:console', 'scope:backend'],
      },
      {
        sourceTag: 'scope:ds',
        notDependOnLibsWithTags: [
          'scope:storefront',
          'scope:console',
          'scope:companion',
          'scope:backend',
        ],
      },
      {
        // Web-rendered Storybook 10 previewing @timmbr/native-ui
        sourceTag: 'scope:ds-native-docs',
        notDependOnLibsWithTags: [
          'scope:storefront',
          'scope:console',
          'scope:companion',
          'scope:backend',
        ],
      },
      {
        sourceTag: 'scope:backend',
        notDependOnLibsWithTags: [
          'scope:storefront',
          'scope:console',
          'scope:companion',
          'scope:ds',
          'scope:ds-native-docs',
        ],
      },
      {
        sourceTag: 'scope:shared',
        notDependOnLibsWithTags: [
          'scope:storefront',
          'scope:console',
          'scope:companion',
          'scope:ds',
          'scope:ds-native-docs',
          'scope:backend',
        ],
      },
    ],
  },
];

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/storybook-static/**',
      '**/target/**',
      '**/.nx/**',
      '**/coverage/**',
      'timmbr-*/**',
      'infra/backups/**',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.mjs', '**/*.cjs'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      '@nx/enforce-module-boundaries': moduleBoundaryRule,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-inferrable-types': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    files: [
      'apps/storybook/src/stories/**/*.stories.tsx',
      'apps/native-storybook/src/stories/**/*.stories.tsx',
    ],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaryRule[1],
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?js$', '^.*/package\\.json$'],
        },
      ],
    },
  },
  {
    files: ['apps/companion/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    files: ['**/*.stories.tsx', '**/*.stories.ts', '**/*.test.tsx', '**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'react-hooks/rules-of-hooks': 'off',
    },
  },
];
