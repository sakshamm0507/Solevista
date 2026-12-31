'use client';

import { useState } from 'react';
import styles from './flip-gallery.module.css';

export type FlipItem = { src: string; alt: string; title: string; note?: string };

/** Solevista's 21st gallery layout, adapted for full-size product photographs. */
export function FlipGallery({ items, className = '' }: { items: FlipItem[]; className?: string }) {
  const [active, setActive] = useState(0);
  const count = items.length;
  const item = items[active];
  if (!item) return null;

  const show = (index: number) => setActive((index + count) % count);
  const number = (index: number) => String(index + 1).padStart(2, '0');

  return (
    <section
      className={`${styles.gallery} ${className}`}
      aria-roledescription="carousel"
      aria-label="Product gallery"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') { event.preventDefault(); show(active - 1); }
        if (event.key === 'ArrowRight') { event.preventDefault(); show(active + 1); }
      }}
    >
      <div className={styles.viewer}>
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP masters are already optimized; contain shows the entire shoe. */}
        <img src={item.src} alt={item.alt} fetchPriority="high" />
      </div>

      <ul className={styles.thumbnails} style={{ ['--thumbnail-count' as string]: count }} aria-label="Choose a photograph">
        {items.map((picture, index) => (
          <li key={picture.src}>
            <button
              type="button"
              className={styles.thumbnail}
              aria-label={`Show ${picture.title}, image ${index + 1} of ${count}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => show(index)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Small optimized source thumbnails. */}
              <img src={picture.src} alt="" loading={index < 3 ? 'eager' : 'lazy'} />
            </button>
          </li>
        ))}
      </ul>

      <div className={styles.details} aria-live="polite">
        <div className={styles.caption}>
          <p className={styles.title}>{item.title}</p>
          {item.note && <p className={styles.note}>{item.note}</p>}
        </div>
        <div className={styles.controls}>
          <button type="button" onClick={() => show(active - 1)} aria-label="Previous image">Prev</button>
          <span className={styles.counter}>{number(active)} / {String(count).padStart(2, '0')}</span>
          <button type="button" onClick={() => show(active + 1)} aria-label="Next image">Next</button>
          <a href={item.src} target="_blank" rel="noopener noreferrer">View full photo</a>
        </div>
      </div>
    </section>
  );
}

export default FlipGallery;
