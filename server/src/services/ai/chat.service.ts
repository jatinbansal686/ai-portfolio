import { env } from '../../config/env.js';
import { getPortfolio } from '../portfolio.service.js';
import { buildPersona, type AnswerLength } from './persona.js';
import { completeChat, type ChatTurn } from './anthropic.js';
import { fallbackAnswer } from './fallback.js';

export interface ChatRequest {
  messages: ChatTurn[];
  answerLength?: AnswerLength;
}

export interface ChatResult {
  /** The agent's reply text (safe to read aloud). */
  answer: string;
  /** 'anthropic' when the live model answered, 'fallback' when offline. */
  source: 'anthropic' | 'fallback';
}

/**
 * Produce an agent reply. Uses the Anthropic API when a key is configured,
 * otherwise a keyword-based fallback so the site works out of the box.
 */
export async function generateReply(req: ChatRequest): Promise<ChatResult> {
  const content = await getPortfolio();
  const answerLength: AnswerLength = req.answerLength === 'Detailed' ? 'Detailed' : 'Concise';
  const lastUserMessage = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  if (!env.isAiEnabled) {
    return { answer: fallbackAnswer(lastUserMessage, content), source: 'fallback' };
  }

  try {
    const system = buildPersona(content, answerLength);
    const answer = await completeChat({
      system,
      messages: req.messages.slice(-12), // keep the last few turns for context
      maxTokens: answerLength === 'Detailed' ? 700 : 380,
    });
    if (!answer) {
      return { answer: fallbackAnswer(lastUserMessage, content), source: 'fallback' };
    }
    return { answer, source: 'anthropic' };
  } catch (err) {
    console.error('Anthropic call failed, using fallback:', err);
    return { answer: fallbackAnswer(lastUserMessage, content), source: 'fallback' };
  }
}
