#!/usr/bin/env node

/**
 * Fail-closed CI gate evaluator for `pr-validation.yml`.
 *
 * Strictly enforces:
 * - `plan` MUST have result === 'success'.
 * - Every job with `expected === true` MUST have result === 'success'
 *   (fails on 'failure', 'cancelled', unexpected 'skipped', or missing/empty).
 * - Every job with `expected === false` MUST have result === 'skipped' or 'success'
 *   (fails if it somehow ran and failed or was cancelled).
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function evaluateGate({ planResult, jobs }) {
  const errors = [];

  if (planResult !== 'success') {
    errors.push(`Affected plan job did not succeed (result: ${planResult || 'missing'}).`);
  }

  for (const job of jobs) {
    const { name, expected, result } = job;
    const res = (result || '').trim();
    if (expected) {
      if (res !== 'success') {
        errors.push(
          `Required job '${name}' was expected to run and succeed, but ended with status '${res || 'missing'}'.`,
        );
      }
    } else if (res !== 'skipped' && res !== 'success') {
      errors.push(
        `Unaffected job '${name}' ended with unexpected status '${res || 'missing'}' (expected 'skipped').`,
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const env = process.env;
  const bool = (key) => env[key] === 'true';

  const jobs = [
    {
      name: 'security-and-workflows',
      expected: env.EXPECT_SECURITY !== 'false',
      result: env.RESULT_SECURITY,
    },
    { name: 'infra-checks', expected: bool('EXPECT_INFRA'), result: env.RESULT_INFRA },
    { name: 'js-checks', expected: bool('EXPECT_JS'), result: env.RESULT_JS },
    { name: 'storybook-checks', expected: bool('EXPECT_STORYBOOK'), result: env.RESULT_STORYBOOK },
    { name: 'rust-checks', expected: bool('EXPECT_RUST'), result: env.RESULT_RUST },
    { name: 'core-migrations', expected: bool('EXPECT_PRISMA'), result: env.RESULT_PRISMA },
    { name: 'storefront-smoke', expected: bool('EXPECT_SMOKE'), result: env.RESULT_SMOKE },
  ];

  const verdict = evaluateGate({ planResult: env.RESULT_PLAN, jobs });

  if (!verdict.ok) {
    for (const msg of verdict.errors) {
      console.error(`::error::${msg}`);
    }
    process.exit(1);
  }

  const summary = jobs
    .map((j) => `${j.name}=${j.result}${j.expected ? '' : ' (unaffected)'}`)
    .join(', ');
  console.log(`All required checks passed (${summary}).`);
}
