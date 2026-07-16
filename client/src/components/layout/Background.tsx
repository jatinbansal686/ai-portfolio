import styles from './Background.module.css';

/**
 * The fixed radial-gradient glow + faded grid that sits behind every page.
 * `topAligned` moves the grid mask to the very top (used on sub-pages).
 */
export function Background({ topAligned = false }: { topAligned?: boolean }) {
  return (
    <>
      <div className={styles.glow} aria-hidden="true" />
      <div className={`${styles.grid} ${topAligned ? styles.gridTop : ''}`} aria-hidden="true" />
    </>
  );
}
