import type { Request, Response, NextFunction } from 'express';
import { getPortfolio } from '../services/portfolio.service.js';

/** GET /api/portfolio — returns the full content bundle for the frontend. */
export async function getPortfolioHandler(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const content = await getPortfolio();
    res.json(content);
  } catch (err) {
    next(err);
  }
}
