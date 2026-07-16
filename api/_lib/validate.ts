import type { AnswerLength, ChatMessage } from '../../shared/types';

export interface ParsedChatRequest {
  messages: ChatMessage[];
  answerLength: AnswerLength;
}

/**
 * Validate and clamp the POST /api/chat body. Returns null on anything
 * malformed so the caller can reply 400. Both the message count and each
 * message's length are bounded to keep requests small and the AI bill sane.
 */
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 2000;

export function parseChatRequest(body: unknown): ParsedChatRequest | null {
  if (typeof body !== 'object' || body === null) return null;
  const { messages, answerLength } = body as { messages?: unknown; answerLength?: unknown };

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return null;
  }

  const parsed: ChatMessage[] = [];
  for (const m of messages) {
    if (typeof m !== 'object' || m === null) return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    parsed.push({ role, content: content.slice(0, MAX_MESSAGE_CHARS) });
  }

  return {
    messages: parsed,
    answerLength: answerLength === 'Detailed' ? 'Detailed' : 'Concise',
  };
}
