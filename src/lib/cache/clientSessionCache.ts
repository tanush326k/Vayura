/**
 * Lightweight browser-session TTL cache to make city switching and navigation
 * between Homepage and Observatory Dashboard instantaneous.
 * Never stores errors or fabricated values.
 */

interface ClientCacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, ClientCacheEntry<unknown>>();

export function getClientCached<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setClientCached<T>(key: string, value: T, ttlMs: number): void {
  if (store.size > 120) {
    const firstKey = store.keys().next().value;
    if (firstKey) store.delete(firstKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function coordCacheKey(prefix: string, lat: number, lon: number): string {
  return `${prefix}:${lat.toFixed(3)}:${lon.toFixed(3)}`;
}
