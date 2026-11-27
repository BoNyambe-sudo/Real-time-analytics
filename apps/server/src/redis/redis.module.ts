import { Global, Module, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';
import { Redis as IORedis } from 'ioredis';
import { RedisHealthService } from './redis-health.service.js';
import { REDIS_CLIENT, RedisClient, RedisMulti } from './redis.tokens.js';

const buildMultiAdapter = (m: any): RedisMulti => {
  const multi: RedisMulti = {
    zadd: (key: string, score: number, member: string) => {
      m.zadd(key, { score, member });
      return multi;
    },
    expire: (key: string, ttl: number) => {
      m.expire(key, ttl);
      return multi;
    },
    zremrangebyscore: (key: string, min: number, max: number) => {
      m.zremrangebyscore(key, min, max);
      return multi;
    },
    exec: () => m.exec(),
  };
  return multi;
};

const buildLocalMultiAdapter = (m: any): RedisMulti => {
  const multi: RedisMulti = {
    zadd: (key: string, score: number, member: string) => {
      m.zadd(key, score, member);
      return multi;
    },
    expire: (key: string, ttl: number) => {
      m.expire(key, ttl);
      return multi;
    },
    zremrangebyscore: (key: string, min: number, max: number) => {
      m.zremrangebyscore(key, min, max);
      return multi;
    },
    exec: () => m.exec(),
  };
  return multi;
};

const createUpstashClient = (url: string, token: string): RedisClient => {
  const client = new Redis({ url, token });
  return {
    get: (key: string) => client.get(key),
    setex: (key: string, ttl: number, value: string) => client.setex(key, ttl, value),
    ping: () => client.ping(),
    multi: () => buildMultiAdapter(client.multi()),
    zcard: (key: string) => client.zcard(key),
  };
};

const createLocalClient = (url: string): RedisClient => {
  const client = new IORedis(url);
  return {
    get: (key: string) => client.get(key),
    setex: (key: string, ttl: number, value: string) => client.setex(key, ttl, value),
    ping: () => client.ping(),
    multi: () => buildLocalMultiAdapter(client.multi()),
    zcard: (key: string) => client.zcard(key),
  };
};

const createRedisProvider = (): Provider => ({
  provide: REDIS_CLIENT,
  useFactory: (configService: ConfigService): RedisClient | null => {
    const url = configService.get<string>('UPSTASH_REDIS_REST_URL');
    const token = configService.get<string>('UPSTASH_REDIS_REST_TOKEN');
    const isPlaceholder = !url || url.includes('your-project') || url.includes('example');
    if (!isPlaceholder && url && token) {
      return createUpstashClient(url, token);
    }

    const redisUrl = configService.get<string>('REDIS_URL') || 'redis://localhost:6379';
    return createLocalClient(redisUrl);
  },
  inject: [ConfigService],
});

@Global()
@Module({
  providers: [createRedisProvider(), RedisHealthService],
  exports: [REDIS_CLIENT, RedisHealthService],
})
export class RedisModule {}

export { REDIS_CLIENT } from './redis.tokens.js';
