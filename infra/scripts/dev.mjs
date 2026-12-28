#!/usr/bin/env node

import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { printDoctorReport, runDoctorChecks } from './doctor.mjs';
import {
  getLocalLanIpv4Addresses,
  parseCliArgs,
  resolveAppEnvironment,
} from './dev/environment.mjs';
import { APP_REGISTRY, resolveDependencyPlan, SUPPORTED_APPS } from './dev/registry.mjs';
import {
  acquireDependencyLock,
  checkPortAvailability,
  ensureDockerDaemonRunning,
  pollUntilReady,
  probeHttpHealth,
  ProcessSupervisor,
  startComposeServices,
  verifyCoreDatabaseMigrations,
  waitForComposeServicesHealthy,
} from './dev/runtime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';

function printHelp() {
  console.log(`
${BOLD}Timmbr Unified Local Development Launcher${RESET}

Usage:
  pnpm dev:<app> [--mode=local|staging] [--api-url=<url>] [--no-prompt] [--dry-run] [--skip-deps] [--doctor]
  node infra/scripts/dev.mjs <app> [options]

Targets:
  ${SUPPORTED_APPS.join(', ')}

Options:
  --mode=local|staging   Select environment mode explicitly (skips prompt)
  --api-url=<url>        Override API base URL (validated; production hosts blocked in staging mode)
  --no-prompt            Fail instead of prompting interactively when mode is omitted
  --dry-run              Print resolved startup plan and redacted env overrides without starting anything
  --skip-deps            Skip starting Docker/backend dependencies (still checks target port)
  --doctor               Run environment diagnostics before starting
  -h, --help             Show this help message

Notes:
  - Never mutates .env files or tracked files; mode overrides apply only to the child process.
  - Never kills external processes on port conflicts or stops shared Docker containers on Ctrl+C.
  - Storefront staging mode requires gitignored infra/dev/profiles/staging.local.json with coreInternalKey.
`);
}

async function promptForMode(appLabel) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error(
      `Cannot prompt for development mode in a non-interactive terminal. Pass --mode=local or --mode=staging explicitly.`,
    );
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log(`\n${BOLD}${CYAN}${appLabel}${RESET}`);
    console.log('Choose development environment:');
    console.log('  1. Local   (starts required Docker & local backend services)');
    console.log('  2. Staging (connects directly to staging API; no local backend/Docker)');
    while (true) {
      const answer = (await rl.question('\nSelect [1/2]: ')).trim().toLowerCase();
      if (answer === '1' || answer === 'local' || answer === 'l') return 'local';
      if (answer === '2' || answer === 'staging' || answer === 's') return 'staging';
      console.log('Please enter 1 (Local) or 2 (Staging).');
    }
  } finally {
    rl.close();
  }
}

function printStartupPlan(plan, envResolution) {
  const modeBanner =
    plan.mode === 'staging'
      ? `${YELLOW}${BOLD}STAGING (connecting to remote staging data — local DB/backend skipped)${RESET}`
      : `${GREEN}${BOLD}LOCAL${RESET}`;

  console.log(`\n${BOLD}${CYAN}Timmbr Dev Launcher${RESET}`);
  console.log(`  Target:      ${BOLD}${plan.target.label}${RESET} (${plan.target.nxProject})`);
  console.log(`  Mode:        ${modeBanner}`);
  console.log(`  Profile:     ${envResolution.profileSource}`);
  if (envResolution.resolvedUrls.app) {
    console.log(`  App URL:     ${CYAN}${envResolution.resolvedUrls.app}${RESET}`);
  }
  if (envResolution.resolvedUrls.api) {
    console.log(`  API URL:     ${CYAN}${envResolution.resolvedUrls.api}${RESET}`);
  }
  if (envResolution.resolvedUrls.lanApiHint) {
    console.log(
      `  Mobile LAN:  ${DIM}${envResolution.resolvedUrls.lanApiHint} (auto-resolved via Metro host in dev; use adb reverse for Android emulator)${RESET}`,
    );
  }

  if (plan.mode === 'staging') {
    console.log(`  Docker:      ${DIM}skipped (staging mode)${RESET}`);
    console.log(`  Backends:    ${DIM}skipped (staging mode)${RESET}`);
  } else if (plan.skipDeps) {
    console.log(`  Docker:      ${YELLOW}skipped (--skip-deps)${RESET}`);
    console.log(`  Backends:    ${YELLOW}skipped (--skip-deps)${RESET}`);
  } else {
    console.log(
      `  Docker:      ${plan.dockerServices.length ? plan.dockerServices.join(', ') : `${DIM}none${RESET}`}`,
    );
    console.log(
      `  Backends:    ${plan.backendDeps.length ? plan.backendDeps.map((b) => `${b.key} (:${b.port})`).join(', ') : `${DIM}none${RESET}`}`,
    );
    if (plan.checkMigrations) {
      console.log(`  DB Check:    Prisma migration status + schema diff (read-only)`);
    }
  }

  const overrideKeys = Object.keys(envResolution.safeEnvOverrides);
  if (overrideKeys.length > 0) {
    console.log(`  Child Env:`);
    for (const [k, v] of Object.entries(envResolution.safeEnvOverrides)) {
      console.log(`    ${DIM}${k}=${v}${RESET}`);
    }
  }

  for (const warn of envResolution.warnings) {
    console.log(`  ${YELLOW}[WARN]${RESET} ${warn}`);
  }
  console.log('');
}

