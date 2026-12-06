import Link from 'next/link';
import styles from './Breadcrumb.module.css';

/* Component 05 — label token, --ink-secondary. */
export function Breadcrumb({ trail }: { trail: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.nav}>
      <ol className={styles.list}>
        {trail.map((crumb, i) => (
          <li key={`${crumb.label}-${i}`} className={styles.item}>
            {crumb.href ? (
              <Link href={crumb.href} className={styles.link}>{crumb.label}</Link>
            ) : (
              <span aria-current="page">{crumb.label}</span>
            )}
            {i < trail.length - 1 && <span aria-hidden="true" className={styles.sep}>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
