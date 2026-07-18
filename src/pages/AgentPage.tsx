import { lazy, Suspense } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { Nav } from '../components/layout/Nav';
import { useOreoVoice, type OreoPhase } from '../hooks/useOreoVoice';
import styles from './AgentPage.module.css';

// Lazy so three.js is code-split into its own chunk — visitors who deep-link to
// /experience, /projects, etc. don't download the orb bundle they never render.
const OreoOrb = lazy(() => import('../components/agent/OreoOrb').then((m) => ({ default: m.OreoOrb })));

// How "alive" the orb looks in each phase (0 = calm, 1 = fully energised).
const ENERGY: Record<OreoPhase, number> = {
  idle: 0.12,
  requesting: 0.22,
  listening: 0.42,
  thinking: 0.7,
  speaking: 1,
  denied: 0.12,
  unsupported: 0.1,
  error: 0.12,
};

// The phases that show the live conversation card — the single source of truth
// for "is a conversation active" (isActive is derived from these keys).
const STATUS_LABEL: Partial<Record<OreoPhase, string>> = {
  requesting: 'Waiting for microphone…',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Oreo is speaking…',
};

export function AgentPage() {
  const { data } = usePortfolio();
  const profile = data.profile;
  const name = profile?.name ?? 'Jatin Bansal';
  const firstName = name.split(' ')[0];
  const email = profile?.contact.email ?? 'jatinbansal686@gmail.com';

  const voice = useOreoVoice({
    fallbackEmail: email,
    greeting: `Hi, I'm Oreo — ${firstName}'s personal assistant. Ask me anything about ${firstName}: his experience, his projects, his skills, whatever you're curious about.`,
  });

  const { phase } = voice;
  const isActive = STATUS_LABEL[phase] !== undefined;

  return (
    <div className={styles.home}>
      <Suspense fallback={null}>
        <OreoOrb energy={ENERGY[phase]} />
      </Suspense>

      <div className="page__inner">
        <Nav />
      </div>

      <div className={styles.hud}>
        {phase === 'idle' && (
          <div className={styles.card}>
            <div className={styles.eyebrow}>PERSONAL AI ASSISTANT</div>
            <h1 className={styles.title}>Meet Oreo</h1>
            <p className={styles.lead}>
              I'm Oreo — {firstName}'s personal assistant. I can tell you everything about {firstName}: his
              experience, projects, skills and more. No typing — we just talk.
            </p>
            <button type="button" className={styles.cta} onClick={voice.start}>
              Start conversation
            </button>
            <p className={styles.note}>I'll ask your browser for microphone access — then just speak.</p>
          </div>
        )}

        {isActive && (
          <div className={styles.card}>
            <div className={styles.status} data-phase={phase}>
              <span className={styles.dot} />
              {STATUS_LABEL[phase]}
            </div>

            {voice.userText && <p className={styles.you}>&ldquo;{voice.userText}&rdquo;</p>}
            {voice.oreoText && <p className={styles.reply}>{voice.oreoText}</p>}
            {!voice.userText && !voice.oreoText && (
              <p className={styles.note}>
                {phase === 'requesting'
                  ? 'Allow microphone access in the browser prompt to begin.'
                  : `Say hello, or ask me anything about ${firstName}.`}
              </p>
            )}

            <div className={styles.actions}>
              {phase === 'speaking' && (
                <button type="button" className={styles.ghost} onClick={voice.skip}>
                  Skip &amp; talk
                </button>
              )}
              <button type="button" className={styles.ghost} onClick={voice.stop}>
                End conversation
              </button>
            </div>
          </div>
        )}

        {(phase === 'denied' || phase === 'error') && (
          <div className={styles.card}>
            <div className={styles.status} data-phase="denied">
              <span className={styles.dot} />
              {phase === 'denied' ? 'Microphone blocked' : 'Something went wrong'}
            </div>
            <p className={styles.lead}>{voice.error}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.cta} onClick={voice.start}>
                Try again
              </button>
              <button type="button" className={styles.ghost} onClick={voice.stop}>
                Maybe later
              </button>
            </div>
          </div>
        )}

        {phase === 'unsupported' && (
          <div className={styles.card}>
            <div className={styles.eyebrow}>PERSONAL AI ASSISTANT</div>
            <h1 className={styles.title}>Meet Oreo</h1>
            <p className={styles.lead}>
              Oreo talks out loud and listens through your mic — that needs the Web Speech API. Please open
              this page in Chrome or Edge on desktop to have a chat.
            </p>
            <p className={styles.note}>
              Meanwhile, use the nav above to explore {firstName}'s experience, projects and skills.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
