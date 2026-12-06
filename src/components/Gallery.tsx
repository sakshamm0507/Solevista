'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Gallery.module.css';

/* Component 15.
   Desktop: stacked vertical column, no thumbnails.
   Mobile:  full-bleed swipe with a dot indicator.

   The images themselves are server-rendered and passed in as children, so the
   only JavaScript here is the dot indicator — and it is skipped entirely for a
   single-photo SKU. */
export function Gallery({
  count, children, sentinelId,
}: { count: number; children: React.ReactNode; sentinelId?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (count < 2) return;
    const el = scroller.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
        setActive(Math.min(count - 1, Math.max(0, i)));
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, [count]);

  function goTo(i: number) {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }

  return (
    <div className={styles.gallery} id={sentinelId}>
      <div
        className={styles.scroller}
        ref={scroller}
        /* The horizontal scroller must be reachable and operable by keyboard. */
        tabIndex={count > 1 ? 0 : undefined}
        role={count > 1 ? 'group' : undefined}
        aria-label={count > 1 ? `Gallery, ${count} images — scroll or use the arrow keys` : undefined}
      >
        {children}
      </div>

      {count > 1 && (
        <div className={styles.dots} role="tablist" aria-label="Gallery images">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Image ${i + 1} of ${count}`}
              className={`${styles.dot} ${i === active ? styles.dotOn : ''}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
