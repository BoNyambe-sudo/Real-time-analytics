import { Controller, Get, Inject } from '@nestjs/common';
import { RedisHealthService } from '../redis/redis-health.service.js';
import { REDIS_CLIENT } from '../redis/redis.tokens.js';
import { Redis } from '@upstash/redis';
import { MetricsGateway } from '../gateway/metrics.gateway.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly redisHealthService: RedisHealthService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis | null,
    private readonly metricsGateway: MetricsGateway
  ) {}

  @Get()
  async health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };
  }

  @Get('redis')
  async redisHealth() {
    const health = await this.redisHealthService.healthCheck();
    return {
      configured: !!this.redis,
      ...health,
    };
  }

  @Get('websocket')
  async websocketHealth() {
    const stats = this.metricsGateway.getConnectionStats();
    return {
      configured: true,
      ...stats,
    };
  }

  @Get('ready')
  async readiness() {
    const redisHealth = await this.redisHealthService.healthCheck();
    const socketStats = this.metricsGateway.getConnectionStats();

    const ready = redisHealth.status !== 'unhealthy';

    return {
      ready,
      checks: {
        redis: {
          configured: !!this.redis,
          status: redisHealth.status,
        },
        websocket: {
          configured: true,
          connections: socketStats.connections,
        },
      },
    };
  }
}
