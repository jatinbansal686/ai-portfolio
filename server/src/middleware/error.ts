import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

/** 404 handler for unmatched routes. */
export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Not found' });
}

/** Central error handler — logs the error and returns a clean JSON response. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('API error:', err);
  res.status(500).json({
    error: 'Internal server error',
    ...(env.isProd ? {} : { detail: message }),
  });
}
