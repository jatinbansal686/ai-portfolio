import type { PortfolioContent, ChatMessage, ChatResponse } from '../types/portfolio';

/**
 * Tiny fetch wrapper. In dev, Vite proxies /api to the Express server
 * (see vite.config.ts); in prod they're served from the same origin.
 */
const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error((detail as { error?: string }).error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getPortfolio: () => request<PortfolioContent>('/portfolio'),

  chat: (messages: ChatMessage[], answerLength: 'Concise' | 'Detailed' = 'Concise') =>
    request<ChatResponse>('/chat', {
      method: 'POST',
      body: JSON.stringify({ messages, answerLength }),
    }),
};
