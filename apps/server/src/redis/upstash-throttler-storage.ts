import { Injectable, Inject } from '@nestjs/common';
import { ThrottlerStorage } from '@nestjs/throttler';
import { REDIS_CLIENT, RedisClient } from './redis.tokens.js';
import { InMemoryThrottlerStorage } from './in-memory-throttler-storage.js';

export interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

@Injectable()
export class UpstashThrottlerStorage implements ThrottlerStorage {
  private readonly fallback: InMemoryThrottlerStorage;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisClient | null) {
    this.fallback = new InMemoryThrottlerStorage();
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string
  ): Promise<ThrottlerStorageRecord> {
    if (!this.redis) {
      return this.fallback.increment(key, ttl, limit, blockDuration, throttlerName);
    }

    const now = Date.now();
    const ttlSec = Math.ceil(ttl / 1000);
    const blockSec = Math.ceil(blockDuration / 1000);
    const redisKey = `throttle:${throttlerName}:${key}`;
    const member = `${now}-${Math.random()}`;

    const multi = this.redis.multi();
    multi.zadd(redisKey, now, member);
    multi.expire(redisKey, ttlSec + blockSec);
    multi.zremrangebyscore(redisKey, 0, now - ttl);
    await multi.exec();

    const countResult = await this.redis.zcard(redisKey);
    const totalHits = (countResult as number) || 0;

    const isBlocked = totalHits > limit;
    const timeToExpire = ttlSec;
    const timeToBlockExpire = isBlocked ? blockSec : 0;

    return { totalHits, timeToExpire, isBlocked, timeToBlockExpire };
  }
}
