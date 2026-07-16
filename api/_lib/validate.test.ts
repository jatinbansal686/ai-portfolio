import { describe, it, expect } from 'vitest';
import { parseChatRequest } from './validate';

describe('parseChatRequest', () => {
  it('rejects non-objects and empty message lists', () => {
    expect(parseChatRequest(null)).toBeNull();
    expect(parseChatRequest({})).toBeNull();
    expect(parseChatRequest({ messages: [] })).toBeNull();
  });

  it('rejects invalid roles or non-string content', () => {
    expect(parseChatRequest({ messages: [{ role: 'system', content: 'x' }] })).toBeNull();
    expect(parseChatRequest({ messages: [{ role: 'user', content: 42 }] })).toBeNull();
  });

  it('accepts a valid body and defaults answerLength to Concise', () => {
    const parsed = parseChatRequest({ messages: [{ role: 'user', content: 'hi' }] });
    expect(parsed).not.toBeNull();
    expect(parsed?.answerLength).toBe('Concise');
    expect(parsed?.messages).toHaveLength(1);
  });

  it('clamps overly long message content to 2000 chars', () => {
    const parsed = parseChatRequest({ messages: [{ role: 'user', content: 'a'.repeat(5000) }] });
    expect(parsed?.messages[0].content).toHaveLength(2000);
  });
});
