import Link from 'next/link';
import styles from './SectionHead.module.css';

export function SectionHead({
  label, title, link,
}: { label?: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className={styles.head}>
      <div>
        {label && <p className="t-label">{label}</p>}
        <h2 className={`t-display-2 ${styles.title}`}>{title}</h2>
      </div>
      {link && <Link href={link.href} className={styles.link}>{link.label}</Link>}
    </div>
  );
}
