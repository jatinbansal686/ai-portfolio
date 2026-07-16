import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDb } from './db/connect.js';
import { apiRouter } from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

async function bootstrap(): Promise<void> {
  const app = express();

  app.use(express.json({ limit: '100kb' }));
  app.use(
    cors({
      origin: env.clientOrigins.length ? env.clientOrigins : true,
    }),
  );

  app.use('/api', apiRouter);
  app.use(notFound);
  app.use(errorHandler);

  // Connect to Mongo, but don't crash the whole server if it's momentarily
  // unavailable — the portfolio service falls back to the seed file.
  try {
    await connectDb();
    console.log('✓ MongoDB connected');
  } catch (err) {
    console.warn('⚠ MongoDB connection failed — serving fallback content. Detail:', err);
  }

  app.listen(env.port, () => {
    console.log(`✓ API listening on http://localhost:${env.port}`);
    console.log(`  AI agent: ${env.isAiEnabled ? `live (${env.anthropic.model})` : 'fallback mode (no ANTHROPIC_API_KEY)'}`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
