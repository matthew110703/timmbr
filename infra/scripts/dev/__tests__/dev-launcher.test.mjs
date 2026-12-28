import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  parseCliArgs,
  redactEnvForDisplay,
  resolveAppEnvironment,
  validateApiUrl,
} from '../environment.mjs';
import { resolveDependencyPlan } from '../registry.mjs';
import {
  acquireDependencyLock,
  checkPortAvailability,
  classifyMigrationResults,
  pollUntilReady,
  ProcessSupervisor,
  sleep,
} from '../runtime.mjs';

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timmbr-dev-test-'));
  const profilesDir = path.join(dir, 'infra', 'dev', 'profiles');
  fs.mkdirSync(profilesDir, { recursive: true });
  fs.writeFileSync(
    path.join(profilesDir, 'local.example.json'),
    JSON.stringify({
      mode: 'local',
      coreApiUrl: 'http://localhost:8000',
      companionApiUrl: 'http://localhost:8000/api/v1',
      storefrontUrl: 'http://localhost:3000',
      storefrontDomain: 'localhost:3000',
    }),
  );
  fs.writeFileSync(
    path.join(profilesDir, 'staging.example.json'),
    JSON.stringify({
      mode: 'staging',
      coreApiUrl: 'https://staging-api.timmbr.com',
      companionApiUrl: 'https://staging-api.timmbr.com/api/v1',
      storefrontUrl: 'http://localhost:3000',
      storefrontDomain: 'localhost:3000',
      coreInternalKey: '',
    }),
  );
  return dir;
}

describe('parseCliArgs', () => {
  it('parses app and flags across both direct and pnpm `--` forwarding', () => {
    const parsed = parseCliArgs([
      'storefront',
      '--',
      '--mode=staging',
      '--no-prompt',
      '--dry-run',
      '--api-url=https://staging-api.timmbr.com',
    ]);
    assert.equal(parsed.app, 'storefront');
    assert.equal(parsed.mode, 'staging');
    assert.equal(parsed.noPrompt, true);
    assert.equal(parsed.dryRun, true);
    assert.equal(parsed.apiUrl, 'https://staging-api.timmbr.com');
  });

  it('supports space-separated --mode and rejects invalid modes or unknown flags', () => {
    assert.equal(parseCliArgs(['console', '--mode', 'local']).mode, 'local');
    assert.throws(() => parseCliArgs(['console', '--mode=prod']), /Invalid --mode/);
    assert.throws(() => parseCliArgs(['console', '--bogus']), /Unknown argument/);
  });
});

describe('resolveDependencyPlan', () => {
  it('resolves exact local dependencies without starting unnecessary services', () => {
    const storefrontLocal = resolveDependencyPlan('storefront', 'local');
    assert.deepEqual(storefrontLocal.dockerServices, ['postgres', 'redis', 'mailpit']);
    assert.deepEqual(
      storefrontLocal.backendDeps.map((d) => d.key),
      ['core'],
    );
    assert.equal(storefrontLocal.checkMigrations, true);

    const forgeLocal = resolveDependencyPlan('forge', 'local');
    assert.deepEqual(forgeLocal.dockerServices, ['postgres', 'redis']);
    assert.equal(forgeLocal.backendDeps.length, 0);
    assert.equal(forgeLocal.checkMigrations, false);

    const sbLocal = resolveDependencyPlan('storybook', 'local');
    assert.deepEqual(sbLocal.dockerServices, []);
    assert.deepEqual(sbLocal.backendDeps, []);
  });

  it('starts zero Docker services or local backends in staging mode', () => {
    for (const app of ['storefront', 'console', 'companion']) {
      const plan = resolveDependencyPlan(app, 'staging');
      assert.deepEqual(plan.dockerServices, []);
      assert.deepEqual(plan.backendDeps, []);
      assert.equal(plan.checkMigrations, false);
    }
    assert.throws(() => resolveDependencyPlan('core', 'staging'), /does not support staging mode/);
    assert.throws(() => resolveDependencyPlan('forge', 'staging'), /does not support staging mode/);
  });
});

