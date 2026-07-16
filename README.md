# Jatin Bansal — AI Agent Portfolio (MERN + TypeScript)

A portfolio site whose centrepiece is an **AI agent** that answers questions about
me — by text *or* voice — in first person. Built on the **MERN** stack in
TypeScript, faithfully reproducing the original Claude design.

- **M**ongoDB — stores all portfolio content (seeded from one editable file)
- **E**xpress — REST API + a proxy to the Anthropic API for the chat agent
- **R**eact (Vite) — the UI: animated agent orb, chat, and four content pages
- **N**ode — runtime

The agent's knowledge is **generated from the same content that fills the pages**,
so you only ever describe yourself in one place.

---

## Project structure

```
AI-portfolio/
├── package.json            # npm workspaces + dev/build/seed scripts
├── server/                 # Express + Mongoose API (TypeScript)
│   └── src/
│       ├── data/portfolio.ts     ← ★ EDIT THIS to change all site content
│       ├── models/               # Mongoose schemas
│       ├── routes/ controllers/  # HTTP layer
│       ├── services/             # portfolio + AI (persona, anthropic, fallback)
│       ├── seed/seed.ts          # loads data/portfolio.ts into MongoDB
│       └── index.ts              # server entry
└── client/                 # React + Vite frontend (TypeScript)
    └── src/
        ├── styles/tokens.css     ← ★ EDIT THIS to retune the whole look
        ├── context/              # shared portfolio data
        ├── hooks/                # useChat, useSpeech
        ├── components/           # layout + agent UI
        └── pages/                # Agent, Experience, Projects, Skills, Contact
```

---

## Prerequisites

- **Node.js ≥ 20**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) — or a MongoDB Atlas URI
- *(Optional)* an **Anthropic API key** for the live AI agent

---

## Quick start

```bash
# 1. Install all dependencies (both workspaces)
npm install

# 2. Configure the server
cp server/.env.example server/.env
#    Edit server/.env if needed (Mongo URI, Anthropic key). Both are optional
#    for a first run — the app works with local Mongo and a canned-answer agent.

# 3. Seed MongoDB with your content
npm run seed

# 4. Run the API (:5050) and the frontend (:5173) together
npm run dev
```

Open **http://localhost:5173**.

> No MongoDB running? The API automatically falls back to the content in
> `server/src/data/portfolio.ts`, so the site still renders — you just won't be
> editing content through the database until Mongo is up and you've seeded it.

---

## The AI agent

`POST /api/chat` powers the agent.

- **With `ANTHROPIC_API_KEY` set** in `server/.env`, it calls the Anthropic
  Messages API using a system prompt generated from your portfolio content.
- **Without a key**, it returns smart keyword-matched answers (see
  `server/src/services/ai/fallback.ts`) so the demo works offline.

Get a key at <https://console.anthropic.com/> and set:

```
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-5
```

Voice (speech-to-text input + text-to-speech output) uses the browser Web Speech
API — no backend needed. It works best in Chrome; the UI hides voice controls in
browsers that don't support it.

---

## Editing your content

Everything on the site comes from **`server/src/data/portfolio.ts`** — profile,
experience, projects, skills, stats, and contact details. After editing it:

```bash
npm run seed      # re-load the content into MongoDB
```

The change flows to the pages **and** to what the AI agent knows. To restyle,
edit the design tokens in **`client/src/styles/tokens.css`**.

Adding a headshot: drop an image in `client/public/` (e.g. `headshot.jpg`) and set
`headshotUrl: '/headshot.jpg'` in `portfolio.ts`. Otherwise the orb shows your
initials.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run server + client with hot reload |
| `npm run seed` | Reset & seed MongoDB from the content file |
| `npm run build` | Type-check and build client + server |
| `npm run start` | Run the server (production-style) |
| `npm run typecheck` | Type-check both workspaces |

---

## API reference

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Status + whether the live AI is configured |
| `GET` | `/api/portfolio` | Full content bundle (profile, experience, projects, skills, stats) |
| `POST` | `/api/chat` | `{ messages: [{ role, content }], answerLength? }` → `{ answer, source }` |
```
