/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/cache/cache-manager.ts
 *
 * Bounded in-memory TTL cache with least-recently-used eviction.
 * Prevents memory exhaustion on serverless and persistent Node.js instances.
 *
 * CRITICAL RULE:
 * Failed upstream responses (4xx, 5xx, timeouts, network errors)
 * are NEVER stored in the cache.
 */

export interface CacheEntry<T> {
  value: T;
  expiresAt: number; // Unix timestamp in milliseconds
  accessedAt: number;
  accessSeq: number; // Monotonically increasing sequence for deterministic sub-millisecond LRU
}

export interface CacheConfig {
  maxEntries?: number;
  defaultTtlSeconds?: number;
}

/**
 * Standard TTL Constants (in seconds).
 */
export const CACHE_TTL = {
  STATIONS: 86400, // 24 hours for station metadata
  OBSERVATIONS: 900, // 15 minutes for real-time station observations
  FORECASTS: 3600, // 60 minutes for atmospheric model forecasts
  GEO_LOOKUP: 86400, // 24 hours for geocoding / coordinate boundaries
} as const;

export class MemoryCacheManager {
  private cache = new Map<string, CacheEntry<unknown>>();
  private maxEntries: number;
  private defaultTtlSeconds: number;
  private sequence = 0;

  constructor(config?: CacheConfig) {
    this.maxEntries = config?.maxEntries ?? 500;
    this.defaultTtlSeconds = config?.defaultTtlSeconds ?? 900;
  }

  /**
   * Retrieves a cached value if present and not expired.
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    // Update access time and monotonic counter for LRU eviction tracking
    entry.accessedAt = now;
    entry.accessSeq = ++this.sequence;
    return entry.value as T;
  }

  /**
   * Stores a value in the cache with the given TTL in seconds.
   */
  set<T>(key: string, value: T, ttlSeconds?: number): void {
    if (value === undefined || value === null) {
      return;
    }

    const ttl = (ttlSeconds !== undefined && ttlSeconds > 0) ? ttlSeconds : this.defaultTtlSeconds;
    const now = Date.now();
    const expiresAt = now + ttl * 1000;

    // If cache exceeds maximum entries, evict least recently accessed or expired
    if (this.cache.size >= this.maxEntries && !this.cache.has(key)) {
      this.evict();
    }

    this.cache.set(key, {
      value,
      expiresAt,
      accessedAt: now,
      accessSeq: ++this.sequence,
    });
  }

  /**
   * Evicts expired entries first, or the least recently accessed entry if full.
   */
  private evict(): void {
    const now = Date.now();
    let oldestKey: string | null = null;
    let oldestSeq = Infinity;

    // First pass: purge any expired entries
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        return;
      }
      if (entry.accessSeq < oldestSeq) {
        oldestSeq = entry.accessSeq;
        oldestKey = key;
      }
    }

    // Second pass: evict oldest accessed entry
    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Transparent fetch-or-cache wrapper.
   * If key is in cache, returns it immediately.
   * If not, invokes fetcher(), caches result on SUCCESS, and returns it.
   *
   * IMPORTANT: If fetcher throws an error, it is NOT cached.
   */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Call fetcher - let any thrown error reject naturally (do not catch & cache)
    const fresh = await fetcher();

    // Only successful results reach this line
    if (fresh !== undefined && fresh !== null) {
      this.set(key, fresh, ttlSeconds);
    }

    return fresh;
  }

  /**
   * Explicitly invalidates a cache key.
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Purges all entries from the cache.
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Returns current active entry count.
   */
  size(): number {
    return this.cache.size;
  }
}

/**
 * Deterministically constructs a cache key from a namespace prefix and arbitrary parameters.
 */
export function generateCacheKey(prefix: string, params: Record<string, unknown>): string {
  const sortedKeys = Object.keys(params).sort();
  const serialized = sortedKeys
    .filter((k) => params[k] !== undefined && params[k] !== null)
    .map((k) => {
      const val = params[k];
      if (
        (k === "lat" || k === "lon" || k === "latitude" || k === "longitude") &&
        typeof val === "number"
      ) {
        // Round coordinates to 3 decimal places (~110m resolution) for optimal spatial cache hit rates
        return `${k}:${val.toFixed(3)}`;
      }
      return `${k}:${String(val)}`;
    })
    .join("|");

  return `${prefix}:${serialized}`;
}

/**
 * Global singleton cache instance for serverless runtime module reuse.
 */
export const defaultCache = new MemoryCacheManager();
