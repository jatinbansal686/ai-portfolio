import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parseChatRequest } from './_lib/validate';
import { generateReply } from './_lib/reply';
import { rateLimit, clientIp } from './_lib/rateLimit';

/**
 * POST /api/chat — { messages, answerLength? } -> { answer, source }.
 *
 * The Anthropic API key lives only in this server-side function (Vercel env
 * var), never in the browser bundle. Rate-limited per IP to protect the bill.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const limit = rateLimit(clientIp(req.headers));
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfter));
    res.status(429).json({ error: 'Too many requests — please slow down.' });
    return;
  }

  const parsed = parseChatRequest(req.body);
  if (!parsed) {
    res.status(400).json({ error: 'Body must be { messages: [{ role, content }], answerLength? }.' });
    return;
  }

  try {
    const result = await generateReply(parsed);
    res.status(200).json(result);
  } catch (err) {
    console.error('chat handler error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
