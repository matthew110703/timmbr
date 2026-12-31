#!/usr/bin/env node

/**
 * Release safety verification & provenance recorder for Phase 5 deployment workflows.
 *
 * Enforces:
 * 1. Hardened workflow_run security boundary (immutable workflow_id, repo, branch, push event,
 *    conclusion, and explicit GitHub Check Runs verification of `CI OK == success` on exact SHA).
 * 2. Stale-run & deployment ordering protection (branch HEAD check + newer deployment check),
 *    executed both pre-deploy and post-approval for production.
 * 3. Production promotion eligibility: verifies source `staging` commit passed staging deploy +
 *    health/smoke checks, verifies git ancestry and exact tree equivalence across merge/squash SHAs.
 * 4. GitHub Deployment & provenance recording with exact deployed SHA, validation run ID, and
 *    per-target deployment URLs/IDs.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../..');

export const PR_VALIDATION_WORKFLOW_PATH = '.github/workflows/pr-validation.yml';
export const REQUIRED_CHECK_NAME = 'CI OK';

/**
 * Validates the triggering workflow_run boundary before trusting any deployment event.
 */
export function validateWorkflowRunBoundary({
  workflowId,
  expectedWorkflowId,
  repositoryFullName,
  expectedRepository,
  headBranch,
  expectedBranch,
  event,
  conclusion,
  headSha,
}) {
  const errors = [];

  if (!expectedWorkflowId || Number(workflowId) !== Number(expectedWorkflowId)) {
    errors.push(
      `Workflow ID mismatch: got '${workflowId ?? ''}', expected '${expectedWorkflowId ?? ''}' (${PR_VALIDATION_WORKFLOW_PATH}).`,
    );
  }
  if (!expectedRepository || repositoryFullName !== expectedRepository) {
    errors.push(
      `Repository mismatch: got '${repositoryFullName ?? ''}', expected '${expectedRepository ?? ''}'.`,
    );
  }
  if (headBranch !== expectedBranch) {
    errors.push(`Branch mismatch: got '${headBranch ?? ''}', expected '${expectedBranch}'.`);
  }
  if (event !== 'push') {
    errors.push(
      `Disallowed triggering event '${event ?? ''}': only 'push' validation runs may authorize deployment (workflow_dispatch and pull_request are rejected).`,
    );
  }
  if (conclusion !== 'success') {
    errors.push(`Triggering validation run did not succeed (conclusion='${conclusion ?? ''}').`);
  }
  if (!headSha || !/^[0-9a-f]{40}$/i.test(headSha)) {
    errors.push(`Invalid or missing 40-char commit SHA: '${headSha ?? ''}'.`);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Verifies that GitHub Actions emitted a completed, successful `CI OK` check run
 * for the exact commit SHA.
 */
export function validateCiOkCheckRuns(checkRuns, requiredName = REQUIRED_CHECK_NAME) {
  if (!Array.isArray(checkRuns) || checkRuns.length === 0) {
    return { ok: false, reason: `No check runs found for '${requiredName}'.` };
  }

  const matching = checkRuns.filter(
    (run) => run.name === requiredName && (!run.app?.slug || run.app.slug === 'github-actions'),
  );

  if (matching.length === 0) {
    return {
      ok: false,
      reason: `No GitHub Actions check run named '${requiredName}' found on commit.`,
    };
  }

  // Sort newest first by completed_at / id so reruns use the latest conclusion.
  const sorted = [...matching].sort((a, b) => {
    const tA = Date.parse(a.completed_at || a.started_at || '') || 0;
    const tB = Date.parse(b.completed_at || b.started_at || '') || 0;
    if (tB !== tA) return tB - tA;
    return (b.id || 0) - (a.id || 0);
  });

  const latest = sorted[0];
  if (latest.status !== 'completed' || latest.conclusion !== 'success') {
    return {
      ok: false,
      reason: `Latest '${requiredName}' check run is status='${latest.status}', conclusion='${latest.conclusion}'.`,
    };
  }

  return { ok: true, checkRunId: latest.id ?? null };
}

/**
 * Detects whether a deployment candidate SHA has been superseded by a newer branch HEAD
 * or a newer successful deployment in the same environment.
 */
export function evaluateStaleRelease({
  candidateSha,
  branchHeadSha,
  latestSuccessfulDeploymentSha = null,
  candidateIsAncestorOfLatestDeployed = false,
}) {
  if (!branchHeadSha || !/^[0-9a-f]{40}$/i.test(branchHeadSha)) {
    return {
      stale: true,
      reason: `Could not verify current branch HEAD SHA ('${branchHeadSha ?? ''}').`,
    };
  }

  if (candidateSha !== branchHeadSha) {
    return {
      stale: true,
      reason: `Candidate commit ${candidateSha.slice(0, 7)} is superseded by current branch HEAD ${branchHeadSha.slice(0, 7)}.`,
    };
  }

  if (
    latestSuccessfulDeploymentSha &&
    latestSuccessfulDeploymentSha !== candidateSha &&
    candidateIsAncestorOfLatestDeployed
  ) {
    return {
      stale: true,
      reason: `Candidate commit ${candidateSha.slice(0, 7)} is an ancestor of already-deployed commit ${latestSuccessfulDeploymentSha.slice(0, 7)}.`,
    };
  }

  return { stale: false, reason: null };
}

/**
 * Verifies that a staging SHA has a successful staging deployment with verified
 * health/smoke checks recorded in GitHub Deployments.
 */
export function evaluateStagingProvenance({ stagingSha, deploymentsWithStatuses }) {
  if (!stagingSha || !/^[0-9a-f]{40}$/i.test(stagingSha)) {
    return { ok: false, reason: `Invalid staging SHA '${stagingSha ?? ''}'.` };
  }

  const forSha = (deploymentsWithStatuses || []).filter(
    (item) => item.deployment?.environment === 'staging' && item.deployment?.sha === stagingSha,
  );

  if (forSha.length === 0) {
    return {
      ok: false,
      reason: `Staging commit ${stagingSha.slice(0, 7)} has no recorded GitHub Deployment in 'staging'.`,
    };
  }

  // Sort newest deployment first.
  const sorted = [...forSha].sort(
    (a, b) => Date.parse(b.deployment.created_at || '') - Date.parse(a.deployment.created_at || ''),
  );

  const latest = sorted[0];
  const latestStatus = (latest.statuses || [])[0];
  const payload =
    typeof latest.deployment.payload === 'string'
      ? safeJsonParse(latest.deployment.payload)
      : latest.deployment.payload || {};

  if (!latestStatus || latestStatus.state !== 'success') {
    return {
      ok: false,
      reason: `Latest staging deployment #${latest.deployment.id} for ${stagingSha.slice(0, 7)} has state '${latestStatus?.state ?? 'none'}' (expected 'success').`,
    };
  }

  if (payload?.health_smoke_passed !== true) {
    return {
      ok: false,
      reason: `Staging deployment #${latest.deployment.id} for ${stagingSha.slice(0, 7)} is missing verified 'health_smoke_passed: true' provenance.`,
    };
  }

  return {
    ok: true,
    stagingDeploymentId: latest.deployment.id,
    stagingValidationRunId: payload.validation_run_id ?? null,
  };
}

/**
 * Verifies release content equivalence between a verified `staging` commit and the
 * merged `main` release commit, accounting for merge or squash commits producing
 * different commit SHAs while rejecting unvalidated application changes.
 */
export function verifyReleaseContentEquivalence({
  stagingSha,
  mainSha,
  stagingTreeSha,
  mainTreeSha,
  stagingIsAncestorOfMain,
  isMergeFromStaging = false,
}) {
  if (!stagingSha || !mainSha) {
    return { ok: false, reason: 'Missing stagingSha or mainSha for release equivalence check.' };
  }

  if (stagingSha === mainSha) {
    return { ok: true, mode: 'fast-forward-identical-sha' };
  }

  if (!stagingTreeSha || !mainTreeSha) {
    return { ok: false, reason: 'Missing git tree SHAs for content equivalence verification.' };
  }

  if (stagingTreeSha !== mainTreeSha) {
    return {
      ok: false,
      reason: `Release content mismatch: main commit ${mainSha.slice(0, 7)} (tree ${mainTreeSha.slice(0, 7)}) differs from verified staging commit ${stagingSha.slice(0, 7)} (tree ${stagingTreeSha.slice(0, 7)}). Sync main into staging and verify on staging before promoting.`,
    };
  }

  if (stagingIsAncestorOfMain) {
    return {
      ok: true,
      mode: isMergeFromStaging ? 'merge-commit-verified-tree' : 'ancestor-verified-tree',
    };
  }

  return {
    ok: true,
    mode: 'squash-or-rebase-verified-tree',
  };
}

function safeJsonParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return {};
  }
}

