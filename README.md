# Jatin Bansal — AI Agent Portfolio

A portfolio site whose centrepiece is an **AI agent** that answers questions about
me — by text _or_ voice — in first person.

- **React + Vite + TypeScript** — the UI: animated agent orb, chat, and four content pages
- **Vercel Serverless Function** (`/api/chat`) — proxies NVIDIA's free LLM API; the key stays server-side
- **No database** — all content lives in one bundled file, so hosting is $0 and there's nothing to run

The agent's knowledge is **generated from the same content that fills the pages**,
so you only ever describe yourself in one place.

---

## Project structure

```
AI-portfolio/
├── shared/
│   ├── portfolio.ts    ← ★ EDIT THIS to change all site content
│   └── types.ts        # the one type contract, used by the app AND the function
├── api/
│   ├── chat.ts         # Vercel Serverless Function: POST /api/chat
│   └── _lib/           # persona, fallback, reply, validate, rateLimit (not routed)
├── src/                # React app
│   ├── styles/tokens.css   ← ★ EDIT THIS to retune the whole look
│   ├── context/            # shares the bundled content app-wide
│   ├── hooks/              # useChat, useSpeech
│   ├── components/         # layout + agent UI
│   └── pages/              # Agent, Experience, Projects, Skills, Contact
├── public/             # favicon.svg, og.svg
├── vite.config.ts      # Vite + a dev middleware that serves /api/chat locally
└── vercel.json         # SPA rewrites
```

---

## Prerequisites

- **Node.js ≥ 20**
- _(Optional)_ a free **NVIDIA API key** for the live AI agent

---

## Quick start

```bash
npm install
cp .env.example .env       # optional — add NVIDIA_API_KEY for the live agent
npm run dev                # http://localhost:5173
```

That's it — no database, no seed step. `npm run dev` also serves `/api/chat`
locally (via a Vite middleware), so the agent works end-to-end while developing.

> No API key? The agent returns smart keyword-matched answers
> (`api/_lib/fallback.ts`) so it still works offline.

---

## The AI agent

`POST /api/chat` powers the agent (`{ messages, answerLength? }` → `{ answer, source }`).

- **With `NVIDIA_API_KEY` set**, it calls NVIDIA's OpenAI-compatible API
  (`integrate.api.nvidia.com`) using a system prompt generated from your
  portfolio content. The key is only ever read server-side (the function /
  Vercel env var) — never shipped to the browser.
- **Without a key**, it returns keyword-matched fallback answers.

The endpoint is rate-limited per IP (`api/_lib/rateLimit.ts`) so a public deploy
can't burn through your NVIDIA quota.

Get a free key at <https://build.nvidia.com/> and set in `.env` (local) or Vercel
env vars (prod):

```
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=deepseek-ai/deepseek-v4-flash   # any chat model id from build.nvidia.com
```

Voice (speech-to-text input + text-to-speech output) uses the browser Web Speech
API — no backend. Works best in Chrome; voice controls hide where unsupported.

---

## Editing your content

Everything on the site comes from **`shared/portfolio.ts`** — profile,
experience, projects, skills, stats, and contact details. Edit it and the change
flows to the pages **and** to what the AI agent knows — no rebuild step, no
database. To restyle, edit the design tokens in **`src/styles/tokens.css`**.

Adding a headshot: drop an image in `public/` (e.g. `headshot.jpg`) and set
`headshotUrl: '/headshot.jpg'` in `shared/portfolio.ts`. Otherwise the orb shows
your initials.

---

## Scripts

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm run dev`       | Vite dev server + local `/api/chat`, hot reload |
| `npm run build`     | Type-check, then build the static site (`dist`) |
| `npm run preview`   | Preview the production build locally            |
| `npm run typecheck` | `tsc --noEmit`                                  |
| `npm run lint`      | ESLint                                          |
| `npm run format`    | Prettier (write)                                |
| `npm test`          | Vitest (unit tests for the chat logic)          |

---

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it at <https://vercel.com/new>. Vercel auto-detects Vite — no config needed.
3. Add `NVIDIA_API_KEY` (and optionally `NVIDIA_MODEL`) in
   **Project → Settings → Environment Variables**.
4. Deploy. The SPA is served statically and `api/chat.ts` runs as a serverless function.

After the first deploy, replace `YOUR-DOMAIN` in `index.html`'s Open Graph tags
with your real Vercel URL (or custom domain) so link previews render correctly.
The social image is `public/og.svg`; some scrapers prefer PNG — convert it if you
want maximum compatibility.
