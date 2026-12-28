/**
 * Canonical declarative dependency registry for Timmbr local development.
 *
 * Verified against actual runtime imports, env schemas, and Docker Compose services:
 * - core (8000): Postgres, Redis, Mailpit; owns Prisma schema/migrations
 * - forge (8001): Postgres, Redis (no Mailpit)
 * - storefront (3000): depends on core in local mode; staging requires staging.local.json coreInternalKey
 * - console (5000): depends on core in local mode; staging needs only NEXT_PUBLIC_API_URL / CORE_API_URL
 * - companion (Expo): depends on core in local mode; staging sets EXPO_PUBLIC_APP_ENV=preview
 * - storybook (6006) / native-storybook (6007): zero backend or Docker dependencies
 */

export const APP_REGISTRY = Object.freeze({
  core: Object.freeze({
    key: 'core',
    label: 'Timmbr Core API',
    nxProject: '@timmbr/core',
    port: 8000,
    url: 'http://localhost:8000',
    healthUrl: 'http://127.0.0.1:8000/health/ready',
    healthTimeoutMs: 90_000,
    envFile: 'services/core/.env',
    envExample: 'services/core/.env.example',
    command: ['pnpm', 'exec', 'nx', 'run', '@timmbr/core:dev'],
    localOnly: true,
    supportsStaging: false,
    noModePrompt: true,
    dockerServices: ['postgres', 'redis', 'mailpit'],
    backendDeps: [],
    checkMigrations: true,
  }),
  forge: Object.freeze({
    key: 'forge',
    label: 'Timmbr Forge (Rust)',
    nxProject: 'timmbr-forge',
    port: 8001,
    url: 'http://localhost:8001',
    healthUrl: 'http://127.0.0.1:8001/health/ready',
    healthTimeoutMs: 120_000,
    envFile: 'services/forge/.env',
    envExample: 'services/forge/.env.example',
    command: ['pnpm', 'exec', 'nx', 'run', 'timmbr-forge:dev'],
    localOnly: true,
    supportsStaging: false,
    noModePrompt: true,
    dockerServices: ['postgres', 'redis'],
    backendDeps: [],
    checkMigrations: false,
  }),
  storefront: Object.freeze({
    key: 'storefront',
    label: 'Timmbr Storefront',
    nxProject: '@timmbr/storefront',
    port: 3000,
    url: 'http://localhost:3000',
    envFile: 'apps/storefront/.env',
    envExample: 'apps/storefront/.env.example',
    command: ['pnpm', 'exec', 'nx', 'run', '@timmbr/storefront:dev'],
    localOnly: false,
    supportsStaging: true,
    noModePrompt: false,
    dockerServices: [],
    backendDeps: ['core'],
    requiresStagingInternalKey: true,
  }),
  console: Object.freeze({
    key: 'console',
    label: 'Timmbr Admin Console',
    nxProject: '@timmbr/console',
    port: 5000,
    url: 'http://localhost:5000',
    envFile: 'apps/console/.env.local',
    envExample: 'apps/console/.env.example',
    command: ['pnpm', 'exec', 'nx', 'run', '@timmbr/console:dev'],
    localOnly: false,
    supportsStaging: true,
    noModePrompt: false,
    dockerServices: [],
    backendDeps: ['core'],
  }),
  companion: Object.freeze({
    key: 'companion',
    label: 'Timmbr Staff Companion (Expo)',
    nxProject: '@timmbr/companion',
    port: 8081,
    url: 'exp://localhost:8081',
    envFile: 'apps/companion/.env',
    envExample: 'apps/companion/.env.example',
    command: ['pnpm', '--filter', '@timmbr/companion', 'dev'],
    localOnly: false,
    supportsStaging: true,
    noModePrompt: false,
    isMobile: true,
    dockerServices: [],
    backendDeps: ['core'],
  }),
  storybook: Object.freeze({
    key: 'storybook',
    label: 'Design System Storybook (Web)',
    nxProject: '@timmbr/storybook',
    port: 6006,
    url: 'http://localhost:6006',
    command: ['pnpm', 'exec', 'nx', 'run', '@timmbr/storybook:storybook'],
    localOnly: true,
    supportsStaging: false,
    noModePrompt: true,
    dockerServices: [],
    backendDeps: [],
  }),
  'native-storybook': Object.freeze({
    key: 'native-storybook',
    label: 'Native-Preview Storybook',
    nxProject: '@timmbr/native-storybook',
    port: 6007,
    url: 'http://localhost:6007',
    command: ['pnpm', 'exec', 'nx', 'run', '@timmbr/native-storybook:storybook'],
    localOnly: true,
    supportsStaging: false,
    noModePrompt: true,
    dockerServices: [],
    backendDeps: [],
  }),
});

export const SUPPORTED_APPS = Object.freeze(Object.keys(APP_REGISTRY));

/**
 * Resolves the deduplicated, dependency-ordered startup plan for a target app and mode.
 *
 * - In `staging` mode: starts zero Docker services and zero local backend dependencies.
 * - In `local` mode: expands transitive backendDeps and their required Docker services in order.
 */
export function resolveDependencyPlan(appKey, mode, { skipDeps = false } = {}) {
  const target = APP_REGISTRY[appKey];
  if (!target) {
    throw new Error(`Unknown target "${appKey}". Supported targets: ${SUPPORTED_APPS.join(', ')}.`);
  }

  if (mode !== 'local' && mode !== 'staging') {
    throw new Error(`Invalid mode "${mode}". Expected "local" or "staging".`);
  }

  if (mode === 'staging' && !target.supportsStaging) {
    throw new Error(
      `Target "${appKey}" does not support staging mode (it runs locally only). Use --mode=local.`,
    );
  }

  if (mode === 'staging' || skipDeps) {
    return {
      target,
      mode,
      skipDeps,
      dockerServices: [],
      backendDeps: [],
      checkMigrations: false,
    };
  }

  const visited = new Set();
  const orderedBackends = [];
  const dockerSet = new Set();
  let checkMigrations = Boolean(target.checkMigrations);

  function visitBackend(depKey) {
    if (visited.has(depKey)) return;
    visited.add(depKey);
    const dep = APP_REGISTRY[depKey];
    if (!dep) {
      throw new Error(`Invalid dependency "${depKey}" referenced by "${appKey}".`);
    }
    for (const nested of dep.backendDeps || []) {
      visitBackend(nested);
    }
    for (const svc of dep.dockerServices || []) {
      dockerSet.add(svc);
    }
    if (dep.checkMigrations) {
      checkMigrations = true;
    }
    orderedBackends.push(dep);
  }

  for (const depKey of target.backendDeps || []) {
    visitBackend(depKey);
  }
  for (const svc of target.dockerServices || []) {
    dockerSet.add(svc);
  }

  return {
    target,
    mode,
    skipDeps: false,
    dockerServices: Array.from(dockerSet),
    backendDeps: orderedBackends,
    checkMigrations,
  };
}