function writeGithubOutput(record) {
  if (!process.env.GITHUB_OUTPUT) return;
  const lines = Object.entries(record).map(([k, v]) => `${k}=${v ?? ''}`);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
}

function git(args, allowFail = false) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (err) {
    if (allowFail) return null;
    throw err;
  }
}

async function ghApi(apiPath, { method = 'GET', body = null } = {}) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GITHUB_TOKEN is required to query GitHub API.');
  }
  const url = `https://api.github.com${apiPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  const data = text ? safeJsonParse(text) : null;
  if (!res.ok) {
    throw new Error(
      `GitHub API ${method} ${apiPath} failed (${res.status}): ${text.slice(0, 300)}`,
    );
  }
  return data;
}

async function resolvePrValidationWorkflowId(repo) {
  const data = await ghApi(`/repos/${repo}/actions/workflows`);
  const wf = (data?.workflows || []).find((w) => w.path === PR_VALIDATION_WORKFLOW_PATH);
  if (!wf) {
    throw new Error(`Could not find workflow '${PR_VALIDATION_WORKFLOW_PATH}' in ${repo}.`);
  }
  return wf.id;
}

async function getBranchHeadSha(repo, branch) {
  const ref = await ghApi(`/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
  return ref?.object?.sha || null;
}

async function getLatestSuccessfulDeployment(repo, environment) {
  const deployments = await ghApi(
    `/repos/${repo}/deployments?environment=${encodeURIComponent(environment)}&per_page=15`,
  );
  const results = [];
  for (const dep of deployments || []) {
    const statuses = await ghApi(`/repos/${repo}/deployments/${dep.id}/statuses?per_page=5`);
    results.push({ deployment: dep, statuses: statuses || [] });
  }
  const latestSuccess = results.find((item) => item.statuses[0]?.state === 'success') || null;
  return { results, latestSuccess };
}

