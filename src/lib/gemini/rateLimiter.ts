/**
 * In-memory rate limiter for Gemini API requests.
 *
 * Tracks request timestamps per caller key (e.g. user ID or IP address).
 * Uses a sliding-window algorithm: only timestamps within the most recent
 * `windowMs` milliseconds are counted against the caller's quota.
 *
 * Default: 5 requests per 60 000 ms (1 minute).
 *
 * Designed for server-only use; state is per-process and not shared across
 * instances or restarts.
 */

export interface RateLimiterOptions {
  /** Maximum number of requests permitted in the window. Default: 5. Must be a positive finite integer. */
  limit?: number;
  /** Sliding-window length in milliseconds. Default: 60 000. Must be a positive finite number. */
  windowMs?: number;
}

interface Tracker {
  timestamps: number[];
}

// Module-level map; keyed by caller identifier.
const trackers = new Map<string, Tracker>();

/**
 * Resolves and validates caller-supplied options.
 * Throws `RangeError` for non-positive or non-finite values so misconfigured
 * call sites fail loudly rather than silently allowing or blocking everything.
 */
function resolveOptions(opts?: RateLimiterOptions): { limit: number; windowMs: number } {
  const limit = opts?.limit ?? 5;
  const windowMs = opts?.windowMs ?? 60_000;

  if (!Number.isFinite(limit) || limit <= 0) {
    throw new RangeError(
      `rateLimiter: limit must be a positive finite number (received ${limit})`
    );
  }
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new RangeError(
      `rateLimiter: windowMs must be a positive finite number (received ${windowMs})`
    );
  }

  return { limit: Math.floor(limit), windowMs };
}

/**
 * Returns `true` when the caller identified by `key` is within its quota,
 * and records the request. Returns `false` when the quota is exceeded.
 *
 * Invalid or empty keys are always rejected with `false`; they never consume
 * quota or create tracker entries.
 *
 * Stale-entry cleanup happens inline on each call for the current key:
 * - Expired timestamps are pruned on every invocation (sliding window).
 * - If all stored timestamps for a key have expired, the tracker entry is
 *   deleted from the internal map before the new request is recorded. This
 *   bounds map growth for callers that resume activity after a full window
 *   has elapsed since their last request.
 *
 * For callers that stop making requests while still rate-limited, their
 * entries will not be self-evicted during `allow()`. Call `cleanup()` from
 * the API route handler (e.g. every N requests) to evict those idle entries.
 */
export function allow(key: string, opts?: RateLimiterOptions): boolean {
  if (!key || typeof key !== "string" || key.trim() === "") {
    return false;
  }

  const { limit, windowMs } = resolveOptions(opts);
  const now = Date.now();

  const existing = trackers.get(key);
  // Prune timestamps that have fallen outside the sliding window.
  const active = existing
    ? existing.timestamps.filter((t) => now - t < windowMs)
    : [];

  if (active.length < limit) {
    // If the entire previous tracker was stale, delete it before re-creating
    // so the map does not hold on to dead entries for callers that lapsed.
    if (existing && active.length === 0) {
      trackers.delete(key);
    }
    active.push(now);
    trackers.set(key, { timestamps: active });
    return true;
  }

  // Rate limit exceeded. Update the pruned list in-place so the next call
  // does not re-filter already-discarded timestamps.
  trackers.set(key, { timestamps: active });
  return false;
}

/**
 * Evicts all tracker entries whose timestamps have all expired relative to
 * `windowMs`. Intended to be called periodically by the API route handler
 * (e.g. every N requests) to remove entries for callers that went idle while
 * still rate-limited — a case that in-call pruning inside `allow()` cannot
 * reach without a new request from that caller.
 *
 * @param windowMs - Expiry threshold in milliseconds. Defaults to 60 000.
 *                   Must be a positive finite number; throws `RangeError` otherwise.
 */
export function cleanup(windowMs: number = 60_000): void {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new RangeError(
      `rateLimiter: cleanup windowMs must be a positive finite number (received ${windowMs})`
    );
  }
  const now = Date.now();
  for (const [key, tracker] of trackers.entries()) {
    const active = tracker.timestamps.filter((t) => now - t < windowMs);
    if (active.length === 0) {
      trackers.delete(key);
    } else {
      tracker.timestamps = active;
    }
  }
}
