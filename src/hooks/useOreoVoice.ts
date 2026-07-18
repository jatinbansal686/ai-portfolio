import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { ChatMessage } from '../types/portfolio';

/**
 * Drives Oreo's hands-free voice conversation.
 *
 * Flow: the visitor taps "start" (a user gesture) → we request mic permission →
 * Oreo greets them out loud → then loops: listen → send to /api/chat → speak the
 * reply → listen again. No text chat, no buttons per turn. `stop()` ends it;
 * `skip()` cuts a spoken answer short and listens immediately (barge-in).
 *
 * The loop is self-referential (speaking's end triggers listening, a transcript
 * triggers thinking, …) so all of it lives inside one mount effect and the
 * cross-call checks use refs (`activeRef`, `phaseRef`, `runIdRef`) that are
 * always current — React state alone would be stale inside these long-lived
 * callbacks. `runIdRef` is a session epoch: it lets an async reply that resolves
 * late tell whether it still belongs to the conversation that's running now.
 */

export type OreoPhase =
  | 'idle' // not in a conversation
  | 'requesting' // asking the browser for mic permission
  | 'listening' // mic open, waiting for the visitor to speak
  | 'thinking' // waiting on /api/chat
  | 'speaking' // Oreo is talking (includes the opening greeting)
  | 'denied' // mic permission blocked
  | 'unsupported' // browser lacks the Web Speech APIs
  | 'error'; // recoverable failure (no mic device, speech service unreachable, …)

export interface UseOreoVoice {
  phase: OreoPhase;
  supported: boolean;
  /** Last thing the visitor said (for on-screen captions). */
  userText: string;
  /** Last thing Oreo replied (for on-screen captions). */
  oreoText: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  /** Interrupt a spoken answer and start listening immediately (barge-in). */
  skip: () => void;
}

