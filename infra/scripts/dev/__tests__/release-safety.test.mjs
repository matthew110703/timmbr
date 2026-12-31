import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  evaluateStaleRelease,
  evaluateStagingProvenance,
  validateCiOkCheckRuns,
  validateWorkflowRunBoundary,
  verifyReleaseContentEquivalence,
} from '../../ci/release-safety.mjs';

const SHA_A = '1111111111111111111111111111111111111111';
const SHA_B = '2222222222222222222222222222222222222222';
const TREE_X = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const TREE_Y = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

describe('validateWorkflowRunBoundary (workflow_run security boundary)', () => {
  const validInput = {
    workflowId: 471833872,
    expectedWorkflowId: 471833872,
    repositoryFullName: 'matthew110703/timmbr',
    expectedRepository: 'matthew110703/timmbr',
    headBranch: 'staging',
    expectedBranch: 'staging',
    event: 'push',
    conclusion: 'success',
    headSha: SHA_A,
  };

  it('accepts a valid push-triggered PR Validation run on the expected branch', () => {
    const res = validateWorkflowRunBoundary(validInput);
    assert.equal(res.ok, true);
    assert.deepEqual(res.errors, []);
  });

  it('rejects manual workflow_dispatch runs so manual runs can never authorize deployment', () => {
    const res = validateWorkflowRunBoundary({ ...validInput, event: 'workflow_dispatch' });
    assert.equal(res.ok, false);
    assert.match(res.errors.join(' '), /workflow_dispatch/);
  });

  it('rejects pull_request, wrong workflow_id, fork repository, wrong branch, and non-success runs', () => {
    const res = validateWorkflowRunBoundary({
      ...validInput,
      workflowId: 999999,
      repositoryFullName: 'evil/timmbr',
      headBranch: 'feat/hack',
      event: 'pull_request',
      conclusion: 'failure',
      headSha: 'not-a-sha',
    });
    assert.equal(res.ok, false);
    assert.equal(res.errors.length, 6);
  });
});

