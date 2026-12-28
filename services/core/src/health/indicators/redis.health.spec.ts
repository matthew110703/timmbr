import { HealthIndicatorService } from '@nestjs/terminus';
import { REDIS_HEALTH_CACHE_TTL_MS, RedisHealthIndicator } from './redis.health';
import type { RedisService } from '../../redis/redis.service';

describe('RedisHealthIndicator', () => {
  let ping: jest.Mock;
  let indicator: RedisHealthIndicator;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-28T13:00:00Z'));
    ping = jest.fn().mockResolvedValue('PONG');
    const redis = { ping } as unknown as RedisService;
    indicator = new RedisHealthIndicator(redis, new HealthIndicatorService());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('caches a healthy ping within REDIS_HEALTH_CACHE_TTL_MS', async () => {
    const first = await indicator.isHealthy('redis');
    const second = await indicator.isHealthy('redis');

    expect(first).toEqual({ redis: { status: 'up' } });
    expect(second).toEqual({ redis: { status: 'up' } });
    expect(ping).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(REDIS_HEALTH_CACHE_TTL_MS + 1);
    await indicator.isHealthy('redis');
    expect(ping).toHaveBeenCalledTimes(2);
  });

  it('never caches failed pings', async () => {
    ping.mockRejectedValueOnce(new Error('quota exceeded'));
    const failed = await indicator.isHealthy('redis');
    expect(failed).toEqual({ redis: { status: 'down', message: 'unavailable' } });

    ping.mockResolvedValueOnce('PONG');
    const recovered = await indicator.isHealthy('redis');
    expect(recovered).toEqual({ redis: { status: 'up' } });
    expect(ping).toHaveBeenCalledTimes(2);
  });
});
