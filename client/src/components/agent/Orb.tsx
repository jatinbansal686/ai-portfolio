import styles from './Orb.module.css';

interface OrbProps {
  headshotUrl: string;
  name: string;
  listening: boolean;
  thinking: boolean;
  speaking: boolean;
}

/** Animated agent avatar: rotating rings + headshot, reacting to agent state. */
export function Orb({ headshotUrl, name, listening, thinking, speaking }: OrbProps) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={styles.orb}>
      <div className={styles.ringOuter} />
      <div className={styles.ringDashed} />
      <div className={styles.ringConic} />

      {listening && (
        <>
          <div className={`${styles.ripple} ${styles.ripple1}`} />
          <div className={`${styles.ripple} ${styles.ripple2}`} />
        </>
      )}
      {thinking && <div className={styles.thinkingArc} />}

      <div className={styles.headshot}>
        {headshotUrl ? (
          <img src={headshotUrl} alt={name} className={styles.headshotImg} />
        ) : (
          <span className={styles.initials}>{initials}</span>
        )}
      </div>

      {speaking && (
        <div className={styles.waveform} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={styles.bar} style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}