async function waitForPushValidationRun(repo, workflowId, headSha, branch, maxWaitSeconds = 2100) {
  const deadline = Date.now() + maxWaitSeconds * 1000;
  while (Date.now() < deadline) {
    const runsData = await ghApi(
      `/repos/${repo}/actions/workflows/${workflowId}/runs?event=push&branch=${encodeURIComponent(branch)}&head_sha=${headSha}&per_page=5`,
    );
    const runs = runsData?.workflow_runs || [];
    if (runs.length > 0) {
      const latest = runs[0];
      console.error(
        `[release-safety] PR Validation run #${latest.id} for ${headSha.slice(0, 7)}: status=${latest.status}, conclusion=${latest.conclusion}`,
      );
      if (latest.status === 'completed') {
        return latest;
      }
    } else {
      console.error(
        `[release-safety] Waiting for push-triggered PR Validation run on ${branch}@${headSha.slice(0, 7)}...`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 15000));
  }
  throw new Error(
    `Timed out after ${maxWaitSeconds}s waiting for PR Validation on ${branch}@${headSha.slice(0, 7)}.`,
  );
}

async function runVerifyStaging() {
  const repo = process.env.GITHUB_REPOSITORY;
  const expectedWorkflowId = await resolvePrValidationWorkflowId(repo);
  const workflowId = process.env.WF_RUN_WORKFLOW_ID;
  const repositoryFullName = process.env.WF_RUN_REPOSITORY;
  const headBranch = process.env.WF_RUN_HEAD_BRANCH;
  const event = process.env.WF_RUN_EVENT;
  const conclusion = process.env.WF_RUN_CONCLUSION;
  const headSha = process.env.WF_RUN_HEAD_SHA;
  const validationRunId = process.env.WF_RUN_ID || '';

  const boundary = validateWorkflowRunBoundary({
    workflowId,
    expectedWorkflowId,
    repositoryFullName,
    expectedRepository: repo,
    headBranch,
    expectedBranch: 'staging',
    event,
    conclusion,
    headSha,
  });

  if (!boundary.ok) {
    console.error(`[release-safety] Skipping staging deploy (boundary not met):`);
    for (const err of boundary.errors) console.error(`  - ${err}`);
    writeGithubOutput({
      eligible: 'false',
      stale: 'false',
      skip_reason: boundary.errors.join(' | '),
    });
    return;
  }

  const checkData = await ghApi(
    `/repos/${repo}/commits/${headSha}/check-runs?check_name=${encodeURIComponent(REQUIRED_CHECK_NAME)}`,
  );
  const ciCheck = validateCiOkCheckRuns(checkData?.check_runs || []);
  if (!ciCheck.ok) {
    console.error(`::error::${ciCheck.reason}`);
    process.exit(1);
  }

  const branchHeadSha = await getBranchHeadSha(repo, 'staging');
  const { latestSuccess } = await getLatestSuccessfulDeployment(repo, 'staging');
  const latestDeployedSha = latestSuccess?.deployment?.sha || null;
  let isAncestor = false;
  if (latestDeployedSha && latestDeployedSha !== headSha) {
    isAncestor = git(['merge-base', '--is-ancestor', headSha, latestDeployedSha], true) !== null;
  }

  const staleCheck = evaluateStaleRelease({
    candidateSha: headSha,
    branchHeadSha,
    latestSuccessfulDeploymentSha: latestDeployedSha,
    candidateIsAncestorOfLatestDeployed: isAncestor,
  });

  if (staleCheck.stale) {
    console.error(`[release-safety] Stale staging run skipped cleanly: ${staleCheck.reason}`);
    writeGithubOutput({ eligible: 'false', stale: 'true', skip_reason: staleCheck.reason });
    return;
  }

  console.error(
    `[release-safety] Staging deploy APPROVED for ${headSha.slice(0, 7)} (validation_run_id=${validationRunId}, previous_deployed=${latestDeployedSha?.slice(0, 7) || 'none'}).`,
  );
  writeGithubOutput({
    eligible: 'true',
    stale: 'false',
    commit_sha: headSha,
    validation_run_id: validationRunId,
    ci_check_run_id: String(ciCheck.checkRunId || ''),
    previous_deployed_sha: latestDeployedSha || '',
  });
}

