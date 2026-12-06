import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CatalogView, type SearchParams } from '@/components/CatalogView.tsx';
import { EmptyState } from '@/components/EmptyState.tsx';
import { searchProducts } from '@/lib/catalog.ts';
import styles from '../collection.module.css';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

export default async function SearchPage({
  searchParams,
}: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const query = typeof sp.q === 'string' ? sp.q : '';
  const results = searchProducts(query);

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Search' }]} />
        <h1 className="t-display-2">{query ? `“${query}”` : 'Search'}</h1>
        <p className={`t-spec ${styles.count}`}>
          {query
            ? `${results.length} ${results.length === 1 ? 'result' : 'results'}`
            : 'Search by style, leather, last or construction.'}
        </p>
      </header>

      {query && results.length === 0 ? (
        <EmptyState
          title="Nothing matches that."
          body="Try a leather (shell cordovan, suede), a construction (Goodyear, Blake) or a last name."
          action={{ href: '/shoes', label: 'Browse all shoes' }}
        />
      ) : query ? (
        <CatalogView pool={results} searchParams={sp} basePath="/search" />
      ) : null}
    </div>
  );
}
