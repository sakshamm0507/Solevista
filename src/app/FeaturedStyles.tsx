'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './home.module.css';

interface FeaturedItem {
  sku: string;
  label: string;
  name: string;
  tile: ReactNode;
}

export function FeaturedStyles({ items }: { items: FeaturedItem[] }) {
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const trackRef = useRef<HTMLUListElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);
  const labels = [...new Set(items.map(item => item.label).filter(Boolean))];
  const visible = items.filter(item =>
    (!category || item.label === category) &&
    `${item.name} ${item.label}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollLeft = 0;
    const updateControls = () => {
      setCanScrollBack(track.scrollLeft > 1);
      setCanScrollForward(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
    };
    const resizeObserver = new ResizeObserver(updateControls);
    resizeObserver.observe(track);
    updateControls();
    return () => resizeObserver.disconnect();
  }, [category, query, visible.length]);

  const scrollProducts = (direction: -1 | 1) => {
    const track = trackRef.current;
    const firstItem = track?.querySelector('li');
    if (!track || !firstItem) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstItem.getBoundingClientRect().width + gap),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Filter featured styles">
          {['', ...labels].map(label => (
            <button type="button" key={label} aria-pressed={category === label} onClick={() => setCategory(label)}>
              {label || 'All styles'}
            </button>
          ))}
        </div>
        <input type="search" aria-label="Search featured styles" placeholder="Search featured styles" value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      {visible.length > 1 && (
        <div className={styles.productNavigation} role="group" aria-label="Browse featured styles">
          <span>Swipe to explore</span>
          <div className={styles.productArrows}>
            <button type="button" aria-label="Previous featured style" aria-controls="featured-products" disabled={!canScrollBack} onClick={() => scrollProducts(-1)}>←</button>
            <button type="button" aria-label="Next featured style" aria-controls="featured-products" disabled={!canScrollForward} onClick={() => scrollProducts(1)}>→</button>
          </div>
        </div>
      )}
      <ul id="featured-products" ref={trackRef} className={styles.products} onScroll={() => {
        const track = trackRef.current;
        if (!track) return;
        setCanScrollBack(track.scrollLeft > 1);
        setCanScrollForward(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
      }}>
        {visible.map(item => <li key={item.sku}>{item.tile}</li>)}
      </ul>
      {visible.length === 0 && <p role="status">No featured styles match.</p>}
    </>
  );
}
