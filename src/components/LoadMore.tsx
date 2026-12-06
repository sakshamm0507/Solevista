import Link from 'next/link';
import styles from './LoadMore.module.css';

/* Component 13. A button, not infinite scroll — infinite scroll breaks the
   footer and the back button. */
export function LoadMore({
  href, remaining,
}: { href: string; remaining: number }) {
  return (
    <div className={styles.wrap}>
      <Link href={href} scroll={false} className="btn btn-secondary" replace>
        Load more
      </Link>
      <p className="t-spec c-secondary">{remaining} more to see</p>
    </div>
  );
}
