import Redis from 'ioredis';

type MemoryEntry = { value: string; expiresAt?: number };

class MemoryRedis {
  private store = new Map<string, MemoryEntry>();
  private hashes = new Map<string, Map<string, string>>();
  private sets = new Map<string, Set<string>>();

  private purge(key: string) {
    const entry = this.store.get(key);
    if (entry?.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
    }
  }

  async get(key: string): Promise<string | null> {
    this.purge(key);
    return this.store.get(key)?.value ?? null;
  }

  async set(key: string, value: string, mode?: string, ttl?: number): Promise<'OK'> {
    const expiresAt = mode === 'EX' && ttl ? Date.now() + ttl * 1000 : undefined;
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async del(...keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key) || this.hashes.delete(key) || this.sets.delete(key)) count++;
    }
    return count;
  }

  async expire(key: string, seconds: number): Promise<number> {
    if (this.hashes.has(key)) {
      this.store.set(`__exp__:${key}`, { value: '1', expiresAt: Date.now() + seconds * 1000 });
      return 1;
    }
    const entry = this.store.get(key);
    if (entry) {
      entry.expiresAt = Date.now() + seconds * 1000;
      return 1;
    }
    return 0;
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    if (!this.sets.has(key)) this.sets.set(key, new Set());
    const set = this.sets.get(key)!;
    let added = 0;
    for (const m of members) {
      if (!set.has(m)) {
        set.add(m);
        added++;
      }
    }
    return added;
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    const set = this.sets.get(key);
    if (!set) return 0;
    let removed = 0;
    for (const m of members) {
      if (set.delete(m)) removed++;
    }
    return removed;
  }

  async smembers(key: string): Promise<string[]> {
    return Array.from(this.sets.get(key) ?? []);
  }

  async hset(key: string, field: string, value: string): Promise<number> {
    if (!this.hashes.has(key)) this.hashes.set(key, new Map());
    const hash = this.hashes.get(key)!;
    const isNew = !hash.has(field);
    hash.set(field, value);
    return isNew ? 1 : 0;
  }

  async hget(key: string, field: string): Promise<string | null> {
    return this.hashes.get(key)?.get(field) ?? null;
  }

  async hdel(key: string, ...fields: string[]): Promise<number> {
    const hash = this.hashes.get(key);
    if (!hash) return 0;
    let removed = 0;
    for (const f of fields) {
      if (hash.delete(f)) removed++;
    }
    return removed;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    const hash = this.hashes.get(key);
    if (!hash) return {};
    return Object.fromEntries(hash.entries());
  }
}

let redis: Redis | MemoryRedis;
let usingMemory = false;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL;
  if (!url) {
    redis = new MemoryRedis();
    usingMemory = true;
    console.log('Redis: using in-memory store (set REDIS_URL for production Redis)');
    return;
  }

  try {
    const client = new Redis(url, {
      maxRetriesPerRequest: 3,
    });
    await client.ping();
    redis = client;
    console.log('Redis connected');
  } catch (err) {
    console.warn('Redis connection failed, falling back to in-memory store:', err);
    redis = new MemoryRedis();
    usingMemory = true;
  }
};

export const getRedis = () => {
  if (!redis) {
    redis = new MemoryRedis();
    usingMemory = true;
  }
  return redis;
};

export const isMemoryRedis = () => usingMemory;