// ——— Minimal typings for the vendor-prefixed SpeechRecognition API ———
interface SpeechRecognitionResultLike {
  transcript: string;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function detectSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    getRecognitionCtor() !== null &&
    'speechSynthesis' in window &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

const MIC_BLOCKED = 'Microphone access is blocked. Enable it for this site in your browser, then try again.';
const NO_MIC = 'No microphone was detected. Plug one in and try again.';
const MIC_IN_USE = 'Your microphone seems to be in use by another app. Close it and try again.';
const SERVICE_DOWN = 'Lost the connection to the speech service. Please try again.';
const NO_SPEECH_LANG = "Speech recognition isn't available in this browser. Try Chrome or Edge on desktop.";

// After this many consecutive recognizer failures we give up rather than spin.
const MAX_ERROR_STREAK = 5;
// A listening session that ends faster than this (ms) without a result is treated
// as a failure — a healthy recognizer waits seconds for the visitor to speak.
const MIN_HEALTHY_LISTEN_MS = 600;
// Chrome silently pauses long utterances after ~15s; resume() on a timer keeps
// them going so onend fires at the real end instead of stranding us in 'speaking'.
const KEEPALIVE_MS = 10000;

export interface OreoVoiceOptions {
  /** What Oreo says first, before it starts listening. */
  greeting: string;
  /** Contact address woven into fallback replies when the brain is unreachable. */
  fallbackEmail: string;
}

export function useOreoVoice({ greeting, fallbackEmail }: OreoVoiceOptions): UseOreoVoice {
  const [supported] = useState(detectSupport);
  const [phase, setPhaseState] = useState<OreoPhase>(supported ? 'idle' : 'unsupported');
  const [userText, setUserText] = useState('');
  const [oreoText, setOreoText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const phaseRef = useRef<OreoPhase>(phase);
  const activeRef = useRef(false);
  const runIdRef = useRef(0); // session epoch — bumped on every start() and stop()
  const historyRef = useRef<ChatMessage[]>([]);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  // Latest props, so the (mount-scoped) loop never captures stale values.
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  const fallbackRef = useRef(fallbackEmail);
  fallbackRef.current = fallbackEmail;

  // Public controls delegate to implementations installed by the mount effect.
  const startRef = useRef<() => void>(() => {});
  const stopRef = useRef<() => void>(() => {});
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!supported) return;

    const setPhase = (p: OreoPhase) => {
      phaseRef.current = p;
      setPhaseState(p);
    };

    // Pick a natural-sounding English voice once the list is available.
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      voiceRef.current =
        voices.find(
          (v) => /en(-|_)?(US|GB)/i.test(v.lang) && /natural|google|samantha|daniel|zira/i.test(v.name),
        ) ??
        voices.find((v) => /^en/i.test(v.lang)) ??
        voices[0];
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;

    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    // All scoped to this recognizer's life (the effect runs once — `supported`
    // never changes). `no-speech` (the visitor is simply quiet) is NOT a failure
    // and never counts — only genuine errors and pathologically fast ends do.
    let errorStreak = 0;
    let relistenTimer: ReturnType<typeof setTimeout> | undefined;
    let keepAlive: ReturnType<typeof setInterval> | undefined;
    let currentUtterance: SpeechSynthesisUtterance | null = null;
    let listenStartedAt = 0;

    const clearRelisten = () => {
      if (relistenTimer !== undefined) {
        clearTimeout(relistenTimer);
        relistenTimer = undefined;
      }
    };
    const clearKeepAlive = () => {
      if (keepAlive !== undefined) {
        clearInterval(keepAlive);
        keepAlive = undefined;
      }
    };
    // Drop the current utterance's callbacks so a cancel() we trigger ourselves
    // doesn't fire onend/onerror and double-drive the loop.
    const detachUtterance = () => {
      if (currentUtterance) {
        currentUtterance.onend = null;
        currentUtterance.onerror = null;
        currentUtterance = null;
      }
      clearKeepAlive();
    };

    const beginListen = () => {
      if (!activeRef.current) return;
      clearRelisten();
      setPhase('listening');
      listenStartedAt = performance.now();
      try {
        recognition.start();
      } catch (err) {
        // InvalidStateError ("already started") is benign — the recognizer is
        // still open and its onend re-drives the loop. Anything else means no
        // session started, so route it through the backoff so we don't stall.
        if ((err as DOMException)?.name !== 'InvalidStateError') {
          errorStreak += 1;
          relisten();
        }
      }
    };

    // Re-open the mic, backing off after failures so a broken speech service
    // (or a recognizer that ends instantly) can't spin us in a tight loop.
    const relisten = () => {
      if (!activeRef.current || phaseRef.current !== 'listening') return;
      clearRelisten();
      if (errorStreak >= MAX_ERROR_STREAK) {
        activeRef.current = false;
        setError(SERVICE_DOWN);
        setPhase('error');
        return;
      }
      if (errorStreak === 0) {
        beginListen();
        return;
      }
      const delay = Math.min(2000, 300 * errorStreak);
      relistenTimer = setTimeout(() => {
        relistenTimer = undefined;
        beginListen();
      }, delay);
    };

    const speakThenListen = (text: string) => {
      if (!activeRef.current) return;
      const clean = text
        .replace(/[*_`#>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!clean) {
        beginListen();
        return;
      }
      setPhase('speaking');
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.rate = 1.02;
      utterance.pitch = 1;
      utterance.volume = 1;
      currentUtterance = utterance;
      clearKeepAlive();
      keepAlive = setInterval(() => window.speechSynthesis.resume(), KEEPALIVE_MS);
      const done = () => {
        if (currentUtterance !== utterance) return; // superseded (skip/stop/newer)
        detachUtterance();
        if (activeRef.current) beginListen();
      };
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    };

    const handleTranscript = async (raw: string) => {
      if (!activeRef.current) return;
      const myRun = runIdRef.current;
      const text = raw.trim();
      if (!text) {
        beginListen();
        return;
      }
      errorStreak = 0; // a real transcript means the recognizer is healthy
      setUserText(text);
      setOreoText('');
      setPhase('thinking');
      historyRef.current = [...historyRef.current, { role: 'user', content: text }];

      let answer: string;
      try {
        const res = await api.chat(historyRef.current.slice(-12));
        answer =
          res.answer?.trim() ||
          `Good question — ask me about Jatin's experience, projects, or stack, or reach him at ${fallbackRef.current}.`;
      } catch {
        answer = `I'm having trouble reaching my brain right now — but you can always reach Jatin directly at ${fallbackRef.current}.`;
      }

      // Bail if the conversation was stopped (or stopped-and-restarted) while we
      // waited — otherwise a late reply would speak into a different session.
      if (!activeRef.current || runIdRef.current !== myRun) return;
      historyRef.current = [...historyRef.current, { role: 'assistant', content: answer }];
      setOreoText(answer);
      speakThenListen(answer);
    };

    recognition.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? '';
      void handleTranscript(transcript);
    };

    recognition.onerror = (e) => {
      switch (e.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          activeRef.current = false;
          setError(MIC_BLOCKED);
          setPhase('denied');
          break;
        case 'audio-capture':
          activeRef.current = false;
          setError(NO_MIC);
          setPhase('error');
          break;
        case 'language-not-supported':
          activeRef.current = false;
          setError(NO_SPEECH_LANG);
          setPhase('error');
          break;
        case 'no-speech':
        case 'aborted':
          // Expected: the visitor was silent, or we stopped/aborted on purpose.
          // Not a failure — let onend decide whether to keep listening.
          break;
        default:
          // network and friends: count toward the backoff / give-up budget.
          errorStreak += 1;
      }
    };

    recognition.onend = () => {
      // Only fires as "ended without a result" while we're still listening —
      // after a real result we've already moved on to thinking/speaking.
      if (!activeRef.current || phaseRef.current !== 'listening') return;
      // A session that ends almost instantly without a transcript is a failing
      // recognizer (some webviews), not genuine silence — count it so the backoff
      // and give-up guard engage instead of spinning at full speed.
      if (performance.now() - listenStartedAt < MIN_HEALTHY_LISTEN_MS) errorStreak += 1;
      relisten();
    };

    startRef.current = () => {
      // Block re-entry both while a session runs and while a permission prompt is
      // still pending (activeRef isn't true yet, but phase is 'requesting').
      if (activeRef.current || phaseRef.current === 'requesting') return;
      runIdRef.current += 1;
      const myRun = runIdRef.current;
      errorStreak = 0;
      clearRelisten();
      setError(null);
      setUserText('');
      setOreoText('');
      historyRef.current = [];
      setPhase('requesting');
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          // We only needed the permission grant; the recognizer opens its own mic.
          stream.getTracks().forEach((track) => track.stop());
          if (runIdRef.current !== myRun) return; // stopped/restarted mid-prompt
          activeRef.current = true;
          speakThenListen(greetingRef.current);
        })
        .catch((err: unknown) => {
          if (runIdRef.current !== myRun) return;
          activeRef.current = false;
          const name = (err as DOMException | undefined)?.name;
          if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            setError(NO_MIC);
            setPhase('error');
          } else if (name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError') {
            setError(MIC_IN_USE);
            setPhase('error');
          } else {
            // NotAllowedError / SecurityError / anything else → treat as blocked.
            setError(MIC_BLOCKED);
            setPhase('denied');
          }
        });
    };

    skipRef.current = () => {
      if (!activeRef.current) return;
      detachUtterance();
      window.speechSynthesis.cancel();
      beginListen();
    };

    stopRef.current = () => {
      activeRef.current = false;
      runIdRef.current += 1; // invalidate any in-flight reply from this session
      errorStreak = 0;
      clearRelisten();
      detachUtterance();
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      window.speechSynthesis.cancel();
      historyRef.current = [];
      setUserText('');
      setOreoText('');
      setPhase('idle');
    };

    return () => {
      activeRef.current = false;
      runIdRef.current += 1;
      clearRelisten();
      detachUtterance();
      window.speechSynthesis.onvoiceschanged = null;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      window.speechSynthesis.cancel();
      startRef.current = () => {};
      stopRef.current = () => {};
      skipRef.current = () => {};
    };
  }, [supported]);

  const start = useCallback(() => startRef.current(), []);
  const stop = useCallback(() => stopRef.current(), []);
  const skip = useCallback(() => skipRef.current(), []);

  return { phase, supported, userText, oreoText, error, start, stop, skip };
}
