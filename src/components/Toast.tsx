'use client';

import Link from 'next/link';
import { useEnquiry } from './EnquiryProvider.tsx';
import styles from './Toast.module.css';

/* Bottom-left on desktop, above the sticky bar on mobile — component 28. */
export function Toast() {
  const { toast, dismissToast } = useEnquiry();
  return (
    <div className={styles.region} role="status" aria-live="polite">
      {toast && (
        <div className={styles.toast} key={toast.id}>
          <p className={styles.message}>{toast.message}</p>
          {toast.action && (
            <Link href={toast.action.href} className={styles.action} onClick={dismissToast}>
              {toast.action.label}
            </Link>
          )}
          <button type="button" className={styles.close} onClick={dismissToast} aria-label="Dismiss">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
