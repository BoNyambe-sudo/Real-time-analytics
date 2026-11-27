import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { RedisModule } from '../redis/redis.module.js';
import { GatewayModule } from '../gateway/gateway.module.js';

@Module({
  imports: [RedisModule, GatewayModule],
  controllers: [HealthController],
})
export class HealthModule {}
