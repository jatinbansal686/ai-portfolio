# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Run from the repo root (single app, not a monorepo).

```bash
npm install
npm run dev          # Vite dev server (:5173) + local /api/chat middleware, hot reload
npm run build        # tsc --noEmit && vite build → static site in dist/
npm run preview      # serve the production build
npm run typecheck    # tsc --noEmit (covers src, api, shared)
npm run lint         # eslint .
npm run format       # prettier --write .   (format:check is the CI gate)
npm test             # vitest run  (unit tests live next to code as *.test.ts)
npm run test:watch   # vitest watch
```

After changes, the fast gate is `npm run typecheck && npm test`; CI additionally runs
`format:check`, `lint`, and `build` (`.github/workflows/ci.yml`).

No `.env` is required — the app boots and the agent falls back to keyword answers.
Add `ANTHROPIC_API_KEY` (+ optional `ANTHROPIC_MODEL`) to `.env` for the live agent.

## Architecture

A **Vercel-native single app**: a React + Vite SPA served statically, plus one
serverless function (`api/chat.ts`) for the AI agent. **No database, no Express
server** — content is bundled at build time. In production Vercel serves the SPA
and routes `/api/*` to functions; `vercel.json` rewrites all other paths to
`index.html` for client-side routing.

### Content has one source of truth

`shared/portfolio.ts` is the **only** place site content is authored. It is
imported directly (no fetch, no DB) by both sides:

```
shared/portfolio.ts ──▶ src/context/PortfolioContext.tsx ─▶ pages (synchronous, no loading state)
                    └──▶ api/_lib/persona.ts (buildPersona) ─▶ AI system prompt
```

Because the agent's knowledge is generated from the same content that fills the
pages, there is no second copy of the bio to keep in sync. **To change content:
edit `shared/portfolio.ts`** — the change flows to pages and the agent with no
rebuild step. To restyle, edit `src/styles/tokens.css`.

`shared/types.ts` is the single type contract for content **and** chat, imported
by the app and the function. `src/types/portfolio.ts` is a thin re-export of it
(kept so existing frontend imports resolve) — **do not** redefine the shapes there.

### The chat function

One HTTP entry point, `api/chat.ts` (POST `/api/chat`, `{ messages, answerLength? }`
→ `{ answer, source }`). It: rate-limits per IP → validates/clamps the body →
calls `generateReply`. The framework-agnostic logic lives in `api/_lib/reply.ts`
and is shared with the dev server (see below), so there's one implementation.

- `api/_lib/reply.ts` — with `ANTHROPIC_API_KEY` set, calls the Anthropic Messages
  API (lazy client, model from `ANTHROPIC_MODEL`, default `claude-sonnet-4-6`);
  otherwise returns `api/_lib/fallback.ts` keyword answers. Any API error also
  falls back. Always preserve the `source` field (`'anthropic' | 'fallback'`).
- `api/_lib/validate.ts` — bounds message count and per-message length (bill/DoS guard).
- `api/_lib/rateLimit.ts` — best-effort in-memory per-IP limit (swap for Upstash
  Redis if you need hard global limits).
- Files/dirs under `api/` starting with `_` are **not** routed by Vercel — that's
  why the helpers live in `api/_lib/`.

When touching chat behavior, keep the live and fallback paths coherent and the
`source` field intact.

### Local dev parity for /api/chat

Vite doesn't run Vercel functions, so `vite.config.ts` registers a dev-only
middleware that serves `/api/chat` by calling the **same** `reply.ts`/`validate.ts`
via Vite's `ssrLoadModule` (which transpiles the TS). Result: `npm run dev`
exercises the real agent (live or fallback) with no Vercel CLI. If you change the
request/response contract, update both `api/chat.ts` and this middleware.

### Frontend

`src/main.tsx` → `App.tsx` (react-router). `PortfolioContext` provides the bundled
content synchronously (no loading/error state). `hooks/useChat.ts` owns the
conversation and pipes replies into `hooks/useSpeech.ts` (browser Web Speech API —
voice is entirely client-side, no backend). CSS Modules + `styles/tokens.css`
design tokens make restyling a one-file change.

## Conventions

- **Everything is bundler-resolved** (Vite for the app, esbuild for Vercel
  functions, `tsc` bundler mode for typechecking). Use **extensionless** relative
  imports (`./persona`, `../../shared/types`) — no `.js` suffixes.
- Model IDs must be current/valid — a wrong ID makes every live call 404 and
  silently fall back. Defaults live in `api/_lib/reply.ts` / `.env.example`
  (`claude-sonnet-4-6`; alternatives `claude-opus-4-8`, `claude-haiku-4-5`).
- The Anthropic key is read **only** server-side (`process.env` in `api/_lib/reply.ts`).
  Never import it into `src/` or expose it to the browser bundle.
