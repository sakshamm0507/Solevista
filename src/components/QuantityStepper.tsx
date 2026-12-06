'use client';

import styles from './QuantityStepper.module.css';

/* Component 31 — minus / value / plus, 44px targets. */
export function QuantityStepper({
  value, onChange, label, min = 1, max = 9,
}: { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number }) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <button
        type="button"
        className={styles.btn}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
      >
        <span aria-hidden="true">−</span>
        <span className="visually-hidden">One fewer</span>
      </button>
      <output className={styles.value}>{value}</output>
      <button
        type="button"
        className={styles.btn}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        <span aria-hidden="true">+</span>
        <span className="visually-hidden">One more</span>
      </button>
    </div>
  );
}
