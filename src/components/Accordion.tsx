import styles from './Accordion.module.css';

/* Component 22. Native details/summary — keyboard and screen-reader behaviour
   for free, and zero JavaScript against the 120KB budget. */
export function Accordion({ children }: { children: React.ReactNode }) {
  return <div className={styles.group}>{children}</div>;
}

export function AccordionItem({
  title, children, open = false,
}: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className={styles.item} open={open}>
      <summary className={styles.summary}>
        <span className="t-spec">{title}</span>
        <span className={styles.marker} aria-hidden="true">
          <svg width="11" height="11" viewBox="0 0 11 11">
            <path d="M0 5.5h11" stroke="currentColor" strokeWidth="1" />
            <path d="M5.5 0v11" stroke="currentColor" strokeWidth="1" className={styles.bar} />
          </svg>
        </span>
      </summary>
      <div className={styles.panel}>{children}</div>
    </details>
  );
}
