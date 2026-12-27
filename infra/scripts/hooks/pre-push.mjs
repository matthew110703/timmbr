#!/usr/bin/env node

import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.SKIP_PRE_PUSH === '1') {
  console.warn(
    '[pre-push] SKIP_PRE_PUSH=1 set — bypassing local affected checks (GitHub Actions remains authoritative).',
  );
  process.exit(0);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../..');
const isWin = process.platform === 'win32';

function resolveBase() {
  for (const candidate of ['origin/staging', 'origin/main', 'HEAD~1']) {
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', candidate], {
        cwd: ROOT_DIR,
        stdio: 'ignore',
      });
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

const base = resolveBase();
if (!base) {
  console.log(
    '[pre-push] Initial repository push (no base ref yet) — skipping affected pre-push check.',
  );
  process.exit(0);
}

console.log(`[pre-push] Running affected lint, typecheck, and test against ${base}...`);
const res = spawnSync(
  'pnpm',
  ['exec', 'nx', 'affected', '-t', 'lint', 'typecheck', 'test', `--base=${base}`, '--parallel=3'],
  {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: isWin,
  },
);

if (res.status !== 0) {
  console.error(
    '\n[pre-push] Affected checks failed. Fix issues or push with SKIP_PRE_PUSH=1 if intentional.',
  );
  process.exit(res.status ?? 1);
}
