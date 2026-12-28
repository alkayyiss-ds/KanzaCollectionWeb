import { redisCache } from "@/backend/cache/redis";

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetInSeconds: number;
}

interface MemoryBucket {
  count: number;
  expiresAt: number;
}

const MAX_MEMORY_BUCKETS = 5000;
const memoryBuckets = new Map<string, MemoryBucket>();

function pruneMemoryBuckets(now: number) {
  if (memoryBuckets.size < MAX_MEMORY_BUCKETS) return;
  for (const [key, bucket] of memoryBuckets.entries()) {
    if (bucket.expiresAt <= now) {
      memoryBuckets.delete(key);
    }
  }
  // If still full, evict oldest entries
  if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    const firstKey = memoryBuckets.keys().next().value;
    if (firstKey) memoryBuckets.delete(firstKey);
  }
}

/**
 * Distributed-ready rate limiter (Redis primary, bounded in-memory fallback).
 */
export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const redisKey = `rl:${identifier}`;

  if (process.env.REDIS_URL?.trim()) {
    try {
      const current = await redisCache.getJson<{ count: number; expiresAt: number }>(redisKey);
      const now = Date.now();
      if (current && current.expiresAt > now) {
        const nextCount = current.count + 1;
        const ttl = Math.max(1, Math.ceil((current.expiresAt - now) / 1000));
        await redisCache.setJson(
          redisKey,
          { count: nextCount, expiresAt: current.expiresAt },
          ttl
        );
        return {
          allowed: nextCount <= limit,
          remaining: Math.max(0, limit - nextCount),
          resetInSeconds: ttl,
        };
      }

      const expiresAt = now + windowSeconds * 1000;
      await redisCache.setJson(redisKey, { count: 1, expiresAt }, windowSeconds);
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        resetInSeconds: windowSeconds,
      };
    } catch {
      // Fall through to in-memory limiter when Redis is unavailable
    }
  }

  const now = Date.now();
  pruneMemoryBuckets(now);

  const existing = memoryBuckets.get(identifier);
  if (!existing || existing.expiresAt <= now) {
    memoryBuckets.set(identifier, {
      count: 1,
      expiresAt: now + windowSeconds * 1000,
    });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetInSeconds: windowSeconds,
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetInSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
  };
}
