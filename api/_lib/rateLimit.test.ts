import { describe, it, expect } from 'vitest';
import { rateLimit } from './rateLimit';

describe('rateLimit', () => {
  it('allows up to the limit, then blocks within the window', () => {
    const now = 1000;
    for (let i = 0; i < 15; i++) {
      expect(rateLimit('ip-a', now).allowed).toBe(true);
    }
    const blocked = rateLimit('ip-a', now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it('resets once the window has elapsed', () => {
    rateLimit('ip-b', 0);
    expect(rateLimit('ip-b', 61_000).allowed).toBe(true);
  });
});