describe('resolveAppEnvironment & security rules', () => {
  it('blocks production domains in staging mode', () => {
    assert.throws(
      () => validateApiUrl('https://api.timmbr.com', 'staging'),
      /Refusing to use production host/,
    );
    assert.equal(
      validateApiUrl('https://staging-api.timmbr.com/', 'staging'),
      'https://staging-api.timmbr.com',
    );
  });

  it('fails with actionable error when storefront staging.local.json is missing or key too short', () => {
    const rootDir = makeTempWorkspace();
    try {
      assert.throws(
        () =>
          resolveAppEnvironment({ rootDir, appKey: 'storefront', mode: 'staging', baseEnv: {} }),
        /Missing required staging profile: infra\/dev\/profiles\/staging\.local\.json/,
      );

      fs.writeFileSync(
        path.join(rootDir, 'infra', 'dev', 'profiles', 'staging.local.json'),
        JSON.stringify({ mode: 'staging', coreInternalKey: 'too-short' }),
      );
      assert.throws(
        () =>
          resolveAppEnvironment({ rootDir, appKey: 'storefront', mode: 'staging', baseEnv: {} }),
        /at least 32 characters/,
      );
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it('resolves storefront staging env and redacts CORE_INTERNAL_KEY from safe display', () => {
    const rootDir = makeTempWorkspace();
    const secret = 'test-staging-internal-key-at-least-32-chars-long';
    try {
      fs.writeFileSync(
        path.join(rootDir, 'infra', 'dev', 'profiles', 'staging.local.json'),
        JSON.stringify({ mode: 'staging', coreInternalKey: secret }),
      );
      const res = resolveAppEnvironment({
        rootDir,
        appKey: 'storefront',
        mode: 'staging',
        baseEnv: {},
      });
      assert.equal(res.childEnv.CORE_INTERNAL_KEY, secret);
      assert.equal(res.childEnv.CORE_API_URL, 'https://staging-api.timmbr.com');
      assert.equal(res.safeEnvOverrides.CORE_INTERNAL_KEY, '[REDACTED]');
      assert.equal(JSON.stringify(res.safeEnvOverrides).includes(secret), false);
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it('rejects mixed local/staging profile modes', () => {
    const rootDir = makeTempWorkspace();
    try {
      fs.writeFileSync(
        path.join(rootDir, 'infra', 'dev', 'profiles', 'staging.local.json'),
        JSON.stringify({ mode: 'local', coreInternalKey: 'a'.repeat(40) }),
      );
      assert.throws(
        () => resolveAppEnvironment({ rootDir, appKey: 'console', mode: 'staging', baseEnv: {} }),
        /Profile mismatch/,
      );
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it('configures companion staging mode with preview env and /api/v1 suffix', () => {
    const rootDir = makeTempWorkspace();
    try {
      const res = resolveAppEnvironment({
        rootDir,
        appKey: 'companion',
        mode: 'staging',
        baseEnv: {},
      });
      assert.equal(res.childEnv.EXPO_PUBLIC_APP_ENV, 'preview');
      assert.equal(res.childEnv.EXPO_PUBLIC_API_URL, 'https://staging-api.timmbr.com/api/v1');
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it('redacts sensitive environment keys generically', () => {
    const safe = redactEnvForDisplay({
      NEXT_PUBLIC_API_URL: 'https://staging-api.timmbr.com',
      JWT_ACCESS_SECRET: 'super-secret',
      RENDER_API_KEY: 'rnd_123',
    });
    assert.equal(safe.NEXT_PUBLIC_API_URL, 'https://staging-api.timmbr.com');
    assert.equal(safe.JWT_ACCESS_SECRET, '[REDACTED]');
    assert.equal(safe.RENDER_API_KEY, '[REDACTED]');
  });
});

describe('runtime controls: locks, health polling, migrations, ports, supervisor', () => {
  it('serializes concurrent startup via advisory lock and recovers stale dead-PID locks', async () => {
    const lockDir = fs.mkdtempSync(path.join(os.tmpdir(), 'timmbr-lock-test-'));
    try {
      const lock1 = await acquireDependencyLock('workspace-a', { lockDir, timeoutMs: 2_000 });
      let secondAcquired = false;
      const p2 = acquireDependencyLock('workspace-a', {
        lockDir,
        timeoutMs: 2_000,
        pollIntervalMs: 30,
      }).then((lock2) => {
        secondAcquired = true;
        return lock2;
      });

      await sleep(80);
      assert.equal(secondAcquired, false);
      lock1.release();

      const lock2 = await p2;
      assert.equal(secondAcquired, true);
      lock2.release();

      // Simulate a stale lock from a dead PID
      fs.writeFileSync(
        lock1.lockPath,
        JSON.stringify({
          pid: 999_999_999,
          owner: 'crashed',
          acquiredAt: new Date(0).toISOString(),
        }),
      );
      const lock3 = await acquireDependencyLock('workspace-a', { lockDir, timeoutMs: 1_000 });
      lock3.release();
    } finally {
      fs.rmSync(lockDir, { recursive: true, force: true });
    }
  });

  it('handles pollUntilReady success, bounded timeout, and early abort', async () => {
    let attempts = 0;
    const ok = await pollUntilReady(
      async () => {
        attempts += 1;
        return attempts >= 3 ? { ok: true } : { ok: false, status: 503 };
      },
      { label: 'core', timeoutMs: 2_000, initialDelayMs: 10, maxDelayMs: 20 },
    );
    assert.equal(ok.ok, true);
    assert.equal(attempts, 3);

    await assert.rejects(
      () =>
        pollUntilReady(async () => ({ ok: false, error: 'ECONNREFUSED' }), {
          label: 'core',
          timeoutMs: 40,
          initialDelayMs: 15,
          maxDelayMs: 20,
        }),
      /Timed out waiting for core/,
    );

    await assert.rejects(
      () =>
        pollUntilReady(async () => ({ ok: false }), {
          label: 'core',
          timeoutMs: 5_000,
          abortCheck: () => 'process crashed with code 1',
        }),
      /process crashed with code 1/,
    );
  });

  it('distinguishes pending migrations, failed migrations, and schema drift', () => {
    const pending = classifyMigrationResults({
      statusResult: {
        status: 1,
        stdout: 'Following migrations have not yet been applied:',
        stderr: '',
      },
      diffResult: null,
    });
    assert.equal(pending.ok, false);
    assert.equal(pending.kind, 'pending_migrations');

    const failed = classifyMigrationResults({
      statusResult: { status: 1, stdout: '', stderr: 'The `20261104` failed migration...' },
      diffResult: null,
    });
    assert.equal(failed.ok, false);
    assert.equal(failed.kind, 'failed_migration');

    const drift = classifyMigrationResults({
      statusResult: { status: 0, stdout: 'Database schema is up to date!', stderr: '' },
      diffResult: { status: 2, stdout: 'ALTER TABLE ...', stderr: '' },
    });
    assert.equal(drift.ok, false);
    assert.equal(drift.kind, 'schema_drift');

    const clean = classifyMigrationResults({
      statusResult: { status: 0, stdout: 'Database schema is up to date!', stderr: '' },
      diffResult: { status: 0, stdout: '', stderr: '' },
    });
    assert.equal(clean.ok, true);
    assert.equal(clean.kind, 'clean');
  });

  it('detects real occupied TCP ports without killing the owner', async () => {
    const server = net.createServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    try {
      const check = await checkPortAvailability(port, {
        findOwner: () => ({ pid: 4242, processName: 'node' }),
      });
      assert.equal(check.available, false);
      assert.equal(check.port, port);
      assert.equal(check.owner.pid, 4242);
      // Confirm our listener was never closed or killed
      assert.equal(server.listening, true);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('terminates only launcher-owned child processes on stopAll()', () => {
    const killed = [];
    const fakeSpawn = () => {
      const ee = new EventEmitter();
      ee.pid = 1000 + killed.length + Math.floor(Math.random() * 100);
      ee.kill = () => {};
      return ee;
    };
    const supervisor = new ProcessSupervisor({
      spawnImpl: fakeSpawn,
      killTreeImpl: (pid, rec) => {
        killed.push(rec.name);
        rec.exited = true;
      },
    });
    supervisor.spawnManaged('core', ['node', '-v']);
    supervisor.spawnManaged('storefront', ['node', '-v']);
    supervisor.stopAll();
    // Reverse startup order: app stopped before backend dependency
    assert.deepEqual(killed, ['storefront', 'core']);
  });
});
