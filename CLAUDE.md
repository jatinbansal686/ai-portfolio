# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Run from the repo root (npm workspaces). `-w server` / `-w client` targets a single workspace.

```bash
npm install            # install both workspaces
npm run dev            # server (:5050) + client (:5173) with hot reload
npm run seed           # wipe & reload MongoDB from server/src/data/portfolio.ts
npm run build          # build client then server (both type-check first)
npm run typecheck      # tsc --noEmit across both workspaces — the only automated check
npm run start          # run server production-style (tsx, no watch)
```

There is **no test runner and no linter** configured. `npm run typecheck` (i.e. `tsc --noEmit`) is the verification step — run it after changes. Server dev/start/seed all run TypeScript directly via `tsx` (no build step needed for local dev).

Server env lives in `server/.env` (copy from `server/.env.example`). Everything has a default, so the app boots with no `.env` at all.

## Architecture

MERN + TypeScript. `server/` is Express + Mongoose; `client/` is React + Vite + react-router. In dev, Vite proxies `/api` → `http://localhost:5050` (see `client/vite.config.ts`), so there's no CORS friction and the client always calls a relative `/api`.

### Content has one source of truth

`server/src/data/portfolio.ts` is the **only** place site content is authored. It flows outward in one direction:

```
data/portfolio.ts ──seed──▶ MongoDB ──getPortfolio()──▶ ┬─▶ GET /api/portfolio ─▶ pages
                                                         └─▶ buildPersona() ─▶ AI system prompt
```

Because the AI agent's knowledge is generated from the same content that fills the pages (`services/ai/persona.ts` builds the system prompt from `PortfolioContent`), there is no second copy of the bio to keep in sync. **To change site content: edit `data/portfolio.ts`, then `npm run seed`.** Editing the DB directly also works but is overwritten on the next seed. To restyle, edit `client/src/styles/tokens.css`.

`server/src/types/portfolio.ts` is the shared contract for the shapes above — seed data, Mongoose models, REST responses, and the persona builder all conform to it. `client/src/types/portfolio.ts` is a parallel copy for the frontend; keep the two in sync when adding fields.

### Two designed-in fallbacks (the app never hard-fails)

1. **No MongoDB** → `portfolio.service.getPortfolio()` returns the static seed content instead, per-section (`index.ts` logs a warning but keeps serving). The site renders even with Mongo down/unseeded.
2. **No `ANTHROPIC_API_KEY`** → `services/ai/chat.service.generateReply()` routes to `services/ai/fallback.ts`, a keyword matcher over the portfolio content, and returns `source: 'fallback'`. Any Anthropic API error also falls back. With a key set it calls the Messages API (`services/ai/anthropic.ts`, lazily-constructed client) using the generated persona.

When touching chat behavior, keep both the live (`anthropic.ts`) and offline (`fallback.ts`) paths coherent, and preserve the `source` field so `/api/health` and the client can tell which answered.

### Request flow

`routes/index.ts` → `controllers/*` → `services/*`. Three endpoints only: `GET /api/health`, `GET /api/portfolio`, `POST /api/chat` (`{ messages, answerLength? }` → `{ answer, source }`; the service trims history to the last 12 turns). Client side: `PortfolioContext` fetches `/api/portfolio` once and shares it app-wide; `hooks/useChat.ts` owns the conversation and pipes replies into `hooks/useSpeech.ts` (browser Web Speech API — voice is entirely client-side, no backend).

## Conventions

- **Server is native ESM with `moduleResolution: Bundler`.** Relative imports in `.ts` source use `.js` extensions (e.g. `import { env } from './config/env.js'`). Match this — new server modules must import siblings with the `.js` suffix. The client (Vite) uses extensionless imports; don't mix the styles.
- Read all env through the centralized `server/src/config/env.ts` `env` object (which applies defaults), never `process.env` directly.
- Default port is **5050**, not 5000 (5000 collides with macOS AirPlay Receiver).
