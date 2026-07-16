import styles from './Chips.module.css';

/** Suggested starter questions shown before the first message. */
export function Chips({ chips, onPick }: { chips: string[]; onPick: (text: string) => void }) {
  return (
    <div className={styles.chips}>
      {chips.map((text) => (
        <button key={text} type="button" className={styles.chip} onClick={() => onPick(text)}>
          {text}
        </button>
      ))}
    </div>
  );
}
