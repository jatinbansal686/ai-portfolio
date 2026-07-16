import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Wraps the browser Web Speech APIs:
 *   - Text-to-speech (SpeechSynthesis) so the agent answers out loud.
 *   - Speech-to-text (SpeechRecognition) so visitors can ask by voice.
 * Both are optional — the hook reports support flags and degrades gracefully.
 */

// Minimal typings for the vendor-prefixed SpeechRecognition API.
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: Array<Array<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface UseSpeech {
  // Text-to-speech
  speak: (text: string) => void;
  stopSpeaking: () => void;
  speaking: boolean;
  voiceOn: boolean;
  toggleVoice: () => void;
  ttsSupported: boolean;
  // Speech-to-text
  listening: boolean;
  toggleMic: () => void;
  sttSupported: boolean;
}

export function useSpeech(onTranscript: (text: string) => void): UseSpeech {
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [ttsSupported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window);

  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  // Pick a natural-sounding English voice once voices load.
  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      voiceRef.current =
        voices.find(
          (v) => /en(-|_)?(US|GB)/i.test(v.lang) && /natural|google|samantha|daniel|zira/i.test(v.name),
        ) ??
        voices.find((v) => /^en/i.test(v.lang)) ??
        voices[0];
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  // Set up speech recognition once.
  useEffect(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setListening(false);
      onTranscriptRef.current(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
  }, []);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [ttsSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceOn || !ttsSupported) return;
      const clean = text
        .replace(/[*_`#>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!clean) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      if (voiceRef.current) utterance.voice = voiceRef.current;
      utterance.rate = 1.02;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [voiceOn, ttsSupported],
  );

  const toggleVoice = useCallback(() => {
    setVoiceOn((prev) => {
      const next = !prev;
      if (!next) stopSpeaking();
      return next;
    });
  }, [stopSpeaking]);

  const toggleMic = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    if (listening) {
      recognition.stop();
      setListening(false);
    } else {
      stopSpeaking();
      try {
        recognition.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  }, [listening, stopSpeaking]);

  return {
    speak,
    stopSpeaking,
    speaking,
    voiceOn,
    toggleVoice,
    ttsSupported,
    listening,
    toggleMic,
    sttSupported: getRecognitionCtor() !== null,
  };
}
