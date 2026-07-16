import { usePortfolio } from '../context/PortfolioContext';
import { SubPage } from '../components/layout/SubPage';
import styles from './ProjectsPage.module.css';

export function ProjectsPage() {
  const { data } = usePortfolio();
  const name = data?.profile.name ?? 'Jatin Bansal';
  const projects = data?.projects ?? [];

  return (
    <SubPage
      eyebrow="02 · PROJECTS"
      title="Projects"
      lead="Things I've built end-to-end — from AI agents to real-time systems."
      name={name}
      ctaTitle="Curious about a project?"
      ctaSubtitle="Ask my AI agent for the details — by text or voice."
    >
      <section className={styles.grid}>
        {projects.map((project) => (
          <article key={project.slug} className={styles.card}>
            <div className={styles.head}>
              <h3 className={styles.title}>{project.name}</h3>
              <span className={styles.period}>{project.period}</span>
            </div>
            <p className={styles.desc}>{project.description}</p>
            <div className={styles.stack}>
              {project.stack.map((tech) => (
                <span key={tech} className={styles.tag}>
                  {tech}
                </span>
              ))}
            </div>
            {(project.liveUrl || project.repoUrl) && (
              <div className={styles.links}>
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noreferrer">
                    Live →
                  </a>
                )}
                {project.repoUrl && (
                  <a href={project.repoUrl} target="_blank" rel="noreferrer">
                    Code →
                  </a>
                )}
              </div>
            )}
          </article>
        ))}
      </section>
    </SubPage>
  );
}
