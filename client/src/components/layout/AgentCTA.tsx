import { Link } from 'react-router-dom';
import styles from './AgentCTA.module.css';

/** The "talk to my agent" banner reused at the bottom of every sub-page. */
export function AgentCTA({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <Link to="/" className={styles.cta}>
      <div className={styles.left}>
        <span className={styles.avatar} />
        <div>
          <div className={styles.title}>{title}</div>
          <div className={styles.subtitle}>{subtitle}</div>
        </div>
      </div>
      <span className={styles.button}>Open the agent →</span>
    </Link>
  );
}
