import { Test, TestingModule } from '@nestjs/testing';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { HealthCheckService, HealthIndicatorResult, TerminusModule } from '@nestjs/terminus';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from '@/health/health.controller';
import { PrismaHealthIndicator } from '@/health/indicators/prisma.health';
import { RedisHealthIndicator } from '@/health/indicators/redis.health';
import { registerRawBodyHook } from '@/common/hooks/raw-body.hook';

describe('Core Fastify HTTP Integration (e2e)', () => {
  let app: NestFastifyApplication;
  let prismaIndicator: { isHealthy: jest.Mock<Promise<HealthIndicatorResult>, [string]> };
  let redisIndicator: { isHealthy: jest.Mock<Promise<HealthIndicatorResult>, [string]> };

  beforeEach(async () => {
    prismaIndicator = {
      isHealthy: jest.fn().mockResolvedValue({ database: { status: 'up' } }),
    };
    redisIndicator = {
      isHealthy: jest.fn().mockResolvedValue({ redis: { status: 'up' } }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TerminusModule],
      controllers: [HealthController],
      providers: [
        { provide: PrismaHealthIndicator, useValue: prismaIndicator },
        { provide: RedisHealthIndicator, useValue: redisIndicator },
      ],
    }).compile();

    const fastifyAdapter = new FastifyAdapter({
      requestIdHeader: 'x-request-id',
      genReqId: (req) => (req.headers['x-request-id'] as string) ?? 'generated-req-id',
    });

    app = moduleFixture.createNestApplication<NestFastifyApplication>(fastifyAdapter);
    const fastifyInstance = app.getHttpAdapter().getInstance();
    registerRawBodyHook(fastifyInstance);
    fastifyInstance.addHook('onRequest', (request, reply, done) => {
      reply.header('x-request-id', request.id);
      done();
    });

    await app.init();
    await fastifyInstance.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /health/live returns 200 ok and propagates x-request-id header', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/health/live',
      headers: { 'x-request-id': 'corr-test-123' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-request-id']).toBe('corr-test-123');
    expect(res.json()).toMatchObject({ status: 'ok' });
  });

  it('GET /health/ready verifies both database and redis indicators', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      status: 'ok',
      info: {
        database: { status: 'up' },
        redis: { status: 'up' },
      },
    });
  });

  it('GET /health/ready returns 503 when a dependency health check fails', async () => {
    const healthCheckService = app.get(HealthCheckService);
    jest
      .spyOn(healthCheckService, 'check')
      .mockRejectedValueOnce(new ServiceUnavailableException({ status: 'error' }));

    const res = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(res.statusCode).toBe(503);
  });
});
