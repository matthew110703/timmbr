#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

function checkCommand(label, cmd, args = ['--version']) {
  try {
    const raw = execFileSync(cmd, args, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    }).trim();
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const out =
      lines
        .find((l) => l.startsWith('- Local:'))
        ?.replace('- Local:', '')
        .trim() || lines[0];
    console.log(`  [OK]   ${label.padEnd(16)} ${out}`);
    return out;
  } catch {
    console.log(`  [WARN] ${label.padEnd(16)} not available`);
    return null;
  }
}

console.log('\nTimmbr Monorepo Doctor\n======================');

checkCommand('Node.js', 'node', ['-v']);
checkCommand('pnpm', 'pnpm', ['-v']);
checkCommand('Nx', 'pnpm', ['exec', 'nx', '--version']);
const rustc = checkCommand('Rust (rustc)', 'rustc', ['--version']);
checkCommand('Cargo', 'cargo', ['--version']);
checkCommand('Docker', 'docker', ['--version']);

const toolchainFile = path.join(ROOT_DIR, 'rust-toolchain.toml');
if (fs.existsSync(toolchainFile) && rustc) {
  const match = fs.readFileSync(toolchainFile, 'utf8').match(/channel\s*=\s*"([^"]+)"/);
  if (match && !rustc.includes(match[1])) {
    console.log(
      `  [WARN] Rust mismatch    Expected ${match[1]} (rust-toolchain.toml), got ${rustc}`,
    );
  }
}

try {
  execFileSync('docker', ['info'], { stdio: 'ignore' });
  console.log(`  [OK]   ${'Docker daemon'.padEnd(16)} running`);
} catch {
  console.log(
    `  [WARN] ${'Docker daemon'.padEnd(16)} not running (start Docker Desktop for Postgres/Redis/builds)`,
  );
}

console.log('\nEnvironment Files:');
const expectedEnvs = [
  'services/core/.env',
  'services/forge/.env',
  'apps/console/.env.local',
  'apps/storefront/.env',
];
for (const rel of expectedEnvs) {
  const exists = fs.existsSync(path.join(ROOT_DIR, rel));
  console.log(
    `  [${exists ? 'OK' : 'INFO'}] ${rel}${exists ? '' : ' (copy from .env.example if running locally)'}`,
  );
}
console.log('');
