#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');

function execCommand(cmd, args) {
  if (process.platform === 'win32' && (cmd === 'pnpm' || cmd === 'npx' || cmd === 'npm')) {
    return execFileSync('cmd.exe', ['/d', '/s', '/c', cmd, ...args], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  }
  return execFileSync(cmd, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function checkTool(label, cmd, args = ['--version']) {
  try {
    const raw = execCommand(cmd, args);
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const version =
      lines
        .find((l) => l.startsWith('- Local:'))
        ?.replace('- Local:', '')
        .trim() || lines[0];
    return { label, ok: true, value: version };
  } catch {
    return { label, ok: false, value: null };
  }
}

export function runDoctorChecks(rootDir = ROOT_DIR) {
  const tools = [
    checkTool('Node.js', 'node', ['-v']),
    checkTool('pnpm', 'pnpm', ['-v']),
    checkTool('Nx', 'pnpm', ['exec', 'nx', '--version']),
    checkTool('Rust (rustc)', 'rustc', ['--version']),
    checkTool('Cargo', 'cargo', ['--version']),
    checkTool('Docker', 'docker', ['--version']),
  ];

  const rustc = tools.find((t) => t.label === 'Rust (rustc)')?.value;
  let rustMismatch = null;
  const toolchainFile = path.join(rootDir, 'rust-toolchain.toml');
  if (fs.existsSync(toolchainFile) && rustc) {
    const match = fs.readFileSync(toolchainFile, 'utf8').match(/channel\s*=\s*"([^"]+)"/);
    if (match && !rustc.includes(match[1])) {
      rustMismatch = { expected: match[1], actual: rustc };
    }
  }

  let dockerDaemonRunning = false;
  try {
    execFileSync('docker', ['info'], { stdio: 'ignore' });
    dockerDaemonRunning = true;
  } catch {
    dockerDaemonRunning = false;
  }

  const expectedEnvs = [
    { path: 'services/core/.env', hint: 'copy from services/core/.env.example if running locally' },
    {
      path: 'services/forge/.env',
      hint: 'copy from services/forge/.env.example if running locally',
    },
    {
      path: 'apps/console/.env.local',
      hint: 'copy from apps/console/.env.example if running locally',
    },
    {
      path: 'apps/storefront/.env',
      hint: 'copy from apps/storefront/.env.example if running locally',
    },
    {
      path: 'apps/companion/.env',
      hint: 'copy from apps/companion/.env.example if running locally',
    },
    {
      path: 'infra/dev/profiles/staging.local.json',
      hint: 'copy from infra/dev/profiles/staging.example.json for storefront staging mode',
    },
  ];

  const envFiles = expectedEnvs.map((entry) => ({
    ...entry,
    exists: fs.existsSync(path.join(rootDir, entry.path)),
  }));

  return { tools, rustMismatch, dockerDaemonRunning, envFiles };
}

export function printDoctorReport(report = runDoctorChecks()) {
  console.log('\nTimmbr Monorepo Doctor\n======================');

  for (const tool of report.tools) {
    if (tool.ok) {
      console.log(`  [OK]   ${tool.label.padEnd(16)} ${tool.value}`);
    } else {
      console.log(`  [WARN] ${tool.label.padEnd(16)} not available`);
    }
  }

  if (report.rustMismatch) {
    console.log(
      `  [WARN] Rust mismatch    Expected ${report.rustMismatch.expected} (rust-toolchain.toml), got ${report.rustMismatch.actual}`,
    );
  }

  if (report.dockerDaemonRunning) {
    console.log(`  [OK]   ${'Docker daemon'.padEnd(16)} running`);
  } else {
    console.log(
      `  [WARN] ${'Docker daemon'.padEnd(16)} not running (start Docker Desktop for Postgres/Redis/builds)`,
    );
  }

  console.log('\nEnvironment & Profile Files:');
  for (const file of report.envFiles) {
    console.log(
      `  [${file.exists ? 'OK' : 'INFO'}] ${file.path}${file.exists ? '' : ` (${file.hint})`}`,
    );
  }
  console.log('');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const report = runDoctorChecks();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printDoctorReport(report);
  }
}
