import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CatalogView, type SearchParams } from '@/components/CatalogView.tsx';
import { DEPARTMENTS, PRODUCTS, SOURCE } from '@/lib/catalog.ts';
import styles from '../collection.module.css';

export const metadata: Metadata = {
  title: 'Everything',
  description: 'Every style in the Solevista catalogue.',
};

export default async function ShoesPage({
  searchParams,
}: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Everything' }]} />
        <h1 className="t-display-2">Everything</h1>
        <p className={`t-spec ${styles.count}`}>{PRODUCTS.length} styles</p>
        <p className={`t-body ${styles.intro}`}>
          Explore the full Solevista collection. Filter by category or start from a department.
        </p>
        <ul className={styles.jump}>
          {DEPARTMENTS.filter((d) => SOURCE.origin !== 'csv' || PRODUCTS.some((p) => p.department === d.slug)).map((d) => (
            <li key={d.slug}>
              <Link href={`/${d.slug}`} className={styles.jumpLink}>{d.name}</Link>
            </li>
          ))}
        </ul>
      </header>

      <CatalogView pool={PRODUCTS} searchParams={sp} basePath="/shoes" />
    </div>
  );
}
