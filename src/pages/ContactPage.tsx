import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { SubPage } from '../components/layout/SubPage';
import styles from './ContactPage.module.css';

export function ContactPage() {
  const { data } = usePortfolio();
  const profile = data?.profile;
  const name = profile?.name ?? 'Jatin Bansal';
  const contact = profile?.contact;

  // Build the four contact cards from the profile data.
  const cards = contact
    ? [
        {
          label: 'EMAIL',
          value: contact.email,
          href: `mailto:${contact.email}`,
          cta: 'Send a message →',
          external: false,
        },
        {
          label: 'PHONE',
          value: contact.phone,
          href: `tel:${contact.phone.replace(/\s+/g, '')}`,
          cta: 'Call or text →',
          external: false,
        },
        {
          label: 'LINKEDIN',
          value: shortUrl(contact.linkedin),
          href: contact.linkedin,
          cta: 'Connect →',
          external: true,
        },
        {
          label: 'GITHUB',
          value: `@${lastPath(contact.github)}`,
          href: contact.github,
          cta: 'See my code →',
          external: true,
        },
      ]
    : [];

  const location = profile?.location ?? 'India';

  return (
    <SubPage
      eyebrow="04 · CONTACT"
      title="Let's build something."
      lead={`Open to software engineer & full-stack roles. Based in ${location}${profile?.openToRemote ? ' — happy to work remote.' : '.'}`}
      name={name}
      showCTA={false}
    >
      <section className={styles.grid}>
        {cards.map((card) => (
          <a
            key={card.label}
            href={card.href}
            className={styles.card}
            {...(card.external ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            <span className={styles.label}>{card.label}</span>
            <span className={styles.value}>{card.value}</span>
            <span className={styles.cta}>{card.cta}</span>
          </a>
        ))}
      </section>

      <section className={styles.bannerWrap}>
        <div className={styles.banner}>
          <div className={styles.bannerGlow} />
          <div className={styles.bannerInner}>
            <span className={styles.bannerAvatar} />
            <h2 className={styles.bannerTitle}>Not sure what to ask?</h2>
            <p className={styles.bannerText}>
              Let my AI agent answer your questions first — by text or voice — then reach out.
            </p>
            <Link to="/" className={styles.bannerBtn}>
              Talk to the agent →
            </Link>
          </div>
        </div>
      </section>
    </SubPage>
  );
}

/** linkedin.com/in/jatinbansal686 -> in/jatinbansal686 */
function shortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?linkedin\.com\//, '').replace(/\/$/, '');
}

/** https://github.com/jatinbansal686 -> jatinbansal686 */
function lastPath(url: string): string {
  return url.replace(/\/$/, '').split('/').pop() ?? url;
}
