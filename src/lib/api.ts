import type { AnswerLength, ChatMessage, ChatResponse } from '../types/portfolio';

/**
 * Calls the chat serverless function. Same-origin in production (Vercel serves
 * the SPA and /api/* together); in dev, a Vite middleware handles /api/chat
 * (see vite.config.ts). Portfolio content is bundled, not fetched.
 */
export const api = {
  chat: async (messages: ChatMessage[], answerLength: AnswerLength = 'Concise'): Promise<ChatResponse> => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, answerLength }),
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      throw new Error((detail as { error?: string }).error ?? `Request failed: ${res.status}`);
    }
    return res.json() as Promise<ChatResponse>;
  },
};
