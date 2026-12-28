import {
  BULLMQ_DEFAULT_JOB_OPTIONS,
  BULLMQ_DRAIN_DELAY_SECONDS,
  BULLMQ_MAX_STALLED_COUNT,
  BULLMQ_STALLED_INTERVAL_MS,
  createBullMqConnection,
  createBullMqWorkerOptions,
} from './bullmq.config';

describe('bullmq.config', () => {
  it('returns connection options with maxRetriesPerRequest=null and capped retryStrategy', () => {
    const conn = createBullMqConnection() as {
      url?: string;
      maxRetriesPerRequest?: null;
      enableReadyCheck?: boolean;
      retryStrategy?: (times: number) => number;
    };

    expect(conn.maxRetriesPerRequest).toBeNull();
    expect(conn.enableReadyCheck).toBe(false);
    expect(typeof conn.retryStrategy).toBe('function');
    expect(conn.retryStrategy?.(1)).toBe(250);
    expect(conn.retryStrategy?.(100)).toBe(10_000);
  });

  it('merges worker defaults with per-processor overrides', () => {
    const opts = createBullMqWorkerOptions({ concurrency: 2, lockDuration: 120_000 });
    expect(opts).toEqual({
      drainDelay: BULLMQ_DRAIN_DELAY_SECONDS,
      stalledInterval: BULLMQ_STALLED_INTERVAL_MS,
      maxStalledCount: BULLMQ_MAX_STALLED_COUNT,
      concurrency: 2,
      lockDuration: 120_000,
    });
  });

  it('bounds completed and failed job retention', () => {
    expect(BULLMQ_DEFAULT_JOB_OPTIONS.removeOnComplete).toEqual({ age: 3_600, count: 50 });
    expect(BULLMQ_DEFAULT_JOB_OPTIONS.removeOnFail).toEqual({ age: 86_400, count: 100 });
  });
});
