import { Redis } from "@upstash/redis";

// Upstash Redis 클라이언트 (없으면 메모리 폴백)
let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  if (
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redis;
}

// 인메모리 폴백 (개발 환경)
const memCache = new Map<string, { value: unknown; expiresAt: number }>();

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedis();

  if (client) {
    try {
      const data = await client.get<T>(key);
      return data;
    } catch {
      console.warn("[Cache] Redis get failed, falling back to memory cache");
    }
  }

  // 메모리 폴백
  const entry = memCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memCache.delete(key);
    return null;
  }
  return entry.value as T;
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  const client = getRedis();

  if (client) {
    try {
      await client.set(key, value, { ex: ttlSeconds });
      return;
    } catch {
      console.warn("[Cache] Redis set failed, falling back to memory cache");
    }
  }

  // 메모리 폴백
  memCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(key: string): Promise<void> {
  const client = getRedis();
  if (client) {
    try {
      await client.del(key);
    } catch {
      console.warn("[Cache] Redis del failed");
    }
  }
  memCache.delete(key);
}

export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  const value = await fetcher();
  await cacheSet(key, value, ttlSeconds);
  return value;
}

// 캐시 키 생성 헬퍼
export const cacheKeys = {
  summoner: (platform: string, gameName: string, tagLine: string) =>
    `summoner:${platform}:${gameName.toLowerCase()}#${tagLine.toLowerCase()}`,
  matchList: (puuid: string, platform: string, count: number) =>
    `matches:${platform}:${puuid}:${count}`,
  matchDetail: (matchId: string) => `match:${matchId}`,
  liveGame: (puuid: string, platform: string) =>
    `live:${platform}:${puuid}`,
  championStats: (puuid: string, platform: string) =>
    `champstats:${platform}:${puuid}`,
};
