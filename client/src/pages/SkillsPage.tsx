import { usePortfolio } from '../context/PortfolioContext';
import { SubPage } from '../components/layout/SubPage';
import styles from './SkillsPage.module.css';

export function SkillsPage() {
  const { data } = usePortfolio();
  const name = data?.profile.name ?? 'Jatin Bansal';
  const skills = data?.skills ?? [];
  const stats = data?.stats ?? [];

  return (
    <SubPage
      eyebrow="03 · SKILLS"
      title="Skills"
      lead="The languages, frameworks and tools I work with day to day."
      name={name}
      ctaTitle="Want the deeper story?"
      ctaSubtitle="Ask my AI agent how I've used any of these — by text or voice."
    >
      <section className={styles.grid}>
        {skills.map((group) => (
          <div key={group.slug} className={styles.card}>
            <div className={styles.groupLabel}>{group.group}</div>
            <div className={styles.items}>
              {group.items.map((item) => (
                <span key={item} className={styles.item}>
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      {stats.length > 0 && (
        <section className={styles.stats}>
          {stats.map((stat, i) => (
            <div key={i} className={`${styles.stat} ${i % 2 === 1 ? styles.statAlt : ''}`}>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>{stat.label}</div>
            </div>
          ))}
        </section>
      )}
    </SubPage>
  );
}
