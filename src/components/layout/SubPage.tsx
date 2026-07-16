import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Background } from './Background';
import { Nav } from './Nav';
import { Footer } from './Footer';
import { AgentCTA } from './AgentCTA';
import styles from './SubPage.module.css';

interface SubPageProps {
  eyebrow: string; // e.g. "01 · EXPERIENCE"
  title: string;
  lead: string;
  name: string; // for the footer
  /** Standard "open the agent" banner. Hidden when a page supplies its own CTA. */
  ctaTitle?: string;
  ctaSubtitle?: string;
  showCTA?: boolean;
  children: ReactNode;
}

/** Shared scaffold for the Experience / Projects / Skills / Contact pages. */
export function SubPage({
  eyebrow,
  title,
  lead,
  name,
  ctaTitle,
  ctaSubtitle,
  showCTA = true,
  children,
}: SubPageProps) {
  return (
    <div className="page">
      <Background topAligned />
      <div className="page__inner">
        <Nav />

        <header className={styles.header}>
          <Link to="/" className={styles.back}>
            ← Back to agent
          </Link>
          <div className="section-eyebrow">{eyebrow}</div>
          <h1 className="page-title">{title}</h1>
          <p className="page-lead">{lead}</p>
        </header>

        {children}

        {showCTA && ctaTitle && ctaSubtitle && <AgentCTA title={ctaTitle} subtitle={ctaSubtitle} />}
        <Footer name={name} />
      </div>
    </div>
  );
}
