#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

const dumpCandidates = [
  process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : null,
  path.join(ROOT_DIR, 'infra/backups/timmbr-neon.dump'),
  path.join(ROOT_DIR, 'infra/timmbr-neon.dump'),
].filter(Boolean);

const dumpPath = dumpCandidates.find((p) => existsSync(p));

if (!dumpPath) {
  console.error('Could not locate timmbr-neon.dump. Checked:');
  dumpCandidates.forEach((loc) => console.error(`  - ${loc}`));
  console.error('\nUsage: node infra/scripts/restore-neon-dump.mjs [path-to-dump] [db-name]');
  process.exit(1);
}

const targetDb = process.argv[3] || 'timmbr_dev';

console.log(`Found database dump: ${dumpPath}`);
console.log(`Restoring into Docker container "timmbr-postgres" (database: ${targetDb})...`);

const pgRestore = spawn(
  'docker',
  [
    'exec',
    '-i',
    'timmbr-postgres',
    'pg_restore',
    '-U',
    'timmbr',
    '-d',
    targetDb,
    '--clean',
    '--if-exists',
    '--no-owner',
    '--no-privileges',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);

createReadStream(dumpPath).pipe(pgRestore.stdin);

pgRestore.on('close', (code) => {
  if (code === 0 || code === 1) {
    console.log(`PostgreSQL database "${targetDb}" restored from dump.`);
    if (targetDb !== 'timmbr_dev') {
      process.exit(0);
    }
    const coreDir = path.join(ROOT_DIR, 'services/core');
    if (!existsSync(path.join(coreDir, 'prisma'))) {
      process.exit(0);
    }
    console.log('Applying pending Prisma migrations in services/core...');
    const migrate = spawn(
      'pnpm',
      ['--filter', '@timmbr/core', 'exec', 'prisma', 'migrate', 'deploy'],
      {
        cwd: ROOT_DIR,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      },
    );
    migrate.on('close', (migrateCode) => {
      process.exit(migrateCode ?? 1);
    });
  } else {
    console.error(`pg_restore failed with exit code ${code}`);
    process.exit(code ?? 1);
  }
});

pgRestore.on('error', (err) => {
  console.error('Error executing docker command:', err.message);
  process.exit(1);
});
