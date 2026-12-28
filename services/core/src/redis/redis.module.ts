import { Global, Logger, Module } from '@nestjs/common';
import { Redis } from 'ioredis';
import { env } from '@/config/env';
import { RedisService } from './redis.service';

@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: () => {
        const logger = new Logger('RedisClient');
        const client = new Redis(env.REDIS_URL, {
          maxRetriesPerRequest: 3,
          enableReadyCheck: false,
          retryStrategy: (times: number) => Math.min(times * 250, 10_000),
        });
        client.on('error', (err: Error) => {
          logger.error(`Redis client error: ${err.message}`);
        });
        return client;
      },
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule {}
