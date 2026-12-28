import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../../..');

function readLines(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8').split(/\r?\n/);
}

function collectMarkdownFiles(dirRel) {
  const full = path.join(ROOT_DIR, dirRel);
  if (!fs.existsSync(full)) return [];
  const results = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const childRel = path.join(dirRel, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'checkpoints') continue;
      results.push(...collectMarkdownFiles(childRel));
    } else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdc')) {
      results.push(childRel);
    }
  }
  return results;
}

describe('Phase 3 AI agent environment structural hygiene', () => {
  it('keeps root AGENTS.md concise (<= 150 lines) and tool adapters thin (<= 15 lines)', () => {
    const rootLines = readLines('AGENTS.md').length;
    assert.ok(rootLines <= 150, `AGENTS.md has ${rootLines} lines (budget <= 150)`);

    const claudeLines = readLines('CLAUDE.md').length;
    assert.ok(claudeLines <= 15, `CLAUDE.md has ${claudeLines} lines (budget <= 15)`);

    const cursorLines = readLines('.cursor/rules/timmbr.mdc').length;
    assert.ok(
      cursorLines <= 15,
      `.cursor/rules/timmbr.mdc has ${cursorLines} lines (budget <= 15)`,
    );
  });

  it('ensures thin adapters point to AGENTS.md and .agents/INDEX.md without duplicating rules', () => {
    for (const adapter of ['CLAUDE.md', '.cursor/rules/timmbr.mdc']) {
      const content = fs.readFileSync(path.join(ROOT_DIR, adapter), 'utf8');
      assert.match(content, /AGENTS\.md/);
      assert.match(content, /\.agents\/INDEX\.md/);
    }
  });

  it('resolves every referenced repo path in .agents/INDEX.md to an existing file', () => {
    const indexContent = fs.readFileSync(path.join(ROOT_DIR, '.agents/INDEX.md'), 'utf8');
    const pathMatches = indexContent.matchAll(
      /`((?:\.agents|apps|services|packages|docs|infra)\/[A-Za-z0-9._/-]+\.(?:md|mjs|ts|json))`/g,
    );
    const checked = new Set();
    for (const match of pathMatches) {
      const rel = match[1];
      if (rel.includes('<') || rel.includes('*')) continue;
      checked.add(rel);
      assert.ok(
        fs.existsSync(path.join(ROOT_DIR, rel)),
        `Broken reference in .agents/INDEX.md: ${rel}`,
      );
    }
    assert.ok(checked.size >= 25, `Expected >= 25 indexed paths, found ${checked.size}`);
  });

  it('contains zero obsolete packages/motion references across .agents/', () => {
    const files = ['AGENTS.md', ...collectMarkdownFiles('.agents')];
    for (const rel of files) {
      const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
      assert.equal(
        /(?<![a-z-])packages\/motion\b/.test(content),
        false,
        `Obsolete packages/motion reference found in ${rel}`,
      );
    }
  });

  it('gitignores .agents/state/checkpoints/ while keeping checkpoint.template.md tracked', () => {
    const out = execFileSync('git', ['check-ignore', '.agents/state/checkpoints/sample-task.md'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    }).trim();
    assert.equal(out, '.agents/state/checkpoints/sample-task.md');
    assert.ok(fs.existsSync(path.join(ROOT_DIR, '.agents/state/checkpoint.template.md')));
  });
});
