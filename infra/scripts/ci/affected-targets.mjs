#!/usr/bin/env node

/**
 * Resolves affected Nx projects, broad root/workflow fallback triggers, and
 * explicit expected-job flags for fail-closed CI gate evaluation.
 *
 * Emits backward-compatible flags for existing `ci.yml` alongside strict
 * `expect_*` and `deploy_*` flags for `pr-validation.yml` and deployment workflows.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../..');

const WORKFLOW_PATTERNS = [
  /^\.github\/workflows\//,
  /^\.github\/zizmor\.yml$/,
  /^infra\/scripts\/ci\//,
];

const ROOT_CONFIG_PATTERNS = [
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^pnpm-workspace\.yaml$/,
  /^tsconfig\.base\.json$/,
  /^nx\.json$/,
  /^eslint\.config\.mjs$/,
  /^\.nvmrc$/,
];

const INFRA_PATTERNS = [
  /^infra\//,
  /^\.agents\//,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
  /^\.cursor\//,
  /^\.gitignore$/,
];

const RUST_ROOT_PATTERNS = [/^Cargo\.toml$/, /^Cargo\.lock$/, /^rust-toolchain\.toml$/];

const DOC_ONLY_PATTERNS = [
  /^docs\//,
  /^\.agents\//,
  /^\.cursor\//,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
  /^README\.md$/,
  /(^|\/)AGENTS\.md$/,
  /(^|\/)README\.md$/,
  /^\.github\/(CODEOWNERS|pull_request_template\.md|dependabot\.yml)$/,
];

function matchesAny(filePath, patterns) {
  const normalized = filePath.replace(/\\/g, '/');
  return patterns.some((re) => re.test(normalized));
}

function runCommand(cmd, args) {
  if (process.platform === 'win32' && cmd === 'pnpm') {
    return execFileSync('cmd.exe', ['/d', '/s', '/c', cmd, ...args], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    }).trim();
  }
  return execFileSync(cmd, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
}

function runNx(args) {
  const out = runCommand('pnpm', ['exec', 'nx', ...args]);
  const start = out.indexOf('[');
  if (start === -1) return [];
  return JSON.parse(out.slice(start));
}

function getChangedFiles(base, head) {
  if (!base || /^0+$/.test(base)) {
    return { files: [], reliable: false };
  }
  try {
    const out = execFileSync('git', ['diff', '--name-only', `${base}...${head}`], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    const files = out ? out.split(/\r?\n/).filter(Boolean) : [];
    return { files, reliable: true };
  } catch {
    try {
      const out = execFileSync('git', ['diff', '--name-only', base, head], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
      const files = out ? out.split(/\r?\n/).filter(Boolean) : [];
      return { files, reliable: true };
    } catch {
      return { files: [], reliable: false };
    }
  }
}

function getAffectedProjects() {
  const base = process.env.NX_BASE;
  const head = process.env.NX_HEAD || 'HEAD';

  if (!base || /^0+$/.test(base)) {
    console.error('[affected-targets] No usable NX_BASE; falling back to all projects.');
    return { projects: runNx(['show', 'projects', '--json']), fallbackAll: true };
  }

  try {
    const projects = runNx([
      'show',
      'projects',
      '--affected',
      `--base=${base}`,
      `--head=${head}`,
      '--json',
    ]);
    return { projects, fallbackAll: false };
  } catch (err) {
    console.error(
      `[affected-targets] nx affected failed (${err.message}); falling back to all projects.`,
    );
    return { projects: runNx(['show', 'projects', '--json']), fallbackAll: true };
  }
}

/**
 * Pure computation of affected flags, broad-fallback validation flags,
 * and fail-closed expected-job flags.
 */
