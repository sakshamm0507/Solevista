import styles from './SpecTable.module.css';

/* Component 21 — 13px, hairline row rules, label left / value right. */
export function SpecTable({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className={styles.table}>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <dt className={styles.label}>{row.label}</dt>
          <dd className={styles.value}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
