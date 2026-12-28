import { execFileSync, spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { COMPOSE_FILE, ROOT_DIR } from '../infra.mjs';

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

/**
 * Advisory lockfile to prevent concurrent dependency startup and racing migrations
 * when two terminals start apps simultaneously. Recovers automatically from stale locks.
 */
export async function acquireDependencyLock(
  lockKey,
  {
    lockDir = path.join(os.tmpdir(), 'timmbr-dev-locks'),
    timeoutMs = 120_000,
    pollIntervalMs = 250,
    staleMs = 180_000,
    ownerLabel = 'dev-launcher',
  } = {},
) {
  fs.mkdirSync(lockDir, { recursive: true });
  const hash = crypto.createHash('sha1').update(lockKey).digest('hex').slice(0, 12);
  const lockPath = path.join(lockDir, `timmbr-deps-${hash}.lock`);
  const deadline = Date.now() + timeoutMs;
  let notifiedWaiting = false;

  while (true) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      const payload = JSON.stringify({
        pid: process.pid,
        owner: ownerLabel,
        acquiredAt: new Date().toISOString(),
      });
      fs.writeFileSync(fd, payload, 'utf8');
      fs.closeSync(fd);

      let released = false;
      return {
        lockPath,
        release() {
          if (released) return;
          released = true;
          try {
            fs.unlinkSync(lockPath);
          } catch {
            // already removed
          }
        },
      };
    } catch (err) {
      if (err?.code !== 'EEXIST') throw err;

      // Inspect existing lock for staleness (dead PID or expired age).
      let stale = false;
      let existing = null;
      try {
        existing = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
        const ageMs = Date.now() - Date.parse(existing.acquiredAt || 0);
        if (!isProcessAlive(existing.pid) || (Number.isFinite(ageMs) && ageMs > staleMs)) {
          stale = true;
        }
      } catch {
        // Corrupt/partial lockfile — check mtime before reclaiming
        try {
          const stat = fs.statSync(lockPath);
          if (Date.now() - stat.mtimeMs > 5_000) stale = true;
        } catch {
          stale = true;
        }
      }

      if (stale) {
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // race with another waiter
        }
        continue;
      }

      if (Date.now() >= deadline) {
        throw new Error(
          `Timed out waiting for concurrent dev startup lock (${lockPath}, held by PID ${existing?.pid ?? 'unknown'} / ${existing?.owner ?? 'unknown'}).`,
        );
      }

      if (!notifiedWaiting) {
        console.log(
          `  [WAIT] Another terminal (PID ${existing?.pid ?? 'unknown'}) is starting shared dependencies — waiting cleanly...`,
        );
        notifiedWaiting = true;
      }
      await sleep(pollIntervalMs);
    }
  }
}

/**
 * Checks whether a local TCP port is free without modifying or killing any process.
 */
export function isPortInUse(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (err) => {
      if (err?.code === 'EADDRINUSE') resolve(true);
      else resolve(false);
    });
    server.once('listening', () => {
      server.close(() => resolve(false));
    });
    server.listen(port, host);
  });
}

/**
 * Best-effort non-destructive lookup of the process listening on a local port.
 */
