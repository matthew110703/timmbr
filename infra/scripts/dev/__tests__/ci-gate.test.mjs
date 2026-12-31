import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeAffectedOutputs } from '../../ci/affected-targets.mjs';
import { evaluateGate } from '../../ci/evaluate-gate.mjs';

describe('affected-targets.mjs (Phase 4 CI planner)', () => {
  it('marks only storefront affected for a storefront-only change', () => {
    const out = computeAffectedOutputs({
      projects: ['@timmbr/storefront'],
      changedFiles: ['apps/storefront/src/app/(store)/page.tsx'],
      diffReliable: true,
      fallbackAll: false,
    });
    assert.equal(out.expect_js, 'true');
    assert.equal(out.expect_smoke, 'true');
    assert.equal(out.expect_prisma, 'false');
    assert.equal(out.expect_rust, 'false');
    assert.equal(out.expect_infra, 'false');
    assert.equal(out.deploy_storefront, 'true');
    assert.equal(out.deploy_core, 'false');
    assert.equal(out.deploy_forge, 'false');
  });

  it('triggers infra and workflow checks on .github/workflows changes without deploying services', () => {
    const out = computeAffectedOutputs({
      projects: [],
      changedFiles: ['.github/workflows/pr-validation.yml'],
      diffReliable: true,
      fallbackAll: false,
    });
    assert.equal(out.has_workflow_changes, 'true');
    assert.equal(out.expect_infra, 'true');
    assert.equal(out.expect_js, 'false');
    assert.equal(out.deploy_storefront, 'false');
    assert.equal(out.deploy_core, 'false');
  });

  it('triggers broad JS and infra checks on root eslint.config.mjs changes', () => {
    const out = computeAffectedOutputs({
      projects: [],
      changedFiles: ['eslint.config.mjs'],
      diffReliable: true,
      fallbackAll: false,
    });
    assert.equal(out.has_root_config_changes, 'true');
    assert.equal(out.expect_js, 'true');
    assert.equal(out.expect_infra, 'true');
  });

  it('triggers Rust checks on root Cargo.lock or rust-toolchain.toml changes', () => {
    const out = computeAffectedOutputs({
      projects: [],
      changedFiles: ['rust-toolchain.toml'],
      diffReliable: true,
      fallbackAll: false,
    });
    assert.equal(out.expect_rust, 'true');
    assert.equal(out.forge_affected, 'true');
  });

  it('falls back broadly when NX_BASE or git diff is unreliable', () => {
    const out = computeAffectedOutputs({
      projects: [],
      changedFiles: [],
      diffReliable: false,
      fallbackAll: true,
    });
    assert.equal(out.fallback_all, 'true');
    assert.equal(out.expect_js, 'true');
    assert.equal(out.expect_rust, 'true');
    assert.equal(out.expect_prisma, 'true');
    assert.equal(out.expect_smoke, 'true');
    assert.equal(out.expect_infra, 'true');
  });

  it('skips deploy flags for docs-only changes while still running infra checks for .agents/', () => {
    const out = computeAffectedOutputs({
      projects: ['@timmbr/storefront'],
      changedFiles: ['apps/storefront/AGENTS.md', '.agents/INDEX.md'],
      diffReliable: true,
      fallbackAll: false,
    });
    assert.equal(out.only_docs_changed, 'true');
    assert.equal(out.expect_infra, 'true');
    assert.equal(out.deploy_storefront, 'false');
  });
});

describe('evaluate-gate.mjs (fail-closed CI gate)', () => {
  it('passes when all expected jobs succeed and unaffected jobs are skipped', () => {
    const verdict = evaluateGate({
      planResult: 'success',
      jobs: [
        { name: 'security-and-workflows', expected: true, result: 'success' },
        { name: 'js-checks', expected: true, result: 'success' },
        { name: 'rust-checks', expected: false, result: 'skipped' },
      ],
    });
    assert.equal(verdict.ok, true);
    assert.deepEqual(verdict.errors, []);
  });

  it('FAILS when an expected job is unexpectedly skipped (prevents fail-open bypass)', () => {
    const verdict = evaluateGate({
      planResult: 'success',
      jobs: [
        { name: 'security-and-workflows', expected: true, result: 'success' },
        { name: 'storefront-smoke', expected: true, result: 'skipped' },
      ],
    });
    assert.equal(verdict.ok, false);
    assert.match(verdict.errors[0], /storefront-smoke.*skipped/);
  });

  it('FAILS when a required job is cancelled, failed, or missing, or when plan fails', () => {
    const cancelled = evaluateGate({
      planResult: 'success',
      jobs: [{ name: 'js-checks', expected: true, result: 'cancelled' }],
    });
    assert.equal(cancelled.ok, false);

    const missing = evaluateGate({
      planResult: 'success',
      jobs: [{ name: 'js-checks', expected: true, result: '' }],
    });
    assert.equal(missing.ok, false);

    const badPlan = evaluateGate({
      planResult: 'failure',
      jobs: [{ name: 'security-and-workflows', expected: true, result: 'success' }],
    });
    assert.equal(badPlan.ok, false);
  });
});
