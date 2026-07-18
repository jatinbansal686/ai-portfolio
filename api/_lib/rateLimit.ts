/**
 * Best-effort in-memory rate limiter for the chat endpoint.
 *
 * Serverless functions are stateless across cold starts and can run on several
 * concurrent instances, so this caps abuse from a single caller against a warm
 * instance rather than guaranteeing a global limit. That's enough to protect a
 * personal portfolio's NVIDIA API quota. For hard, global limits (higher traffic
 * or stricter cost control) swap this for a shared store — e.g. Upstash Redis
 * with @upstash/ratelimit — behind the same allow() signature.
 */

interface Window {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 15; // per IP per window
const hits = new Map<string, Window>();

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the window resets — send as Retry-After when blocked. */
  retryAfter: number;
}

export function rateLimit(key: string, now: number = Date.now()): RateLimitResult {
  // Opportunistically evict stale windows so the map can't grow unbounded.
  if (hits.size > 5000) {
    for (const [k, w] of hits) if (w.resetAt <= now) hits.delete(k);
  }

  const existing = hits.get(key);
  if (!existing || existing.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }

  existing.count += 1;
  if (existing.count > MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((existing.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

/** Extract a best-effort client IP from proxy headers (Vercel sets these). */
export function clientIp(headers: Record<string, string | string[] | undefined>): string {
  const fwd = headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  return raw?.split(',')[0]?.trim() || 'unknown';
}