describe('validateCiOkCheckRuns (exact-SHA CI OK verification)', () => {
  it('passes when the latest GitHub Actions CI OK check run concluded success', () => {
    const res = validateCiOkCheckRuns([
      {
        id: 10,
        name: 'CI OK',
        status: 'completed',
        conclusion: 'failure',
        completed_at: '2026-12-31T08:00:00Z',
        app: { slug: 'github-actions' },
      },
      {
        id: 11,
        name: 'CI OK',
        status: 'completed',
        conclusion: 'success',
        completed_at: '2026-12-31T08:05:00Z',
        app: { slug: 'github-actions' },
      },
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.checkRunId, 11);
  });

  it('rejects missing, failed, in-progress, or non-github-actions spoofed CI OK check runs', () => {
    assert.equal(validateCiOkCheckRuns([]).ok, false);
    assert.equal(
      validateCiOkCheckRuns([
        {
          id: 12,
          name: 'CI OK',
          status: 'completed',
          conclusion: 'success',
          app: { slug: 'third-party-bot' },
        },
      ]).ok,
      false,
    );
    assert.equal(
      validateCiOkCheckRuns([
        {
          id: 13,
          name: 'CI OK',
          status: 'completed',
          conclusion: 'failure',
          app: { slug: 'github-actions' },
        },
      ]).ok,
      false,
    );
  });
});

describe('evaluateStaleRelease (deployment ordering & post-approval stale protection)', () => {
  it('allows deployment when candidate matches current branch HEAD and is not superseded', () => {
    const res = evaluateStaleRelease({
      candidateSha: SHA_B,
      branchHeadSha: SHA_B,
      latestSuccessfulDeploymentSha: SHA_A,
      candidateIsAncestorOfLatestDeployed: false,
    });
    assert.equal(res.stale, false);
  });

  it('blocks superseded runs when branch HEAD advanced (e.g. while waiting for approval)', () => {
    const res = evaluateStaleRelease({
      candidateSha: SHA_A,
      branchHeadSha: SHA_B,
    });
    assert.equal(res.stale, true);
    assert.match(res.reason, /superseded/);
  });

  it('blocks candidates that are ancestors of a newer already-deployed commit', () => {
    const res = evaluateStaleRelease({
      candidateSha: SHA_A,
      branchHeadSha: SHA_A,
      latestSuccessfulDeploymentSha: SHA_B,
      candidateIsAncestorOfLatestDeployed: true,
    });
    assert.equal(res.stale, true);
    assert.match(res.reason, /ancestor/);
  });
});

describe('evaluateStagingProvenance (staging deploy + health/smoke verification)', () => {
  it('passes when latest staging deployment for stagingSha succeeded with health_smoke_passed=true', () => {
    const res = evaluateStagingProvenance({
      stagingSha: SHA_A,
      deploymentsWithStatuses: [
        {
          deployment: {
            id: 501,
            environment: 'staging',
            sha: SHA_A,
            created_at: '2026-12-31T08:10:00Z',
            payload: { health_smoke_passed: true, validation_run_id: '999' },
          },
          statuses: [{ state: 'success' }],
        },
      ],
    });
    assert.equal(res.ok, true);
    assert.equal(res.stagingDeploymentId, 501);
  });

  it('blocks promotion if staging deployment failed or lacked verified health/smoke provenance', () => {
    const failed = evaluateStagingProvenance({
      stagingSha: SHA_A,
      deploymentsWithStatuses: [
        {
          deployment: {
            id: 502,
            environment: 'staging',
            sha: SHA_A,
            created_at: '2026-12-31T08:15:00Z',
            payload: { health_smoke_passed: false },
          },
          statuses: [{ state: 'failure' }],
        },
      ],
    });
    assert.equal(failed.ok, false);

    const missingSmoke = evaluateStagingProvenance({
      stagingSha: SHA_A,
      deploymentsWithStatuses: [
        {
          deployment: {
            id: 503,
            environment: 'staging',
            sha: SHA_A,
            created_at: '2026-12-31T08:20:00Z',
            payload: {},
          },
          statuses: [{ state: 'success' }],
        },
      ],
    });
    assert.equal(missingSmoke.ok, false);
    assert.match(missingSmoke.reason, /health_smoke_passed/);
  });
});

describe('verifyReleaseContentEquivalence (staging -> main merge/squash SHA handling)', () => {
  it('accepts identical fast-forward SHA, merge-commit different SHA, and squash-merge identical tree', () => {
    assert.equal(
      verifyReleaseContentEquivalence({
        stagingSha: SHA_A,
        mainSha: SHA_A,
        stagingTreeSha: TREE_X,
        mainTreeSha: TREE_X,
        stagingIsAncestorOfMain: true,
      }).mode,
      'fast-forward-identical-sha',
    );

    const mergeRes = verifyReleaseContentEquivalence({
      stagingSha: SHA_A,
      mainSha: SHA_B,
      stagingTreeSha: TREE_X,
      mainTreeSha: TREE_X,
      stagingIsAncestorOfMain: true,
      isMergeFromStaging: true,
    });
    assert.equal(mergeRes.ok, true);
    assert.equal(mergeRes.mode, 'merge-commit-verified-tree');

    const squashRes = verifyReleaseContentEquivalence({
      stagingSha: SHA_A,
      mainSha: SHA_B,
      stagingTreeSha: TREE_X,
      mainTreeSha: TREE_X,
      stagingIsAncestorOfMain: false,
      isMergeFromStaging: false,
    });
    assert.equal(squashRes.ok, true);
    assert.equal(squashRes.mode, 'squash-or-rebase-verified-tree');
  });

  it('FAILS CLOSED when main introduces unvalidated tree differences absent from staging', () => {
    const res = verifyReleaseContentEquivalence({
      stagingSha: SHA_A,
      mainSha: SHA_B,
      stagingTreeSha: TREE_X,
      mainTreeSha: TREE_Y,
      stagingIsAncestorOfMain: true,
      isMergeFromStaging: true,
    });
    assert.equal(res.ok, false);
    assert.match(res.reason, /Release content mismatch/);
  });
});
