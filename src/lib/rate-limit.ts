interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 2000;

function pruneExpired(now: number) {
  for (const [k, bucket] of buckets.entries()) {
    if (now > bucket.resetAt) {
      buckets.delete(k);
    }
  }
}

/** Sliding-window per-IP rate limiter with bounded memory cleanup. */
export function checkRateLimit(
  key: string,
  limit = 25,
  windowMs = 60_000,
  now = Date.now()
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  if (buckets.size >= MAX_BUCKETS) {
    pruneExpired(now);
  }

  const current = buckets.get(key);

  if (!current || now > current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterSeconds,
  };
}

export function resetRateLimitsForTest() {
  buckets.clear();
}

export function getRateLimiterBucketCount(): number {
  return buckets.size;
}