async function runVerifyProductionPre() {
  const repo = process.env.GITHUB_REPOSITORY;
  const mainSha = process.env.GITHUB_SHA;
  const expectedWorkflowId = await resolvePrValidationWorkflowId(repo);

  if (process.env.GITHUB_REF !== 'refs/heads/main' || process.env.GITHUB_EVENT_NAME !== 'push') {
    console.error(
      `::error::Production release requires push event on refs/heads/main (got event='${process.env.GITHUB_EVENT_NAME}', ref='${process.env.GITHUB_REF}').`,
    );
    process.exit(1);
  }

  // 1. Wait for and validate the exact push-triggered PR Validation run on main@mainSha
  const validationRun = await waitForPushValidationRun(repo, expectedWorkflowId, mainSha, 'main');
  const boundary = validateWorkflowRunBoundary({
    workflowId: validationRun.workflow_id,
    expectedWorkflowId,
    repositoryFullName: validationRun.repository?.full_name,
    expectedRepository: repo,
    headBranch: validationRun.head_branch,
    expectedBranch: 'main',
    event: validationRun.event,
    conclusion: validationRun.conclusion,
    headSha: validationRun.head_sha,
  });

  if (!boundary.ok) {
    for (const err of boundary.errors) console.error(`::error::${err}`);
    process.exit(1);
  }

  // 2. Explicitly verify CI OK check run on exact mainSha
  const checkData = await ghApi(
    `/repos/${repo}/commits/${mainSha}/check-runs?check_name=${encodeURIComponent(REQUIRED_CHECK_NAME)}`,
  );
  const ciCheck = validateCiOkCheckRuns(checkData?.check_runs || []);
  if (!ciCheck.ok) {
    console.error(`::error::${ciCheck.reason}`);
    process.exit(1);
  }

  // 3. Identify source staging commit from the merged staging -> main release PR
  const pulls = await ghApi(`/repos/${repo}/commits/${mainSha}/pulls`);
  const releasePr = (pulls || []).find(
    (pr) =>
      pr.base?.ref === 'main' &&
      pr.head?.ref === 'staging' &&
      pr.head?.repo?.full_name === repo &&
      pr.merged_at,
  );

  if (!releasePr || !releasePr.head?.sha) {
    console.error(
      `::error::Commit ${mainSha.slice(0, 7)} on main is not associated with a merged staging -> main release PR. Production promotion requires a staging -> main PR.`,
    );
    process.exit(1);
  }

  const stagingSha = releasePr.head.sha;

  // 4. Verify stagingSha was deployed to staging and passed all health/smoke checks
  const { results: stagingDeployments } = await getLatestSuccessfulDeployment(repo, 'staging');
  const stagingProv = evaluateStagingProvenance({
    stagingSha,
    deploymentsWithStatuses: stagingDeployments,
  });

  if (!stagingProv.ok) {
    console.error(`::error::Production promotion blocked: ${stagingProv.reason}`);
    process.exit(1);
  }

  // 5. Verify git ancestry & exact tree/content equivalence between stagingSha and mainSha
  git(['fetch', 'origin', 'staging', 'main'], true);
  const stagingTreeSha = git(['rev-parse', `${stagingSha}^{tree}`], true);
  const mainTreeSha = git(['rev-parse', `${mainSha}^{tree}`], true);
  const parentsLine = git(['rev-list', '--parents', '-n', '1', mainSha], true) || '';
  const parents = parentsLine.split(/\s+/).slice(1);
  const stagingIsAncestorOfMain =
    git(['merge-base', '--is-ancestor', stagingSha, mainSha], true) !== null;

  const equiv = verifyReleaseContentEquivalence({
    stagingSha,
    mainSha,
    stagingTreeSha,
    mainTreeSha,
    stagingIsAncestorOfMain,
    isMergeFromStaging: parents.includes(stagingSha),
  });

  if (!equiv.ok) {
    console.error(`::error::Production promotion blocked: ${equiv.reason}`);
    process.exit(1);
  }

  // 6. Pre-approval stale-release protection
  const mainHeadSha = await getBranchHeadSha(repo, 'main');
  const { latestSuccess: latestProdSuccess } = await getLatestSuccessfulDeployment(
    repo,
    'production',
  );
  const latestProdSha = latestProdSuccess?.deployment?.sha || null;
  let isAncestorOfProd = false;
  if (latestProdSha && latestProdSha !== mainSha) {
    isAncestorOfProd = git(['merge-base', '--is-ancestor', mainSha, latestProdSha], true) !== null;
  }

  const staleCheck = evaluateStaleRelease({
    candidateSha: mainSha,
    branchHeadSha: mainHeadSha,
    latestSuccessfulDeploymentSha: latestProdSha,
    candidateIsAncestorOfLatestDeployed: isAncestorOfProd,
  });

  if (staleCheck.stale) {
    console.error(
      `[release-safety] Stale production release skipped cleanly: ${staleCheck.reason}`,
    );
    writeGithubOutput({ eligible: 'false', stale: 'true', skip_reason: staleCheck.reason });
    return;
  }

  console.error(
    `[release-safety] Production promotion ELIGIBLE for main@${mainSha.slice(0, 7)} from PR #${releasePr.number} (staging@${stagingSha.slice(0, 7)}, mode=${equiv.mode}, staging_deploy_id=${stagingProv.stagingDeploymentId}).`,
  );

  writeGithubOutput({
    eligible: 'true',
    stale: 'false',
    commit_sha: mainSha,
    source_staging_sha: stagingSha,
    release_pr_number: String(releasePr.number),
    staging_deployment_id: String(stagingProv.stagingDeploymentId),
    equivalence_mode: equiv.mode,
    validation_run_id: String(validationRun.id),
    ci_check_run_id: String(ciCheck.checkRunId || ''),
    previous_deployed_sha: latestProdSha || '',
  });
}

