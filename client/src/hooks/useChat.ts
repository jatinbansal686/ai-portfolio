import { useCallback, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useSpeech } from './useSpeech';
import type { ChatMessage } from '../types/portfolio';

/**
 * Owns the whole conversation: message list, thinking state, sending to the
 * backend, and speaking replies aloud. Voice input feeds straight into send().
 */
export function useChat(fallbackEmail: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [thinking, setThinking] = useState(false);

  // Refs mirror state so the (stable) send callback always sees fresh values.
  const messagesRef = useRef<ChatMessage[]>([]);
  const thinkingRef = useRef(false);
  const sendRef = useRef<(text: string) => void>(() => {});

  // Voice input routes through sendRef, which breaks the send<->speech cycle.
  const speech = useSpeech((text) => sendRef.current(text));

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || thinkingRef.current) return;

      speech.stopSpeaking();
      const userMsg: ChatMessage = { role: 'user', content: text };
      messagesRef.current = [...messagesRef.current, userMsg];
      setMessages(messagesRef.current);
      thinkingRef.current = true;
      setThinking(true);

      let answer: string;
      try {
        const res = await api.chat(messagesRef.current.slice(-12));
        answer =
          res.answer?.trim() ||
          `Good question — ask me about my internship, projects, or stack, or reach me at ${fallbackEmail}.`;
      } catch {
        answer = `I'm having trouble reaching my brain right now — but you can always reach me directly at ${fallbackEmail}.`;
      }

      const botMsg: ChatMessage = { role: 'assistant', content: answer };
      messagesRef.current = [...messagesRef.current, botMsg];
      setMessages(messagesRef.current);
      thinkingRef.current = false;
      setThinking(false);
      speech.speak(answer);
    },
    [fallbackEmail, speech],
  );

  sendRef.current = send;

  return { messages, thinking, send, speech };
}
