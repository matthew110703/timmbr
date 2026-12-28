#!/usr/bin/env node

import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');
export const COMPOSE_FILE = path.join(ROOT_DIR, 'infra/docker/docker-compose.yml');

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const BLUE = '\x1b[34m';
const GRAY = '\x1b[90m';

export const SERVICES = [
  {
    key: 'postgres',
    name: 'PostgreSQL 18',
    port: 'localhost:5432',
    details: 'timmbr / timmbr_dev',
  },
  { key: 'redis', name: 'Redis 8', port: 'localhost:6379', details: 'appendonly enabled' },
  { key: 'mailpit', name: 'Mailpit', port: 'localhost:1025 / 8025', url: 'http://localhost:8025' },
  {
    key: 'redis-insight',
    name: 'Redis Insight',
    port: 'localhost:5540',
    url: 'http://localhost:5540',
    isTool: true,
  },
];

function runCompose(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', ['compose', '-f', COMPOSE_FILE, ...args], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`docker compose exited with code ${code}`));
    });
    child.on('error', reject);
  });
}

export function getRunningContainers() {
  try {
    const out = execFileSync(
      'docker',
      ['compose', '-f', COMPOSE_FILE, '--profile', '*', 'ps', '--format', 'json'],
      { cwd: ROOT_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim();
    if (!out) return [];
    return out
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return null;
  }
}

function padEndAnsi(str, length) {
  // eslint-disable-next-line no-control-regex
  const plain = str.replace(/\x1b\[[0-9;]*m/g, '');
  return str + ' '.repeat(Math.max(0, length - plain.length));
}

function printStatusDashboard() {
  const containers = getRunningContainers();
  if (containers === null) {
    console.log(
      `${RED}Docker daemon is not running or accessible. Start Docker Desktop first.${RESET}\n`,
    );
    return;
  }

  console.log(
    `\n${BOLD}${CYAN}Timmbr Local Infrastructure${RESET} ${DIM}(infra/docker/docker-compose.yml)${RESET}\n`,
  );
  console.log(
    `  ${BOLD}${padEndAnsi('Service', 20)} ${padEndAnsi('Status', 20)} ${padEndAnsi('Port / Endpoint', 24)} Details${RESET}`,
  );
  console.log(`  ${DIM}${'-'.repeat(80)}${RESET}`);

  for (const svc of SERVICES) {
    const running = containers.find(
      (c) => c.Service === svc.key || c.Name?.includes(svc.key) || c.Names?.includes(svc.key),
    );
    const isUp =
      running && (running.State === 'running' || running.Status?.toLowerCase().includes('up'));
    const isHealthy = running && running.Health === 'healthy';

    let badge;
    if (isUp) {
      badge = isHealthy ? `${GREEN}● Healthy${RESET}` : `${GREEN}● Running${RESET}`;
    } else {
      badge = svc.isTool ? `${GRAY}○ Inactive (tool)${RESET}` : `${YELLOW}○ Stopped${RESET}`;
    }

    const details =
      svc.isTool && !isUp
        ? `${DIM}Run: pnpm infra:tools${RESET}`
        : svc.url
          ? `${CYAN}${svc.url}${RESET}`
          : svc.details;
    console.log(
      `  ${padEndAnsi(svc.name, 20)} ${padEndAnsi(badge, 20)} ${padEndAnsi(svc.port, 24)} ${details}`,
    );
  }
  console.log('');
}

async function main() {
  const action = process.argv[2] || 'status';
  switch (action) {
    case 'up':
      console.log(
        `${BLUE}Starting Timmbr local infrastructure (Postgres, Redis, Mailpit)...${RESET}`,
      );
      await runCompose(['up', '-d']);
      printStatusDashboard();
      break;
    case 'tools':
      console.log(`${BLUE}Starting Timmbr local infrastructure + Redis Insight...${RESET}`);
      await runCompose(['--profile', 'tools', 'up', '-d']);
      printStatusDashboard();
      break;
    case 'status':
      printStatusDashboard();
      break;
    case 'down':
      console.log(`${YELLOW}Stopping all Timmbr local infrastructure containers...${RESET}`);
      await runCompose(['--profile', '*', 'down']);
      console.log(`${GREEN}Stopped cleanly (volumes preserved).${RESET}`);
      break;
    case 'logs':
      await runCompose(['--profile', '*', 'logs', '-f']);
      break;
    default:
      console.error(`${RED}Unknown action: "${action}"${RESET}`);
      console.log('Usage: node infra/scripts/infra.mjs [up | tools | status | down | logs]');
      process.exit(1);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`${RED}Error running infra command:${RESET}`, err.message || err);
    process.exit(1);
  });
}