export function computeAffectedOutputs({
  projects = [],
  changedFiles = [],
  diffReliable = true,
  fallbackAll = false,
}) {
  const sorted = [...new Set(projects)].sort();
  const has = (name) => sorted.includes(name);

  const hasWorkflowChanges = changedFiles.some((f) => matchesAny(f, WORKFLOW_PATTERNS));
  const hasRootConfigChanges = changedFiles.some((f) => matchesAny(f, ROOT_CONFIG_PATTERNS));
  const hasInfraChanges = changedFiles.some((f) => matchesAny(f, INFRA_PATTERNS));
  const hasRustRootChanges = changedFiles.some((f) => matchesAny(f, RUST_ROOT_PATTERNS));

  // If git diff could not be computed cleanly, fall back safely to broad validation.
  const broadFallback = fallbackAll || !diffReliable;

  const onlyDocsChanged =
    diffReliable &&
    changedFiles.length > 0 &&
    changedFiles.every((f) => matchesAny(f, DOC_ONLY_PATTERNS));

  const anyJs = sorted.some((p) => p !== 'timmbr-forge') || hasRootConfigChanges || broadFallback;
  const forgeAffected = has('timmbr-forge') || hasRustRootChanges || broadFallback;
  const coreAffected = has('@timmbr/core') || broadFallback;
  const storefrontAffected = has('@timmbr/storefront') || broadFallback;
  const consoleAffected = has('@timmbr/console') || broadFallback;
  const storybookAffected = has('@timmbr/storybook') || broadFallback;
  const nativeStorybookAffected = has('@timmbr/native-storybook') || broadFallback;
  const anyStorybook = storybookAffected || nativeStorybookAffected;
  const companionAffected = has('@timmbr/companion') || broadFallback;
  const infraAffected =
    hasInfraChanges || hasWorkflowChanges || hasRootConfigChanges || broadFallback;

  // Deployment eligibility: docs-only changes do not trigger service redeploys.
  const deployEligible = !onlyDocsChanged;

  return {
    affected_projects: JSON.stringify(sorted),
    fallback_all: String(broadFallback),
    has_workflow_changes: String(hasWorkflowChanges),
    has_root_config_changes: String(hasRootConfigChanges),
    has_infra_changes: String(hasInfraChanges),
    only_docs_changed: String(onlyDocsChanged),

    // Backward-compatible flags (consumed by existing ci.yml)
    any_js: String(anyJs),
    forge_affected: String(forgeAffected),
    core_affected: String(coreAffected),
    storefront_affected: String(storefrontAffected),
    console_affected: String(consoleAffected),
    storybook_affected: String(storybookAffected),
    native_storybook_affected: String(nativeStorybookAffected),
    any_storybook: String(anyStorybook),
    companion_affected: String(companionAffected),
    infra_affected: String(infraAffected),

    // Explicit expected-job contract for fail-closed CI gate verification
    expect_security: 'true',
    expect_infra: String(infraAffected),
    expect_js: String(anyJs),
    expect_storybook: String(anyStorybook),
    expect_rust: String(forgeAffected),
    expect_prisma: String(coreAffected),
    expect_smoke: String(storefrontAffected),

    // Deployable target flags for Phase 5 staging/production deploy workflows
    deploy_storefront: String(deployEligible && storefrontAffected),
    deploy_console: String(deployEligible && consoleAffected),
    deploy_storybook: String(deployEligible && storybookAffected),
    deploy_native_storybook: String(deployEligible && nativeStorybookAffected),
    deploy_core: String(deployEligible && coreAffected),
    deploy_forge: String(deployEligible && forgeAffected),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const base = process.env.NX_BASE;
  const head = process.env.NX_HEAD || 'HEAD';
  const { projects, fallbackAll } = getAffectedProjects();
  const { files: changedFiles, reliable: diffReliable } = getChangedFiles(base, head);

  const outputs = computeAffectedOutputs({
    projects,
    changedFiles,
    diffReliable,
    fallbackAll,
  });

  console.error(
    '[affected-targets] Affected projects:',
    projects.length ? projects.join(', ') : '(none)',
  );
  console.error(
    `[affected-targets] Changed files: ${changedFiles.length} (reliable=${diffReliable}, fallback=${outputs.fallback_all}, docsOnly=${outputs.only_docs_changed})`,
  );
  console.log(JSON.stringify(outputs, null, 2));

  if (process.env.GITHUB_OUTPUT) {
    const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}`);
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
  }
}
