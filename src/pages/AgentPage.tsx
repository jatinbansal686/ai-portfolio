import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { useChat } from '../hooks/useChat';
import { Background } from '../components/layout/Background';
import { Nav } from '../components/layout/Nav';
import { Footer } from '../components/layout/Footer';
import { Orb } from '../components/agent/Orb';
import { Conversation } from '../components/agent/Conversation';
import { Chips } from '../components/agent/Chips';
import styles from './AgentPage.module.css';

const STARTER_CHIPS = [
  'What did you build at omniPractise?',
  'Tell me about your best project',
  "What's your tech stack?",
  'Why should we hire you?',
  'What are you like to work with?',
];

const EXPLORE = [
  { to: '/experience', n: '01', title: 'Experience', desc: 'Internship at omniPractise & education' },
  { to: '/projects', n: '02', title: 'Projects', desc: 'AI Finance Manager, Flex It Out, ChattiFy' },
  { to: '/skills', n: '03', title: 'Skills', desc: 'Languages, frameworks, real-time & AI' },
  { to: '/contact', n: '04', title: 'Contact', desc: 'Email, phone, LinkedIn & GitHub' },
];

export function AgentPage() {
  const { data } = usePortfolio();
  const profile = data?.profile;
  const { messages, thinking, send, speech } = useChat(profile?.contact.email ?? 'jatinbansal686@gmail.com');

  const statusLabel = speech.speaking
    ? 'Speaking…'
    : thinking
      ? 'Thinking…'
      : speech.listening
        ? 'Listening…'
        : 'Ready — ask me anything';

  return (
    <div className="page">
      <Background />
      <div className="page__inner">
        <Nav />

        <section id="ask" className={styles.hero}>
          <div className={styles.statusPill}>
            <span className={styles.blinkDot} />
            AI PORTFOLIO AGENT · ONLINE
          </div>

          <Orb
            headshotUrl={profile?.headshotUrl ?? ''}
            name={profile?.name ?? 'Jatin Bansal'}
            listening={speech.listening}
            thinking={thinking}
            speaking={speech.speaking}
          />

          <h1 className={styles.name}>{profile?.name ?? 'Jatin Bansal'}</h1>
          <p className={styles.role}>
            {profile?.role ?? 'Software Engineer'}.{' '}
            {profile?.tagline ?? 'Ask my agent anything — it speaks for me.'}
          </p>

          <div className={styles.statusLine}>
            <span className={styles.blinkDot} />
            <span>{statusLabel}</span>
          </div>

          <Conversation messages={messages} thinking={thinking} speech={speech} onSend={send} />

          {messages.length === 0 && <Chips chips={STARTER_CHIPS} onPick={send} />}
        </section>

        <section className={styles.explore}>
          <div className={styles.exploreEyebrow}>// OR BROWSE THE PAGES</div>
          <div className={styles.exploreGrid}>
            {EXPLORE.map((card) => (
              <Link key={card.to} to={card.to} className={styles.card}>
                <span className={styles.cardNum}>{card.n}</span>
                <span className={styles.cardTitle}>{card.title}</span>
                <span className={styles.cardDesc}>{card.desc}</span>
                <span className={styles.cardLink}>View →</span>
              </Link>
            ))}
          </div>
          <Footer name={profile?.name ?? 'Jatin Bansal'} />
        </section>
      </div>
    </div>
  );
}