function formatPortConflictError(appLabel, portCheck) {
  const ownerDesc = portCheck.owner?.pid
    ? `PID ${portCheck.owner.pid}${portCheck.owner.processName ? ` (${portCheck.owner.processName})` : ''}`
    : 'another local process';
  return [
    `Port ${portCheck.port} required by ${appLabel} is already in use by ${ownerDesc}.`,
    'This launcher will NOT terminate external processes automatically.',
    'Stop the conflicting process manually and retry.',
  ].join('\n');
}

async function main() {
  const cli = parseCliArgs(process.argv.slice(2));
  if (cli.help || !cli.app) {
    printHelp();
    process.exit(cli.help ? 0 : 1);
  }

  const target = APP_REGISTRY[cli.app];
  if (!target) {
    throw new Error(
      `Unknown target "${cli.app}". Supported targets: ${SUPPORTED_APPS.join(', ')}.`,
    );
  }

  if (cli.doctor) {
    printDoctorReport(runDoctorChecks(ROOT_DIR));
  }

  let mode = cli.mode;
  if (!mode) {
    if (target.noModePrompt || target.localOnly) {
      mode = 'local';
    } else if (cli.noPrompt) {
      throw new Error(
        `--no-prompt was specified without --mode for "${cli.app}". Pass --mode=local or --mode=staging.`,
      );
    } else {
      mode = await promptForMode(target.label);
    }
  }

  const plan = resolveDependencyPlan(cli.app, mode, { skipDeps: cli.skipDeps });
  const envResolution = resolveAppEnvironment({
    rootDir: ROOT_DIR,
    appKey: cli.app,
    mode,
    apiUrlOverride: cli.apiUrl,
  });

  printStartupPlan(plan, envResolution);

  if (cli.dryRun) {
    console.log(`${GREEN}[DRY RUN]${RESET} Validation passed. Command to execute:`);
    console.log(`  ${plan.target.command.join(' ')}\n`);
    return;
  }

  // Verify target app port before launching anything (non-destructive).
  if (plan.target.port) {
    const targetPortCheck = await checkPortAvailability(plan.target.port);
    if (!targetPortCheck.available) {
      throw new Error(formatPortConflictError(plan.target.label, targetPortCheck));
    }
  }

  const supervisor = new ProcessSupervisor();
  let shuttingDownByUser = false;

  const handleSignal = (sig) => {
    if (shuttingDownByUser) return;
    shuttingDownByUser = true;
    console.log(
      `\n${YELLOW}[STOP]${RESET} Received ${sig}. Stopping launcher-owned processes (shared Docker containers remain running)...`,
    );
    supervisor.stopAll();
    process.exit(0);
  };

  process.once('SIGINT', () => handleSignal('SIGINT'));
  process.once('SIGTERM', () => handleSignal('SIGTERM'));

  try {
    // Serialize shared local dependency startup across terminals to prevent duplicate Core boots / racing migrations.
    if (plan.dockerServices.length > 0 || plan.backendDeps.length > 0 || plan.checkMigrations) {
      const lock = await acquireDependencyLock(ROOT_DIR, {
        ownerLabel: `dev:${plan.target.key}`,
      });
      try {
        if (plan.dockerServices.length > 0) {
          console.log(
            `${CYAN}[1/3]${RESET} Checking Docker daemon and starting required services (${plan.dockerServices.join(', ')})...`,
          );
          ensureDockerDaemonRunning();
          startComposeServices(plan.dockerServices, { rootDir: ROOT_DIR });
          await waitForComposeServicesHealthy(plan.dockerServices, { rootDir: ROOT_DIR });
          console.log(`  ${GREEN}[OK]${RESET} Docker services healthy.`);
        }

        if (plan.checkMigrations) {
          console.log(
            `${CYAN}[2/3]${RESET} Verifying Core PostgreSQL migration & schema state (read-only)...`,
          );
          const mig = verifyCoreDatabaseMigrations({ rootDir: ROOT_DIR });
          if (!mig.ok) {
            throw new Error(
              `${mig.message}\nAction: ${mig.remediation}${mig.details ? `\n\n${mig.details}` : ''}`,
            );
          }
          if (mig.warning) {
            console.log(`  ${YELLOW}[WARN]${RESET} ${mig.warning}`);
          } else {
            console.log(
              `  ${GREEN}[OK]${RESET} Prisma migrations applied and schema matches database.`,
            );
          }
        }

        for (const dep of plan.backendDeps) {
          console.log(
            `${CYAN}[3/3]${RESET} Checking dependency ${dep.label} (${dep.healthUrl})...`,
          );
          const existing = await probeHttpHealth(dep.healthUrl, { timeoutMs: 2_500 });
          if (existing.ok) {
            console.log(
              `  ${GREEN}[OK]${RESET} Reusing already-running healthy ${dep.label} on :${dep.port}.`,
            );
            continue;
          }

          const depPortCheck = await checkPortAvailability(dep.port);
          if (!depPortCheck.available) {
            throw new Error(
              `${formatPortConflictError(dep.label, depPortCheck)}\n(Health check at ${dep.healthUrl} failed, so the existing process on :${dep.port} cannot be reused.)`,
            );
          }

          console.log(`  Starting ${dep.label} (${dep.command.join(' ')})...`);
          const depRecord = supervisor.spawnManaged(dep.key, dep.command, {
            cwd: ROOT_DIR,
            env: process.env,
          });

          await pollUntilReady(() => probeHttpHealth(dep.healthUrl, { timeoutMs: 3_000 }), {
            label: `${dep.label} (${dep.healthUrl})`,
            timeoutMs: dep.healthTimeoutMs || 90_000,
            abortCheck: () =>
              depRecord.exited
                ? `${dep.label} exited unexpectedly with code ${depRecord.exitCode ?? depRecord.signal}`
                : null,
          });
          console.log(`  ${GREEN}[OK]${RESET} ${dep.label} is ready.`);

          // Monitor managed backend dependency after startup
          depRecord.child.once('exit', (code, signal) => {
            if (shuttingDownByUser || supervisor.shuttingDown) return;
            console.error(
              `\n${RED}[ERROR]${RESET} Managed dependency "${dep.label}" exited unexpectedly (code=${code}, signal=${signal}). Stopping ${plan.target.label}...`,
            );
            supervisor.stopAll();
            process.exit(code || 1);
          });
        }
      } finally {
        lock.release();
      }
    }

    if (plan.mode === 'staging') {
      console.log(
        `${YELLOW}${BOLD}====================================================================${RESET}`,
      );
      console.log(
        `${YELLOW}${BOLD}  STAGING MODE ACTIVE — ${plan.target.label} -> ${envResolution.resolvedUrls.api}${RESET}`,
      );
      console.log(
        `${YELLOW}${BOLD}====================================================================${RESET}\n`,
      );
    } else if (plan.target.isMobile) {
      const lan = getLocalLanIpv4Addresses();
      console.log(`${DIM}Mobile networking tips:`);
      console.log(
        `  - Android emulator: run \`pnpm --filter @timmbr/companion android\` (sets adb reverse 8000 & 8025).`,
      );
      if (lan.length > 0) {
        console.log(
          `  - Physical device on same Wi-Fi: Metro auto-rewrites localhost to host LAN IP (detected: ${lan.map((x) => x.address).join(', ')}).`,
        );
      }
      console.log(`${RESET}`);
    }

    console.log(
      `${GREEN}[START]${RESET} Launching ${BOLD}${plan.target.label}${RESET} (${plan.target.command.join(' ')})`,
    );
    console.log(
      `${DIM}Press Ctrl+C to stop launcher-owned processes. Docker logs: \`pnpm infra:logs\`.${RESET}\n`,
    );

    const appRecord = supervisor.spawnManaged(plan.target.key, plan.target.command, {
      cwd: ROOT_DIR,
      env: envResolution.childEnv,
    });

    await new Promise((resolve) => {
      appRecord.child.once('exit', (code, signal) => {
        if (!shuttingDownByUser) {
          supervisor.stopAll();
          process.exitCode = code ?? (signal ? 1 : 0);
        }
        resolve();
      });
    });
  } catch (err) {
    // Cleanup ONLY launcher-owned processes on startup failure; leave shared Docker containers untouched.
    supervisor.stopAll();
    throw err;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`\n${RED}[ERROR]${RESET} ${err.message || err}\n`);
    process.exit(1);
  });
}
