export interface RedisMulti {
  zadd(key: string, score: number, member: string): RedisMulti;
  expire(key: string, ttl: number): RedisMulti;
  zremrangebyscore(key: string, min: number, max: number): RedisMulti;
  exec(): Promise<any[]>;
}

export interface RedisClient {
  get(key: string): Promise<string | null>;
  setex(key: string, ttl: number, value: string): Promise<string>;
  ping(): Promise<string>;
  multi(): RedisMulti;
  zcard(key: string): Promise<number>;
}

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');
