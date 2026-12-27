#!/usr/bin/env node

/**
 * Resolves affected Nx projects and emits boolean deployment/check flags
 * for GitHub Actions (GITHUB_OUTPUT) and stdout JSON.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../..');

function runNx(args) {
  const out = execFileSync('pnpm', ['exec', 'nx', ...args], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
  const start = out.indexOf('[');
  if (start === -1) return [];
  return JSON.parse(out.slice(start));
}

function getAffectedProjects() {
  const base = process.env.NX_BASE;
  const head = process.env.NX_HEAD || 'HEAD';

  if (!base || /^0+$/.test(base)) {
    console.error('[affected-targets] No usable NX_BASE; falling back to all projects.');
    return runNx(['show', 'projects', '--json']);
  }

  try {
    return runNx(['show', 'projects', '--affected', `--base=${base}`, `--head=${head}`, '--json']);
  } catch (err) {
    console.error(
      `[affected-targets] nx affected failed (${err.message}); falling back to all projects.`,
    );
    return runNx(['show', 'projects', '--json']);
  }
}

const projects = getAffectedProjects().sort();
const has = (name) => projects.includes(name);

const outputs = {
  affected_projects: JSON.stringify(projects),
  any_js: String(projects.some((p) => p !== 'timmbr-forge')),
  forge_affected: String(has('timmbr-forge')),
  core_affected: String(has('@timmbr/core')),
  storefront_affected: String(has('@timmbr/storefront')),
  console_affected: String(has('@timmbr/console')),
  storybook_affected: String(has('@timmbr/storybook')),
  native_storybook_affected: String(has('@timmbr/native-storybook')),
  any_storybook: String(has('@timmbr/storybook') || has('@timmbr/native-storybook')),
  companion_affected: String(has('@timmbr/companion')),
};

console.error(
  '[affected-targets] Affected projects:',
  projects.length ? projects.join(', ') : '(none)',
);
console.log(JSON.stringify(outputs, null, 2));

if (process.env.GITHUB_OUTPUT) {
  const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}`);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
}
