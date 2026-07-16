import { describe, it, expect } from 'vitest';
import { fallbackAnswer } from './fallback';
import { portfolio } from '../../shared/portfolio';

describe('fallbackAnswer', () => {
  it('answers hiring questions and shares the email', () => {
    const answer = fallbackAnswer('why should we hire you?', portfolio);
    expect(answer).toContain(portfolio.profile.contact.email);
  });

  it('answers project questions with a real project', () => {
    const answer = fallbackAnswer('tell me about your projects', portfolio);
    expect(answer).toContain(portfolio.projects[0].name);
  });

  it('gives a helpful default (with contact) for unknown questions', () => {
    const answer = fallbackAnswer('what is the weather today', portfolio);
    expect(answer.length).toBeGreaterThan(0);
    expect(answer).toContain(portfolio.profile.contact.email);
  });
});
