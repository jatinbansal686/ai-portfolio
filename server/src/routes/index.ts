import { Router } from 'express';
import { getPortfolioHandler } from '../controllers/portfolio.controller.js';
import { chatHandler } from '../controllers/chat.controller.js';
import { env } from '../config/env.js';

export const apiRouter = Router();

// Health / status — also reports whether the live AI is configured.
apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, aiEnabled: env.isAiEnabled, model: env.isAiEnabled ? env.anthropic.model : null });
});

apiRouter.get('/portfolio', getPortfolioHandler);
apiRouter.post('/chat', chatHandler);
