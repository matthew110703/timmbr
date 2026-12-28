import type { ConnectionOptions, DefaultJobOptions, WorkerOptions } from 'bullmq';
import { env } from '@/config/env';

/** Idle empty-queue long-poll delay (seconds). Cuts idle Redis polling by ~83% vs default 5s. */
export const BULLMQ_DRAIN_DELAY_SECONDS = 30;

/** Stalled-job check interval (ms). Cuts idle stalled-check Lua scripts by ~90% vs default 30s. */
export const BULLMQ_STALLED_INTERVAL_MS = 300_000;

export const BULLMQ_MAX_STALLED_COUNT = 2;

export const BULLMQ_DEFAULT_JOB_OPTIONS: DefaultJobOptions = {
  removeOnComplete: { age: 3_600, count: 50 },
  removeOnFail: { age: 86_400, count: 100 },
};

export function createBullMqConnection(): ConnectionOptions {
  return {
    url: env.REDIS_URL,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times: number) => Math.min(times * 250, 10_000),
  };
}

export function createBullMqWorkerOptions(
  overrides: Partial<Omit<WorkerOptions, 'connection'>> = {},
): Omit<WorkerOptions, 'connection'> {
  return {
    drainDelay: BULLMQ_DRAIN_DELAY_SECONDS,
    stalledInterval: BULLMQ_STALLED_INTERVAL_MS,
    maxStalledCount: BULLMQ_MAX_STALLED_COUNT,
    ...overrides,
  };
}