export function inspectPortOwner(port) {
  try {
    if (process.platform === 'win32') {
      const out = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          `$c = Get-NetTCPConnection -LocalPort ${Number(port)} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; Write-Output "$($c.OwningProcess) $($p.ProcessName)" }`,
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
      ).trim();
      if (out) {
        const [pid, ...nameParts] = out.split(/\s+/);
        return { pid: Number(pid) || null, processName: nameParts.join(' ') || null };
      }
      return null;
    }

    const out = execFileSync('lsof', ['-nP', `-iTCP:${Number(port)}`, '-sTCP:LISTEN', '-t'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (out) {
      const pid = Number(out.split(/\r?\n/)[0]);
      return { pid: Number.isFinite(pid) ? pid : null, processName: null };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Checks port availability and returns a detailed conflict report without ever killing processes.
 */
export async function checkPortAvailability(
  port,
  { probePort = isPortInUse, findOwner = inspectPortOwner } = {},
) {
  const occupied = await probePort(port);
  if (!occupied) {
    return { available: true, port, owner: null };
  }
  const owner = findOwner(port);
  return { available: false, port, owner };
}

/**
 * Probes an HTTP health/readiness endpoint with a bounded timeout.
 */
export async function probeHttpHealth(url, { timeoutMs = 3_000, fetchImpl = fetch } = {}) {
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      signal: AbortSignal.timeout(timeoutMs),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, status: null, error: err?.message || String(err) };
  }
}

/**
 * Polls an arbitrary readiness predicate with bounded timeout and backoff.
 */
export async function pollUntilReady(
  checkFn,
  {
    label = 'service',
    timeoutMs = 60_000,
    initialDelayMs = 500,
    maxDelayMs = 2_500,
    sleepFn = sleep,
    nowFn = Date.now,
    abortCheck = null,
  } = {},
) {
  const startedAt = nowFn();
  const deadline = startedAt + timeoutMs;
  let delayMs = initialDelayMs;
  let lastError = null;

  while (true) {
    if (abortCheck) {
      const abortReason = abortCheck();
      if (abortReason) {
        throw new Error(`${label} failed before becoming ready: ${abortReason}`);
      }
    }

    const result = await checkFn();
    if (result?.ok) {
      return { ok: true, elapsedMs: nowFn() - startedAt };
    }
    lastError = result?.error || (result?.status ? `HTTP ${result.status}` : 'not ready');

    if (nowFn() >= deadline) {
      const elapsedSec = ((nowFn() - startedAt) / 1000).toFixed(1);
      throw new Error(
        `Timed out waiting for ${label} after ${elapsedSec}s (last check: ${lastError}).`,
      );
    }

    await sleepFn(delayMs);
    delayMs = Math.min(maxDelayMs, Math.round(delayMs * 1.4));
  }
}

export function ensureDockerDaemonRunning() {
  try {
    execFileSync('docker', ['--version'], { stdio: 'ignore' });
  } catch {
    throw new Error(
      'Docker CLI is not installed or not on PATH. Install Docker Desktop (or Docker Engine) before running Local mode.',
    );
  }
  try {
    execFileSync('docker', ['info'], { stdio: 'ignore' });
  } catch {
    throw new Error(
      'Docker daemon is not running. Start Docker Desktop and wait for it to finish initializing, then retry (or use --mode=staging for frontend apps).',
    );
  }
}

export function startComposeServices(
  services,
  { rootDir = ROOT_DIR, composeFile = COMPOSE_FILE } = {},
) {
  if (!services || services.length === 0) return;
  const res = spawnSync('docker', ['compose', '-f', composeFile, 'up', '-d', ...services], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    throw new Error(
      `docker compose up -d ${services.join(' ')} failed with exit code ${res.status ?? 1}.`,
    );
  }
}

export function getComposeServiceLogs(
  service,
  { rootDir = ROOT_DIR, composeFile = COMPOSE_FILE, tail = 40 } = {},
) {
  try {
    return execFileSync(
      'docker',
      ['compose', '-f', composeFile, 'logs', '--no-color', `--tail=${tail}`, service],
      { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim();
  } catch {
    return '';
  }
}

export async function waitForComposeServicesHealthy(
  services,
  { rootDir = ROOT_DIR, composeFile = COMPOSE_FILE, timeoutMs = 60_000 } = {},
) {
  for (const svc of services) {
    try {
      await pollUntilReady(
        () => {
          try {
            const containerId = execFileSync(
              'docker',
              ['compose', '-f', composeFile, 'ps', '-q', svc],
              { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
            ).trim();
            if (!containerId) {
              return { ok: false, error: 'container not created' };
            }
            const inspectRaw = execFileSync(
              'docker',
              [
                'inspect',
                '--format',
                '{{.State.Status}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}',
                containerId,
              ],
              { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
            ).trim();
            const [state, health] = inspectRaw.split('|');
            if (state === 'exited' || state === 'dead') {
              return { ok: false, error: `container state=${state}` };
            }
            if (health === 'healthy') {
              return { ok: true };
            }
            if (health === 'none' && state === 'running') {
              return { ok: true };
            }
            return { ok: false, error: `state=${state}, health=${health}` };
          } catch (err) {
            return { ok: false, error: err.message };
          }
        },
        { label: `Docker service "${svc}"`, timeoutMs },
      );
    } catch (err) {
      const logs = getComposeServiceLogs(svc, { rootDir, composeFile });
      const details = logs ? `\n--- Recent logs (${svc}) ---\n${logs}\n---` : '';
      throw new Error(`${err.message}${details}`);
    }
  }
}

/**
 * Classifies read-only Prisma migration & drift check outputs cleanly,
 * distinguishing pending/failed migrations from actual schema drift.
 */
export function classifyMigrationResults({ statusResult, diffResult }) {
  const statusCombined = `${statusResult.stdout || ''}\n${statusResult.stderr || ''}`;
  const diffCombined = `${diffResult?.stdout || ''}\n${diffResult?.stderr || ''}`;

  if (statusResult.status !== 0) {
    if (/have not yet been applied|Following migration.*not.*applied/i.test(statusCombined)) {
      return {
        ok: false,
        kind: 'pending_migrations',
        message: 'Local database has pending Prisma migrations that have not been applied.',
        remediation: 'Run: pnpm --filter @timmbr/core db:migrate',
        details: statusCombined.trim(),
      };
    }
    if (/failed migration/i.test(statusCombined)) {
      return {
        ok: false,
        kind: 'failed_migration',
        message: 'Local database has a failed Prisma migration recorded in _prisma_migrations.',
        remediation:
          'Inspect _prisma_migrations and resolve manually with `pnpm --filter @timmbr/core exec prisma migrate resolve` (never auto-reset without confirming data safety).',
        details: statusCombined.trim(),
      };
    }
    return {
      ok: false,
      kind: 'database_unreachable_or_error',
      message: 'Unable to verify Prisma migration status against the local database.',
      remediation:
        'Check services/core/.env DATABASE_URL and PostgreSQL connectivity, then run: pnpm --filter @timmbr/core exec prisma migrate status',
      details: statusCombined.trim(),
    };
  }

  if (diffResult && diffResult.status === 2) {
    return {
      ok: false,
      kind: 'schema_drift',
      message:
        'Schema drift detected: Prisma schema in services/core/prisma differs from the live local database even though migrations are up to date.',
      remediation:
        'Review schema changes and create a migration with `pnpm --filter @timmbr/core db:migrate` (do not run destructive resets on data you need).',
      details: diffCombined.trim(),
    };
  }

  if (diffResult && diffResult.status !== 0) {
    return {
      ok: true,
      kind: 'migrations_ok_drift_skipped',
      warning: `Migrations are applied, but full schema drift check did not complete (exit ${diffResult.status}): ${diffCombined.trim().split(/\r?\n/)[0] || 'unknown error'}.`,
    };
  }

  return { ok: true, kind: 'clean' };
}

function runPnpmCommand(args, { cwd = ROOT_DIR, env = process.env } = {}) {
  if (process.platform === 'win32') {
    return spawnSync('cmd.exe', ['/d', '/s', '/c', 'pnpm', ...args], {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }
  return spawnSync('pnpm', args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * Runs read-only Prisma migration status + schema diff against services/core.
 * Never mutates data or executes destructive resets.
 */
export function verifyCoreDatabaseMigrations({ rootDir = ROOT_DIR, env = process.env } = {}) {
  const statusResult = runPnpmCommand(
    ['--filter', '@timmbr/core', 'exec', 'prisma', 'migrate', 'status'],
    {
      cwd: rootDir,
      env,
    },
  );

  if (statusResult.status !== 0) {
    return classifyMigrationResults({ statusResult, diffResult: null });
  }

  const diffResult = runPnpmCommand(
    [
      '--filter',
      '@timmbr/core',
      'exec',
      'prisma',
      'migrate',
      'diff',
      '--from-config-datasource',
      '--to-schema',
      'prisma',
      '--exit-code',
    ],
    { cwd: rootDir, env },
  );

  return classifyMigrationResults({ statusResult, diffResult });
}

/**
 * Supervises only child processes spawned by this launcher instance.
 * Guarantees clean tree termination on Ctrl+C, child exit, or startup failure,
 * without ever stopping Docker containers or external processes.
 */
export class ProcessSupervisor {
  constructor({ spawnImpl = spawn, killTreeImpl = null } = {}) {
    this.spawnImpl = spawnImpl;
    this.killTreeImpl = killTreeImpl;
    this.children = new Map();
    this.shuttingDown = false;
  }

  spawnManaged(name, commandParts, { cwd = ROOT_DIR, env = process.env, stdio = 'inherit' } = {}) {
    const [bin, ...args] = commandParts;
    let child;
    if (process.platform === 'win32' && (bin === 'pnpm' || bin === 'npx' || bin === 'npm')) {
      child = this.spawnImpl('cmd.exe', ['/d', '/s', '/c', bin, ...args], {
        cwd,
        env,
        stdio,
        windowsHide: false,
      });
    } else {
      child = this.spawnImpl(bin, args, {
        cwd,
        env,
        stdio,
        detached: process.platform !== 'win32',
      });
    }

    const record = {
      name,
      child,
      exited: false,
      exitCode: null,
      signal: null,
    };

    child.once('exit', (code, signal) => {
      record.exited = true;
      record.exitCode = code;
      record.signal = signal;
    });

    this.children.set(name, record);
    return record;
  }

  terminateChild(record) {
    if (!record || record.exited || !record.child?.pid) return;
    if (this.killTreeImpl) {
      this.killTreeImpl(record.child.pid, record);
      return;
    }
    const pid = record.child.pid;
    try {
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        try {
          process.kill(-pid, 'SIGTERM');
        } catch {
          record.child.kill('SIGTERM');
        }
      }
    } catch {
      // process already gone
    }
  }

  stopAll() {
    if (this.shuttingDown) return;
    this.shuttingDown = true;
    const records = Array.from(this.children.values()).reverse();
    for (const record of records) {
      this.terminateChild(record);
    }
  }
}
