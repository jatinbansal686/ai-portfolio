/**
 * Centralised, validated environment configuration.
 * Import `env` anywhere instead of reading `process.env` directly.
 */

import 'dotenv/config';

function optional(key: string, fallback: string): string {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

export const env = {
  port: Number(optional('PORT', '5050')),
  mongoUri: optional('MONGODB_URI', 'mongodb://127.0.0.1:27017/ai-portfolio'),
  clientOrigins: optional('CLIENT_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  anthropic: {
    apiKey: optional('ANTHROPIC_API_KEY', ''),
    model: optional('ANTHROPIC_MODEL', 'claude-sonnet-5'),
  },

  get isAiEnabled(): boolean {
    return this.anthropic.apiKey.length > 0;
  },

  get isProd(): boolean {
    return optional('NODE_ENV', 'development') === 'production';
  },
} as const;
