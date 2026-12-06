import Link from 'next/link';
import { ProductGrid } from '@/components/ProductGrid.tsx';
import { SectionHead } from '@/components/SectionHead.tsx';
import { newArrivals } from '@/lib/catalog.ts';
import styles from './editorial.module.css';

export default function NotFound() {
  return (
    <div className="container">
      <header className={styles.header}>
        <p className="t-label">404</p>
        <h1 className="t-display-1">That page has been resoled out of existence.</h1>
        <p className={`t-body ${styles.lede}`}>
          The link is wrong, or the style has been retired. Either way, the catalogue is here.
        </p>
        <p style={{ marginTop: 'var(--space-6)' }}>
          <Link href="/shoes" className="btn btn-primary">Browse all shoes</Link>
        </p>
      </header>

      <section className={styles.body}>
        <SectionHead label="Latest" title="New arrivals" />
        <ProductGrid products={newArrivals(4)} columns={4} />
      </section>
    </div>
  );
}
