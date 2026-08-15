interface RateLimitTracker {
  count: number;
  resetTime: number;
}

const attemptStore = new Map<string, RateLimitTracker>();

/**
 * In-Memory Rate Limiter for Login Endpoint Protection.
 * Tracks failed login attempts per IP/Email.
 */
export function checkRateLimit(
  identifier: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const tracker = attemptStore.get(identifier);

  if (!tracker || now > tracker.resetTime) {
    attemptStore.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { allowed: true, remaining: maxAttempts - 1, retryAfterSeconds: 0 };
  }

  if (tracker.count >= maxAttempts) {
    const retryAfterSeconds = Math.ceil((tracker.resetTime - now) / 1000);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  tracker.count += 1;
  attemptStore.set(identifier, tracker);

  return {
    allowed: true,
    remaining: maxAttempts - tracker.count,
    retryAfterSeconds: 0,
  };
}

/**
 * Clears rate limit tracking upon successful authentication.
 */
export function clearRateLimit(identifier: string): void {
  attemptStore.delete(identifier);
}
