#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../..');
const isWin = process.platform === 'win32';
const files = process.argv.slice(2);

if (files.length === 0) process.exit(0);

function findConfigDir(filePath) {
  let dir = path.dirname(path.resolve(ROOT_DIR, filePath));
  while (dir.startsWith(ROOT_DIR)) {
    if (
      fs.existsSync(path.join(dir, 'eslint.config.mjs')) ||
      fs.existsSync(path.join(dir, 'eslint.config.js'))
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return ROOT_DIR;
}

const byDir = new Map();
for (const file of files) {
  const cfgDir = findConfigDir(file);
  if (!byDir.has(cfgDir)) byDir.set(cfgDir, []);
  byDir.get(cfgDir).push(path.relative(cfgDir, path.resolve(ROOT_DIR, file)));
}

// Run serially per project config directory to keep peak memory usage low
for (const [cfgDir, relFiles] of byDir.entries()) {
  const res = spawnSync('pnpm', ['exec', 'eslint', '--fix', ...relFiles], {
    cwd: cfgDir,
    stdio: 'inherit',
    shell: isWin,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}
