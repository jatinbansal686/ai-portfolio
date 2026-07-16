import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../config/env.js';

/**
 * Thin wrapper around the Anthropic Messages API. The client is created lazily
 * so the server boots fine without a key (the chat route uses the fallback).
 */
let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: env.anthropic.apiKey });
  }
  return client;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function completeChat(params: {
  system: string;
  messages: ChatTurn[];
  maxTokens: number;
}): Promise<string> {
  const response = await getClient().messages.create({
    model: env.anthropic.model,
    max_tokens: params.maxTokens,
    system: params.system,
    messages: params.messages,
  });

  return response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
}
