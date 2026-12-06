import Link from 'next/link';
import styles from './EmptyState.module.css';

/* Component 14 */
export function EmptyState({
  title, body, action,
}: { title: string; body?: string; action?: { href: string; label: string } }) {
  return (
    <div className={styles.empty}>
      <p className="t-heading">{title}</p>
      {body && <p className="t-body c-secondary">{body}</p>}
      {action && <Link href={action.href} className="btn btn-secondary">{action.label}</Link>}
    </div>
  );
}
