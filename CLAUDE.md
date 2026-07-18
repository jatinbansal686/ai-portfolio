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
npx vitest run api/_lib/validate.test.ts   # single file; add -t '<name>' for one test
```

Node 22 (`engines` in package.json; CI also runs on 22).

After changes, the fast gate is `npm run typecheck && npm test`; CI additionally runs
`format:check`, `lint`, and `build` (`.github/workflows/ci.yml`).

No `.env` is required — the app boots and the agent falls back to keyword answers.
Add `NVIDIA_API_KEY` (+ optional `NVIDIA_MODEL`) to `.env` for the live agent.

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

- `api/_lib/reply.ts` — with `NVIDIA_API_KEY` set, calls NVIDIA's OpenAI-compatible
  chat completions API at `integrate.api.nvidia.com/v1` via the `openai` SDK (lazy
  client, model from `NVIDIA_MODEL`, default `nvidia/nemotron-3-super-120b-a12b`,
  built-in reasoning explicitly disabled for latency); otherwise returns
  `api/_lib/fallback.ts` keyword answers. Any API error also falls back. Always
  preserve the `source` field (`'nvidia' | 'fallback'`).

  **The retry budget is load-bearing.** NVIDIA's free tier is bursty: it returns
  fast 503s (`ResourceExhausted`) under load, and normal answers have been measured
  anywhere from ~1.5s to ~19s. So `reply.ts` owns its retry loop (SDK `maxRetries: 0`
  — the SDK's default of 2 can't see our deadline) bounded by `TOTAL_BUDGET_MS`,
  passing each attempt a shrinking `timeout`. Two invariants to preserve when
  touching this:
  1. `TOTAL_BUDGET_MS` **must stay under** `maxDuration` in `vercel.json` (currently
     20s vs 30s). If Vercel kills the function first, the visitor gets a hard 504
     instead of the fallback answer — the opposite of the intended degradation.
  2. Only retry transient failures (503/429/408/409/connection). A 401/403/404 means
     a bad key or wrong model id and will never fix itself — retrying just burns the
     budget. `api/_lib/reply.test.ts` mocks the SDK to lock both in.

  **The reasoning kill-switch is family-specific.** The pass-through that turns a
  model's built-in reasoning off is not one param: DeepSeek wants `{ thinking: false }`,
  NVIDIA Nemotron and Qwen want `{ enable_thinking: false }` (and default reasoning
  ON — leave it on and they burn the whole `max_tokens` budget on hidden thinking and
  return empty content → silent fallback), and Mistral tokenizers reject any
  `chat_template_kwargs` with a hard 400. `reasoningKwargs()` in `reply.ts` maps model
  id → the right key (or none); `reply.test.ts` locks the mapping and the empty-answer
  fallback. So `NVIDIA_MODEL` is not a free swap — an unrecognised family runs with
  reasoning on or 400s. Benchmarked default is `nvidia/nemotron-3-super-120b-a12b`.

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
content synchronously (no loading/error state). CSS Modules + `styles/tokens.css`
design tokens make restyling a one-file change (except the home page — see below).

The home page (`/`, `src/pages/AgentPage.tsx`) is **"Oreo"**: a full-screen Three.js
holographic orb with the nav overlaid and a **voice-only** conversation — there is no
text chat. The orb was ported from a separate open-source Next.js project (the original
"ULTRON orb UI"): `src/lib/orbScene.ts` is the framework-agnostic Three.js scene
(verbatim, plus a `setEnergy(0..1)` hook), mounted by
`src/components/agent/OreoOrb.tsx` and lazy-loaded so three.js is code-split out
of the entry bundle. Its black/amber/monospace styles are scoped to that page
(CSS Modules) so they don't leak onto the other (cyan-themed) pages.

`hooks/useOreoVoice.ts` owns the hands-free voice loop: the visitor taps start (user
gesture) → `getUserMedia` mic prompt → Oreo greets aloud → then loops
listen (`SpeechRecognition`) → `POST /api/chat` (via `src/lib/api.ts`, the same NVIDIA
brain) → speak the reply (`speechSynthesis`) → re-listen. Speech is entirely
client-side; only the answer text comes from the backend. The loop is a ref-driven
state machine (`activeRef`/`phaseRef`/`runIdRef` epoch + an error-streak backoff) —
preserve those invariants when touching it (a late `/api/chat` reply must not speak
into a stopped-then-restarted session; a broken recognizer must not tight-loop).
`AgentPage` maps the phase to the orb's `energy` so it visibly reacts (calm idle →
blazing while speaking).

## Conventions

- **Everything is bundler-resolved** (Vite for the app, esbuild for Vercel
  functions, `tsc` bundler mode for typechecking). Use **extensionless** relative
  imports (`./persona`, `../../shared/types`) — no `.js` suffixes.
- Model IDs must be valid on build.nvidia.com — a wrong ID makes every live call
  404 and silently fall back. Defaults live in `api/_lib/reply.ts` / `.env.example`
  (`nvidia/nemotron-3-super-120b-a12b`). Changing the family also means the reasoning
  flag above — see `reasoningKwargs()`.
- The NVIDIA key is read **only** server-side (`process.env` in `api/_lib/reply.ts`).
  Never import it into `src/` or expose it to the browser bundle.
