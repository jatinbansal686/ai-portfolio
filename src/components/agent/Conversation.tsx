import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../../types/portfolio';
import type { UseSpeech } from '../../hooks/useSpeech';
import styles from './Conversation.module.css';

interface ConversationProps {
  messages: ChatMessage[];
  thinking: boolean;
  speech: UseSpeech;
  onSend: (text: string) => void;
}

/** Chat transcript + input bar — the core of the agent experience. */
export function Conversation({ messages, thinking, speech, onSend }: ConversationProps) {
  const [input, setInput] = useState('');
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the newest message.
  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  const submit = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    onSend(text);
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.headerLabel}>// CONVERSATION</span>
        <div className={styles.headerActions}>
          {speech.speaking && (
            <button type="button" className={styles.stopBtn} onClick={speech.stopSpeaking}>
              ◼ Stop
            </button>
          )}
          {speech.ttsSupported && (
            <button
              type="button"
              className={styles.voiceBtn}
              onClick={speech.toggleVoice}
              title="Toggle voice"
            >
              {speech.voiceOn ? '🔊 Voice on' : '🔇 Voice off'}
            </button>
          )}
        </div>
      </div>

      <div className={styles.transcript} ref={transcriptRef}>
        {messages.length === 0 && (
          <div className={styles.botRow}>
            <span className={styles.botAvatar} />
            <div className={styles.botBubble}>
              Hi — I'm Jatin's AI agent. Ask me anything about his experience, projects, or skills, by text or
              voice. I'll answer out loud. 🎙️
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className={styles.userBubble}>
              {m.content}
            </div>
          ) : (
            <div key={i} className={styles.botRow}>
              <span className={styles.botAvatar} />
              <div className={styles.botBubble}>{m.content}</div>
            </div>
          ),
        )}

        {thinking && (
          <div className={styles.botRow}>
            <span className={styles.botAvatar} />
            <div className={styles.typing}>
              <span className={styles.typingDot} />
              <span className={styles.typingDot} />
              <span className={styles.typingDot} />
            </div>
          </div>
        )}
      </div>

      <div className={styles.inputArea}>
        <div className={styles.inputRow}>
          <input
            className={styles.input}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Ask about my work…"
            aria-label="Ask the agent a question"
          />
          {speech.sttSupported && (
            <button
              type="button"
              className={speech.listening ? styles.micActive : styles.mic}
              onClick={speech.toggleMic}
              title={speech.listening ? 'Stop listening' : 'Speak your question'}
            >
              {speech.listening ? '●' : '🎤'}
            </button>
          )}
          <button type="button" className={styles.send} onClick={submit} title="Send">
            ↑
          </button>
        </div>
      </div>
    </div>
  );
}
