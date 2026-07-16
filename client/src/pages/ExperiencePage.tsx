import { usePortfolio } from '../context/PortfolioContext';
import { SubPage } from '../components/layout/SubPage';
import styles from './ExperiencePage.module.css';

export function ExperiencePage() {
  const { data } = usePortfolio();
  const name = data?.profile.name ?? 'Jatin Bansal';
  const items = data?.experience ?? [];

  return (
    <SubPage
      eyebrow="01 · EXPERIENCE"
      title="Experience & Education"
      lead="Where I've worked, what I shipped, and where I studied."
      name={name}
      ctaTitle="Prefer to just ask?"
      ctaSubtitle="Talk to my AI agent — by text or voice."
    >
      <section className={styles.list}>
        {items.map((item, i) => (
          <article key={item.slug} className={styles.card}>
            <div className={i % 2 === 0 ? styles.barA : styles.barB} />
            <div className={styles.head}>
              <h3 className={styles.role}>{item.role}</h3>
              <span className={styles.period}>{item.period}</span>
            </div>
            <div className={styles.org}>
              {item.org} {item.meta && <span className={styles.meta}>· {item.meta}</span>}
            </div>
            <ul className={styles.points}>
              {item.points.map((point, j) => (
                <li key={j} className={styles.point}>
                  <span className={styles.bullet}>▸</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </SubPage>
  );
}
