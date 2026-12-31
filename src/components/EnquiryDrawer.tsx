'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CartComposer } from './CartComposer.tsx';
import { useEnquiry } from './EnquiryProvider.tsx';
import styles from './EnquiryDrawer.module.css';

/* Component 04. Right-side, 400px desktop / full-width mobile.
   There is no checkout — the drawer sends the cart to the shop and the reply
   arrives in the customer's messages. /cart is the same thing, full width. */

export function EnquiryDrawer({ brand, salesEmail }: { brand: string; salesEmail: string }) {
  const { count, open, setOpen } = useEnquiry();
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<Element | null>(null);

  /* Mounted only while open (plus the close transition). A permanently-present
     dialog sits outside every landmark and clutters the accessibility tree. */
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    setShown(false);
    const timer = setTimeout(() => setMounted(false), 340);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement;
      requestAnimationFrame(() => closeBtn.current?.focus());
    } else if (returnFocus.current instanceof HTMLElement) {
      returnFocus.current.focus();
    }
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'Tab' || !panel.current) return;
    const focusables = panel.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  if (!mounted) return null;
  const close = () => setOpen(false);

  return (
    <>
      <div
        className={`${styles.scrim} ${shown ? styles.scrimOn : ''}`}
        onClick={close}
        aria-hidden="true"
      />
      <div
        ref={panel}
        className={`${styles.drawer} ${shown ? styles.drawerOpen : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Cart"
        onKeyDown={onKeyDown}
      >
        <div className={styles.head}>
          <h2 className="t-heading">Your cart</h2>
          <button ref={closeBtn} type="button" className={styles.close} onClick={close}>
            <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
              <path d="M1 1 L12 12 M12 1 L1 12" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
            <span className="visually-hidden">Close cart</span>
          </button>
        </div>

        <div className={styles.body}>
          <CartComposer brand={brand} salesEmail={salesEmail} layout="drawer" onNavigate={close} />
          {count > 0 && (
            <Link href="/cart" className={styles.expand} onClick={close}>
              Open the full cart
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
