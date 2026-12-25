/**
 * In-memory rate limiter for AI lesson generation (Step A6).
 * Lives per server instance; enough to stop a single client from spamming the LLM.
 */

export const DEFAULT_RATE_LIMIT = 5;
export const DEFAULT_WINDOW_MS = 60_000;

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit: number = DEFAULT_RATE_LIMIT,
  windowMs: number = DEFAULT_WINDOW_MS,
  now: number = Date.now(),
): RateLimitResult {
  const windowStart = now - windowMs;
  const recent = (buckets.get(key) ?? []).filter((time) => time > windowStart);

  if (recent.length >= limit) {
    buckets.set(key, recent);
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  // Keep the map from growing forever on a long-running server.
  if (buckets.size > 1000) {
    for (const [bucketKey, times] of buckets) {
      if (times.every((time) => time <= windowStart)) buckets.delete(bucketKey);
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/** Test helper: forget all rate-limit state. */
export function resetRateLimits(): void {
  buckets.clear();
}
