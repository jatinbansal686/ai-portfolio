/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Dev-only middleware that serves POST /api/chat locally. Vite does not run the
 * Vercel serverless functions, so this bridges to the SAME chat logic (via
 * Vite's SSR loader, which transpiles the TypeScript on the fly). Result:
 * `npm run dev` exercises the real agent — live model if ANTHROPIC_API_KEY is
 * set, otherwise the keyword fallback — with no Vercel CLI needed. In
 * production the actual function in api/chat.ts handles the same route.
 */
function chatApiDevServer(env: Record<string, string>): Plugin {
  return {
    name: 'chat-api-dev',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      // Surface server-only env vars (not VITE_-prefixed) to the reply logic.
      if (env.ANTHROPIC_API_KEY) process.env.ANTHROPIC_API_KEY = env.ANTHROPIC_API_KEY;
      if (env.ANTHROPIC_MODEL) process.env.ANTHROPIC_MODEL = env.ANTHROPIC_MODEL;

      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        res.setHeader('Content-Type', 'application/json');
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};

          const { parseChatRequest } = await server.ssrLoadModule('/api/_lib/validate.ts');
          const { generateReply } = await server.ssrLoadModule('/api/_lib/reply.ts');

          const parsed = parseChatRequest(body);
          if (!parsed) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({ error: 'Body must be { messages: [{ role, content }], answerLength? }.' }),
            );
            return;
          }
          res.statusCode = 200;
          res.end(JSON.stringify(await generateReply(parsed)));
        } catch (err) {
          console.error('[dev] /api/chat error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), chatApiDevServer(env)],
    server: { port: 5173 },
    test: {
      environment: 'node',
      include: ['api/**/*.test.ts', 'src/**/*.test.ts'],
    },
  };
});
