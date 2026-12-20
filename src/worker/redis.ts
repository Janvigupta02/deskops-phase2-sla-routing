import { RedisOptions } from 'bullmq';

/**
 * Redis connection configuration
 */
export function getRedisConnection(): RedisOptions {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  // Parse Redis URL
  const url = new URL(redisUrl);
  
  return {
    host: url.hostname,
    port: parseInt(url.port || '6379'),
    password: url.password || undefined,
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
  };
}
