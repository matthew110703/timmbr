import { Injectable, Logger } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { RedisService } from '../../redis/redis.service';
import { HEALTH_CHECK_TIMEOUT_MS, withTimeout } from '../health.utils';

/** Cache successful Redis pings briefly so frequent readiness probes never hammer Redis. */
export const REDIS_HEALTH_CACHE_TTL_MS = 10_000;

@Injectable()
export class RedisHealthIndicator {
  private readonly logger = new Logger(RedisHealthIndicator.name);
  private lastHealthyAt = 0;

  constructor(
    private readonly redis: RedisService,
    private readonly indicators: HealthIndicatorService,
  ) {}

  async isHealthy<const Key extends string>(key: Key) {
    const indicator = this.indicators.check(key);
    const now = Date.now();
    if (this.lastHealthyAt > 0 && now - this.lastHealthyAt < REDIS_HEALTH_CACHE_TTL_MS) {
      return indicator.up();
    }

    try {
      await withTimeout(this.redis.ping(), HEALTH_CHECK_TIMEOUT_MS);
      this.lastHealthyAt = Date.now();
      return indicator.up();
    } catch (error) {
      this.lastHealthyAt = 0;
      // Real cause goes to logs only; the public response stays generic.
      this.logger.error(`Redis health check failed: ${(error as Error).message}`);
      return indicator.down({ message: 'unavailable' });
    }
  }
}
