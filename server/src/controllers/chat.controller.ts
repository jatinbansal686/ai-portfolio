import type { Request, Response, NextFunction } from 'express';
import { generateReply } from '../services/ai/chat.service.js';
import type { ChatTurn } from '../services/ai/anthropic.js';

/** Basic request-body validation for POST /api/chat. */
function parseMessages(body: unknown): ChatTurn[] | null {
  if (typeof body !== 'object' || body === null) return null;
  const { messages } = body as { messages?: unknown };
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const parsed: ChatTurn[] = [];
  for (const m of messages) {
    if (typeof m !== 'object' || m === null) return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    parsed.push({ role, content: content.slice(0, 2000) }); // clamp each message length
  }
  return parsed;
}

/** POST /api/chat — { messages, answerLength? } -> { answer, source }. */
export async function chatHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const messages = parseMessages(req.body);
    if (!messages) {
      res.status(400).json({ error: 'Body must be { messages: [{ role, content }], answerLength? }.' });
      return;
    }
    const answerLength = (req.body as { answerLength?: unknown }).answerLength;
    const result = await generateReply({
      messages,
      answerLength: answerLength === 'Detailed' ? 'Detailed' : 'Concise',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
