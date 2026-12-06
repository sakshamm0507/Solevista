import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CatalogView, type SearchParams } from '@/components/CatalogView.tsx';
import {
  CATEGORIES, categoriesIn, categoryHref, categorySegment, findCategory,
  getDepartment, productsIn,
} from '@/lib/catalog.ts';
import styles from '../../collection.module.css';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ department: c.department, category: categorySegment(c) }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ department: string; category: string }> },
): Promise<Metadata> {
  const { department, category } = await params;
  const found = findCategory(department, category);
  if (!found) return { title: 'Not found' };
  const dept = getDepartment(department);
  return {
    title: `${dept?.possessive ?? ''} ${found.name.toLowerCase()}`.trim(),
    description: found.description,
  };
}

export default async function CategoryPage({
  params, searchParams,
}: {
  params: Promise<{ department: string; category: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ department, category }, sp] = await Promise.all([params, searchParams]);
  const info = getDepartment(department);
  const found = findCategory(department, category);
  if (!info || !found) notFound();

  const pool = productsIn(found.slug);
  const siblings = categoriesIn(department).filter((c) => c.slug !== found.slug);

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb
          trail={[
            { href: '/', label: 'Home' },
            { href: `/${department}`, label: info.name },
            { label: found.name },
          ]}
        />
        <h1 className="t-display-2">{found.name}</h1>
        <p className={`t-spec ${styles.count}`}>{pool.length} styles</p>
        <p className={`t-body ${styles.intro}`}>{found.description}</p>
      </header>

      <CatalogView pool={pool} searchParams={sp} basePath={categoryHref(found)} />

      <section className="section">
        <h2 className={`t-label ${styles.relatedHead}`}>More in {info.name}</h2>
        <ul className={styles.related}>
          {siblings.map((c) => (
            <li key={c.slug}>
              <Link href={categoryHref(c)} className={styles.relatedLink}>
                <span className="t-heading">{c.name}</span>
                <span className="t-spec c-secondary">{productsIn(c.slug).length} styles</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
