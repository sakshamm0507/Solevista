'use client';

import { useEffect, useRef } from 'react';
import styles from './SizeGuideModal.module.css';

export interface SizeGuideRow { uk: string; us: string; eu: string }

/* Component 20 — modal with the UK/US/EU table and a fit note. */
export function SizeGuideModal({
  rows, lastName, fitNote,
}: { rows: SizeGuideRow[]; lastName: string | null; fitNote: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onCancel = (e: Event) => { e.preventDefault(); el.close(); };
    el.addEventListener('cancel', onCancel);
    return () => el.removeEventListener('cancel', onCancel);
  }, []);

  return (
    <>
      <button type="button" className={styles.trigger} onClick={() => dialog.current?.showModal()}>
        Size guide
      </button>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="size-guide-title">
        <div className={styles.head}>
          <h2 id="size-guide-title" className="t-heading">
            {lastName ? `Size and fit — the ${lastName} last` : 'Size and fit'}
          </h2>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
            <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
              <path d="M1 1 L12 12 M12 1 L1 12" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
            <span className="visually-hidden">Close size guide</span>
          </button>
        </div>

        <div className={styles.body}>
          {fitNote && <p className={`t-spec ${styles.note}`}>{fitNote}</p>}

          <table className={styles.table}>
            <caption className="visually-hidden">UK, US and EU size conversions</caption>
            <thead>
              <tr><th scope="col">UK</th><th scope="col">US</th><th scope="col">EU</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uk}>
                  <td>{r.uk}</td>
                  <td>{r.us}</td>
                  <td>{r.eu}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className={`t-spec ${styles.note}`}>
            Measure at the end of the day with the sock you intend to wear. Leather gives across
            the joint, never in length — so buy for length and choose the width that is snug on
            the first wear.
          </p>
        </div>
      </dialog>
    </>
  );
}
