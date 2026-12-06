import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CatalogView, type SearchParams } from '@/components/CatalogView.tsx';
import { DEPARTMENTS, PRODUCTS } from '@/lib/catalog.ts';
import styles from '../collection.module.css';

export const metadata: Metadata = {
  title: 'Everything',
  description: 'Every style in the catalogue, across men’s, women’s, kids’ and sports.',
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
          The whole catalogue in one grid — welted formals through to moulded sliders. Filter it
          down, or start from a department.
        </p>
        <ul className={styles.jump}>
          {DEPARTMENTS.map((d) => (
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
