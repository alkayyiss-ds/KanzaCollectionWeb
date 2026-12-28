import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis?: Redis;
};

/**
 * OOP Redis Cache & Session Client with lazy singleton connection.
 */
export class RedisCacheClient {
  private client: Redis | null = null;

  private getClient(): Redis | null {
    const url = process.env.REDIS_URL;
    if (!url) return null;

    if (!globalForRedis.redis) {
      const instance = new Redis(url, {
        maxRetriesPerRequest: 2,
        connectTimeout: 3000,
        enableReadyCheck: true,
        lazyConnect: true,
      });
      instance.on("error", () => {
        // Prevent unhandled error event crashes when Redis is unreachable/idle
      });
      globalForRedis.redis = instance;
    }
    this.client = globalForRedis.redis;
    return this.client;
  }

  async ping(): Promise<boolean> {
    const client = this.getClient();
    if (!client) return false;
    const res = await client.ping();
    return res === "PONG";
  }

  async getJson<T>(key: string): Promise<T | null> {
    const client = this.getClient();
    if (!client) return null;
    const raw = await client.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  }

  async setJson<T>(key: string, value: T, ttlSeconds = 3600): Promise<void> {
    const client = this.getClient();
    if (!client) return;
    await client.set(key, JSON.stringify(value), "EX", ttlSeconds);
  }

  async del(key: string): Promise<void> {
    const client = this.getClient();
    if (!client) return;
    await client.del(key);
  }
}

export const redisCache = new RedisCacheClient();
