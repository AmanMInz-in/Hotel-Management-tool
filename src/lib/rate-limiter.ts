// Sliding window in-memory rate limiter to protect against brute-force attacks (CWE-307)

interface RateLimitRecord {
  attempts: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale records periodically
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    rateLimitStore.forEach((record, key) => {
      if (now > record.resetAt) {
        rateLimitStore.delete(key);
      }
    });
  }, 60000);
}

export function checkRateLimit(
  identifier: string,
  maxAttempts = 5,
  windowMs = 5 * 60 * 1000 // 5 minutes window
): { allowed: boolean; remaining: number; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);

  if (!record || now > record.resetAt) {
    rateLimitStore.set(identifier, {
      attempts: 1,
      resetAt: now + windowMs,
    });
    return { allowed: true, remaining: maxAttempts - 1 };
  }

  if (record.attempts >= maxAttempts) {
    const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  record.attempts += 1;
  return { allowed: true, remaining: maxAttempts - record.attempts };
}

export function resetRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier);
}
