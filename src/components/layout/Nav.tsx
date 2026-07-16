import { NavLink } from 'react-router-dom';
import styles from './Nav.module.css';

const LINKS = [
  { to: '/', label: 'Agent', end: true },
  { to: '/experience', label: 'Experience', end: false },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/skills', label: 'Skills', end: false },
];

export function Nav() {
  return (
    <nav className={styles.nav}>
      <NavLink to="/" className={styles.brand}>
        <span className={styles.dot} />
        <span className={styles.brandText}>
          JB<span className={styles.brandSuffix}>.agent</span>
        </span>
      </NavLink>

      <div className={styles.links}>
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.linkActive : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
        <NavLink to="/contact" className={styles.hire}>
          Hire me
        </NavLink>
      </div>
    </nav>
  );
}
