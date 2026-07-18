import OpenAI from 'openai';
import { portfolio } from '../../shared/portfolio';
import type { AnswerLength, ChatMessage, ChatResponse } from '../../shared/types';
import { buildPersona } from './persona';
import { fallbackAnswer } from './fallback';

/**
 * Core chat logic, independent of any HTTP framework so it can run from both
 * the Vercel serverless function (api/chat.ts) and the Vite dev middleware
 * (vite.config.ts) — one implementation, tested in isolation.
 *
 * Uses NVIDIA's OpenAI-compatible API (integrate.api.nvidia.com) when
 * NVIDIA_API_KEY is set, otherwise a keyword-based fallback so the agent
 * still answers with no key configured.
 */

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

/** Default model — override with NVIDIA_MODEL. Benchmarked against the persona
 *  prompt across the free catalogue: nemotron-3-super was the fastest model that
 *  stayed grounded (~1.4s p50 with reasoning off) and reliably admitted what it
 *  didn't know instead of inventing experience. If you change this, mind the
 *  reasoning flag below — the disable-thinking param name is family-specific, and
 *  a few families (e.g. Mistral) reject it outright. */
const DEFAULT_MODEL = 'nvidia/nemotron-3-super-120b-a12b';

/**
 * The pass-through param that turns a model's built-in reasoning OFF is
 * family-specific, and getting it wrong is not harmless:
 *   - DeepSeek expects `{ thinking: false }`.
 *   - NVIDIA Nemotron and Qwen expect `{ enable_thinking: false }` — and reasoning
 *     is ON by default, so if we don't disable it they spend the whole (small)
 *     max_tokens budget on hidden thinking and return EMPTY content, which we then
 *     treat as a failure and fall back. Slower AND worse.
 *   - Mistral tokenizers reject ANY chat_template_kwargs with a hard 400.
 * So attach only the key a family understands, and nothing for families we don't
 * recognise (they either don't need it or silently ignore it).
 */
function reasoningKwargs(model: string): Record<string, boolean> | undefined {
  if (model.startsWith('deepseek-ai/')) return { thinking: false };
  if (model.startsWith('nvidia/') || model.startsWith('qwen/')) return { enable_thinking: false };
  return undefined;
}

/**
 * Total wall-clock budget for NVIDIA, retries included.
 *
 * The free tier is shared and bursty: measured latency for a normal answer
 * ranges from ~1.5s to ~19s, and it intermittently returns a fast 503
 * ("Worker local total request limit reached"). So the budget must be roomy
 * enough for a slow-but-valid answer, yet MUST stay under the function's
 * maxDuration (vercel.json) — if Vercel kills the function the visitor gets a
 * hard 504 instead of the fallback answer, defeating the graceful degradation
 * this module exists to provide.
 */
const TOTAL_BUDGET_MS = 20_000;

/** Don't start an attempt that has no realistic chance of finishing in time. */
const MIN_ATTEMPT_MS = 3_000;

/** Backoff before each retry. NVIDIA's 503s fail fast (~0.4s), so retrying is
 *  cheap — the budget above, not this, is what bounds the worst case. */
const BACKOFF_MS = [400, 1_000];

export function isAiEnabled(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

// Lazily constructed so the function/dev-server boots fine without a key.
let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) client = new OpenAI({ baseURL: NVIDIA_BASE_URL, apiKey: process.env.NVIDIA_API_KEY });
  return client;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Transient failures worth retrying: NVIDIA's capacity 503s, rate limits, and
 *  dropped/timed-out connections. A 401/403/404 (bad key, wrong model id) will
 *  never fix itself, so those fall through to the fallback immediately. */
function isTransient(err: unknown): boolean {
  if (err instanceof OpenAI.APIConnectionError) return true; // includes timeouts
  if (err instanceof OpenAI.APIError) {
    const status = err.status;
    return status === 408 || status === 409 || status === 429 || (!!status && status >= 500);
  }
  return false;
}

async function createCompletion(messages: ChatMessage[], system: string, maxTokens: number): Promise<string> {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastErr: unknown;

  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < MIN_ATTEMPT_MS) break;

    try {
      const model = process.env.NVIDIA_MODEL || DEFAULT_MODEL;
      const response = await getClient().chat.completions.create(
        {
          model,
          max_tokens: maxTokens,
          temperature: 0.7,
          top_p: 0.95,
          messages: [{ role: 'system', content: system }, ...messages],
          // Disable the model's built-in reasoning so the small max_tokens budget
          // buys answer, not hidden thinking. The param name is family-specific
          // (see reasoningKwargs); an undefined value is dropped by the SDK, so
          // families that reject the param (Mistral 400s) never receive it.
          // @ts-expect-error NVIDIA-specific pass-through param, not in OpenAI types
          chat_template_kwargs: reasoningKwargs(model),
        },
        // We own the retry loop (the SDK's default of 2 is unaware of our
        // deadline), and cap each attempt at the time actually left.
        { timeout: remaining, maxRetries: 0 },
      );
      return (response.choices[0]?.message?.content ?? '').trim();
    } catch (err) {
      lastErr = err;
      const backoff = BACKOFF_MS[attempt];
      if (!isTransient(err) || backoff === undefined) break;
      // Only sleep if a real attempt could still follow it.
      if (deadline - Date.now() < backoff + MIN_ATTEMPT_MS) break;
      console.warn(`NVIDIA attempt ${attempt + 1} failed (${describe(err)}), retrying…`);
      await sleep(backoff);
    }
  }

  throw lastErr ?? new Error('NVIDIA budget exhausted before any attempt completed');
}

function describe(err: unknown): string {
  if (err instanceof OpenAI.APIError) return `HTTP ${err.status}`;
  return err instanceof Error ? err.message : String(err);
}

export interface ChatRequest {
  messages: ChatMessage[];
  answerLength?: AnswerLength;
}

export async function generateReply(req: ChatRequest): Promise<ChatResponse> {
  const answerLength: AnswerLength = req.answerLength === 'Detailed' ? 'Detailed' : 'Concise';
  const lastUserMessage = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  if (!isAiEnabled()) {
    return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
  }

  try {
    const answer = await createCompletion(
      req.messages.slice(-12), // keep the last few turns for context
      buildPersona(portfolio, answerLength),
      answerLength === 'Detailed' ? 700 : 380,
    );

    if (!answer) {
      return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
    }
    return { answer, source: 'nvidia' };
  } catch (err) {
    console.error('NVIDIA call failed, using fallback:', describe(err));
    return { answer: fallbackAnswer(lastUserMessage, portfolio), source: 'fallback' };
  }
}
