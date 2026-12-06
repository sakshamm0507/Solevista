'use client';

import { useState, type ReactNode } from 'react';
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
  const labels = [...new Set(items.map(item => item.label).filter(Boolean))];
  const visible = items.filter(item =>
    (!category || item.label === category) &&
    `${item.name} ${item.label}`.toLowerCase().includes(query.trim().toLowerCase())
  );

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
      <ul className={styles.products}>
        {visible.map(item => <li key={item.sku}>{item.tile}</li>)}
      </ul>
      {visible.length === 0 && <p role="status">No featured styles match.</p>}
    </>
  );
}
