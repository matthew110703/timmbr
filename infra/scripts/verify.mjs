#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const isWin = process.platform === 'win32';
const args = process.argv.slice(2);
const runAll = args.includes('--all');
const baseArgIndex = args.indexOf('--base');
const baseRef = baseArgIndex !== -1 ? args[baseArgIndex + 1] : null;

function run(cmd, cmdArgs) {
  console.log(`\n> ${cmd} ${cmdArgs.join(' ')}`);
  const res = spawnSync(cmd, cmdArgs, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: isWin,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

const nxCmd = runAll
  ? [
      'exec',
      'nx',
      'run-many',
      '-t',
      'lint',
      'typecheck',
      'test',
      'build',
      'build-storybook',
      '--parallel=3',
    ]
  : [
      'exec',
      'nx',
      'affected',
      '-t',
      'lint',
      'typecheck',
      'test',
      'build',
      'build-storybook',
      '--parallel=3',
      ...(baseRef ? [`--base=${baseRef}`] : []),
    ];

run('pnpm', nxCmd);
console.log('\nLocal verification passed.');