async function runVerifyProductionPostApproval() {
  const repo = process.env.GITHUB_REPOSITORY;
  const mainSha = process.env.CANDIDATE_SHA || process.env.GITHUB_SHA;

  const mainHeadSha = await getBranchHeadSha(repo, 'main');
  const { latestSuccess: latestProdSuccess } = await getLatestSuccessfulDeployment(
    repo,
    'production',
  );
  const latestProdSha = latestProdSuccess?.deployment?.sha || null;
  let isAncestorOfProd = false;
  if (latestProdSha && latestProdSha !== mainSha) {
    isAncestorOfProd = git(['merge-base', '--is-ancestor', mainSha, latestProdSha], true) !== null;
  }

  const staleCheck = evaluateStaleRelease({
    candidateSha: mainSha,
    branchHeadSha: mainHeadSha,
    latestSuccessfulDeploymentSha: latestProdSha,
    candidateIsAncestorOfLatestDeployed: isAncestorOfProd,
  });

  if (staleCheck.stale) {
    console.error(
      `::error::Post-approval stale-release protection aborted rollout: ${staleCheck.reason}`,
    );
    process.exit(1);
  }

  console.error(
    `[release-safety] Post-approval check passed: ${mainSha.slice(0, 7)} is still current main HEAD and not superseded.`,
  );
}

