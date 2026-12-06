import { stockLabel } from '@/lib/format.ts';
import styles from './StockIndicator.module.css';

/* Component 24 — text plus semantic colour, never colour alone. */
export function StockIndicator({ stock }: { stock: number }) {
  const { text, tone } = stockLabel(stock);
  return (
    <p className={`${styles.indicator} ${styles[tone]}`}>
      <span className={styles.dot} aria-hidden="true" />
      {text}
    </p>
  );
}
