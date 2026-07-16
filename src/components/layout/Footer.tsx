import styles from './Footer.module.css';

export function Footer({ name }: { name: string }) {
  return (
    <div className={styles.footer}>
      {name} · AI Portfolio Agent · {new Date().getFullYear()}
    </div>
  );
}
