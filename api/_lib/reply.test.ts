import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OpenAI from 'openai';

/**
 * Exercises the retry/fallback policy around NVIDIA's flaky free tier without
 * touching the network: the OpenAI client is mocked so we can force 503s,
 * auth errors and slow responses on demand.
 */

const create = vi.fn();

vi.mock('openai', async () => {
  const actual = await vi.importActual<typeof import('openai')>('openai');
  class MockOpenAI {
    chat = { completions: { create } };
    static APIError = actual.default.APIError;
    static APIConnectionError = actual.default.APIConnectionError;
  }
  return { ...actual, default: MockOpenAI };
});

/** Build a real SDK APIError so isTransient()'s instanceof checks are exercised. */
function apiError(status: number) {
  return new OpenAI.APIError(status, { error: { message: `boom ${status}` } }, undefined, undefined);
}

function ok(text: string) {
  return { choices: [{ message: { content: text } }] };
}

async function loadReply() {
  vi.resetModules();
  return import('./reply');
}

beforeEach(() => {
  create.mockReset();
  vi.useRealTimers();
  process.env.NVIDIA_API_KEY = 'nvapi-test-key';
});

afterEach(() => {
  delete process.env.NVIDIA_API_KEY;
  delete process.env.NVIDIA_MODEL;
});

describe('generateReply', () => {
  it('retries NVIDIA capacity 503s and returns the eventual live answer', async () => {
    create.mockRejectedValueOnce(apiError(503)).mockResolvedValueOnce(ok('Live answer.'));

    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    expect(create).toHaveBeenCalledTimes(2);
    expect(res).toEqual({ answer: 'Live answer.', source: 'nvidia' });
  });

  it('gives up after exhausting retries and falls back', async () => {
    create.mockRejectedValue(apiError(503));

    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'skills?' }] });

    // Initial attempt + the two configured backoffs.
    expect(create).toHaveBeenCalledTimes(3);
    expect(res.source).toBe('fallback');
    expect(res.answer.length).toBeGreaterThan(0);
  });

  it('does not retry auth/model errors that cannot fix themselves', async () => {
    create.mockRejectedValue(apiError(403));

    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    expect(create).toHaveBeenCalledTimes(1);
    expect(res.source).toBe('fallback');
  });

  it('passes each attempt a timeout so a hung call cannot outlive the function', async () => {
    create.mockResolvedValueOnce(ok('Live answer.'));

    const { generateReply } = await loadReply();
    await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    const [, options] = create.mock.calls[0];
    expect(options.maxRetries).toBe(0); // our loop owns retries, not the SDK
    expect(options.timeout).toBeGreaterThan(0);
    expect(options.timeout).toBeLessThanOrEqual(20_000);
  });

  it('falls back without calling NVIDIA when no key is configured', async () => {
    delete process.env.NVIDIA_API_KEY;

    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    expect(create).not.toHaveBeenCalled();
    expect(res.source).toBe('fallback');
  });

  it('falls back when the model returns an empty answer', async () => {
    create.mockResolvedValueOnce(ok('   '));

    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    expect(res.source).toBe('fallback');
  });
});

describe('reasoning kill-switch (chat_template_kwargs)', () => {
  /** Return the chat_template_kwargs sent to NVIDIA for a given model id. */
  async function kwargsFor(model?: string) {
    if (model) process.env.NVIDIA_MODEL = model;
    else delete process.env.NVIDIA_MODEL;
    create.mockResolvedValueOnce(ok('answer'));
    const { generateReply } = await loadReply();
    await generateReply({ messages: [{ role: 'user', content: 'hi' }] });
    return create.mock.calls[0][0].chat_template_kwargs;
  }

  // The param name that disables built-in reasoning differs by family, and the
  // wrong one is silent: Nemotron/Qwen default reasoning ON, so omitting
  // enable_thinking makes them spend the whole token budget thinking and return
  // empty content (→ fallback). These lock the mapping in reasoningKwargs().
  it('disables reasoning for the default (Nemotron) with enable_thinking', async () => {
    expect(await kwargsFor()).toEqual({ enable_thinking: false });
  });

  it('uses enable_thinking for Qwen too', async () => {
    expect(await kwargsFor('qwen/qwen3.5-122b-a10b')).toEqual({ enable_thinking: false });
  });

  it('uses the DeepSeek-specific thinking key for DeepSeek models', async () => {
    expect(await kwargsFor('deepseek-ai/deepseek-v4-flash')).toEqual({ thinking: false });
  });

  it('sends no chat_template_kwargs for families that reject it (Mistral)', async () => {
    // Mistral tokenizers 400 on any chat_template_kwargs; the SDK drops an
    // undefined value, so the param never reaches the wire.
    expect(await kwargsFor('mistralai/mistral-small-4-119b-2603')).toBeUndefined();
  });

  it('treats a 400 (e.g. unsupported chat_template) as non-transient and falls back at once', async () => {
    create.mockRejectedValue(apiError(400));

    process.env.NVIDIA_MODEL = 'mistralai/mistral-small-4-119b-2603';
    const { generateReply } = await loadReply();
    const res = await generateReply({ messages: [{ role: 'user', content: 'hi' }] });

    expect(create).toHaveBeenCalledTimes(1); // not retried — a 400 never self-heals
    expect(res.source).toBe('fallback');
    expect(res.answer.length).toBeGreaterThan(0);
  });
});
