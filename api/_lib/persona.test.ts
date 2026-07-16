import { describe, it, expect } from 'vitest';
import { buildPersona } from './persona';
import { portfolio } from '../../shared/portfolio';

describe('buildPersona', () => {
  it('includes the name and contact email', () => {
    const system = buildPersona(portfolio, 'Concise');
    expect(system).toContain(portfolio.profile.name);
    expect(system).toContain(portfolio.profile.contact.email);
  });

  it('varies the length guidance by answerLength', () => {
    expect(buildPersona(portfolio, 'Concise')).toContain('2-4 sentences');
    expect(buildPersona(portfolio, 'Detailed')).toContain('3-5 sentences');
  });
});
