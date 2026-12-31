import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import type { FastifyRequest } from 'fastify';
import { env } from '@/config/env';

@Injectable()
export class CronSecretGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const configuredSecret = env.CRON_SECRET;

    if (!configuredSecret) {
      throw new UnauthorizedException('Cron secret is not configured on server.');
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const rawHeader = request.headers['x-cron-secret'];
    const providedSecret = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (typeof providedSecret !== 'string' || providedSecret.length === 0) {
      throw new UnauthorizedException('Invalid or missing cron secret.');
    }

    const configuredBuf = Buffer.from(configuredSecret, 'utf8');
    const providedBuf = Buffer.from(providedSecret, 'utf8');

    if (
      configuredBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(configuredBuf, providedBuf)
    ) {
      throw new UnauthorizedException('Invalid or missing cron secret.');
    }

    return true;
  }
}