async function runRecordDeployment() {
  const repo = process.env.GITHUB_REPOSITORY;
  const environment = process.env.DEPLOY_ENVIRONMENT;
  const commitSha = process.env.COMMIT_SHA;
  const state = process.env.DEPLOY_STATE; // 'success' | 'failure'
  const validationRunId = process.env.VALIDATION_RUN_ID || '';
  const sourceStagingSha = process.env.SOURCE_STAGING_SHA || '';
  const approvedBy = process.env.APPROVED_BY || '';
  const targetsJson = process.env.DEPLOYED_TARGETS_JSON || '{}';

  const targets = safeJsonParse(targetsJson);
  const payload = {
    deployed_sha: commitSha,
    validation_run_id: validationRunId,
    source_staging_sha: sourceStagingSha || null,
    approved_by: approvedBy || null,
    health_smoke_passed: state === 'success',
    workflow_run_id: process.env.GITHUB_RUN_ID || null,
    recorded_at: new Date().toISOString(),
    targets,
  };

  const deployment = await ghApi(`/repos/${repo}/deployments`, {
    method: 'POST',
    body: {
      ref: commitSha,
      environment,
      auto_merge: false,
      required_contexts: [],
      description: `Timmbr ${environment} release ${commitSha.slice(0, 7)} (validation run ${validationRunId})`,
      payload,
    },
  });

  await ghApi(`/repos/${repo}/deployments/${deployment.id}/statuses`, {
    method: 'POST',
    body: {
      state,
      description:
        state === 'success'
          ? `All deployed targets passed health/smoke checks for ${commitSha.slice(0, 7)}`
          : `Deployment or health/smoke verification failed for ${commitSha.slice(0, 7)}`,
      log_url: `https://github.com/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`,
    },
  });

  writeGithubOutput({ deployment_id: String(deployment.id) });

  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = Object.entries(targets)
      .map(
        ([name, info]) =>
          `| ${name} | ${info.result || 'skipped'} | ${info.url || '—'} | ${info.deploy_id || '—'} |`,
      )
      .join('\n');

    const summary = [
      `## ${environment === 'production' ? 'Production Release' : 'Staging Deployment'} Provenance`,
      '',
      `- **Environment:** \`${environment}\``,
      `- **Status:** \`${state}\``,
      `- **Deployed SHA:** \`${commitSha}\``,
      `- **GitHub Deployment ID:** \`${deployment.id}\``,
      `- **Validation Run ID:** \`${validationRunId || 'n/a'}\``,
      ...(sourceStagingSha ? [`- **Verified Source Staging SHA:** \`${sourceStagingSha}\``] : []),
      ...(approvedBy ? [`- **Approved By:** \`@${approvedBy}\``] : []),
      '',
      '| Target | Result | URL | Provider Deploy ID |',
      '| :--- | :--- | :--- | :--- |',
      rows || '| (no service targets changed) | skipped | — | — |',
      '',
    ].join('\n');

    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }

  console.error(
    `[release-safety] Recorded ${environment} GitHub Deployment #${deployment.id} with state='${state}' for ${commitSha.slice(0, 7)}.`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const mode = process.argv[2];
  const handlers = {
    'verify-staging': runVerifyStaging,
    'verify-production-pre': runVerifyProductionPre,
    'verify-production-post': runVerifyProductionPostApproval,
    'record-deployment': runRecordDeployment,
  };

  if (!handlers[mode]) {
    console.error(
      `Usage: node infra/scripts/ci/release-safety.mjs <${Object.keys(handlers).join('|')}>`,
    );
    process.exit(1);
  }

  handlers[mode]().catch((err) => {
    console.error(`::error::[release-safety] ${err.message}`);
    process.exit(1);
  });
}
