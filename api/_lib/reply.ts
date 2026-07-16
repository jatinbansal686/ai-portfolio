import Anthropic from '@anthropic-ai/sdk';
import { portfolio } from '../../shared/portfolio';
import type { AnswerLength, ChatMessage, ChatResponse } from '../../shared/types';
import { buildPersona } from './persona';
import { fallbackAnswer } from './fallback';

/**
 * Core chat logic, independent of any HTTP framework so it can run from both
 * the Vercel serverless function (api/chat.ts) and the Vite dev middleware
 * (vite.config.ts) — one implementation, tested in isolation.
 *
 * Uses the Anthropic Messages API when ANTHROPIC_API_KEY is set, otherwise a
 * keyword-based fallback so the agent still answers with no key configured.
 */

/** Default model — override with ANTHROPIC_MODEL. Sonnet 4.6 is the sweet spot
 *  for a portfolio chat agent (fast + inexpensive: $3/$15 per 1M tokens).
 *  Alternatives: claude-opus-4-8 (most capable) or claude-haiku-4-5 (cheapest). */
const DEFAULT_MODEL = 'claude-sonnet-4-6';

export function isAiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// Lazily constructed so the function/dev-server boots fine without a key.
let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

export interface ChatRequest {
  messages: ChatMessage[];
  answerLength?: AnswerLength;
}

export async function generateReply(req: ChatRequest): Promise<ChatResponse> {
  const answerLength: AnswerLength = req.answerLength === 'Detailed' ? 'Detailed' : 'Concise';
  const lastUserMessage = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  if (!isAiEnabled()) {
    return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
  }

  try {
    const system = buildPersona(portfolio, answerLength);
    const response = await getClient().messages.create({
      model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
      max_tokens: answerLength === 'Detailed' ? 700 : 380,
      system,
      messages: req.messages.slice(-12), // keep the last few turns for context
    });

    const answer = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();

    if (!answer) {
      return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
    }
    return { answer, source: 'anthropic' };
  } catch (err) {
    console.error('Anthropic call failed, using fallback:', err);
    return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
  }
}
