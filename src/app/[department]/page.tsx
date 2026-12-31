import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { CatalogView, type SearchParams } from '@/components/CatalogView.tsx';
import { Photo } from '@/components/Photo.tsx';
import { SectionHead } from '@/components/SectionHead.tsx';
import {
  categoriesIn, categoryHref, DEPARTMENTS, getDepartment, productsIn, productsInDepartment, SOURCE,
} from '@/lib/catalog.ts';
import { resolveGallery } from '@/lib/photos.ts';
import styles from '../collection.module.css';

export function generateStaticParams() {
  return DEPARTMENTS.map((d) => ({ department: d.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ department: string }> },
): Promise<Metadata> {
  const { department } = await params;
  const info = getDepartment(department);
  if (!info) return { title: 'Not found' };
  return { title: `${info.possessive} footwear`, description: info.description };
}

export default async function DepartmentPage({
  params, searchParams,
}: { params: Promise<{ department: string }>; searchParams: Promise<SearchParams> }) {
  const [{ department }, sp] = await Promise.all([params, searchParams]);
  const info = getDepartment(department);
  if (!info) notFound();

  const categories = categoriesIn(department).filter((category) => SOURCE.origin !== 'csv' || productsIn(category.slug).length > 0);
  const pool = productsInDepartment(department);

  return (
    <div className="container">
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: info.name }]} />
        <h1 className="t-display-2">{info.name}</h1>
        <p className={`t-spec ${styles.count}`}>
          {pool.length} styles across {categories.length} categories
        </p>
        <p className={`t-body ${styles.intro}`}>{info.description}</p>
      </header>

      <section className="section-tight">
        <SectionHead label="Categories" title={`${info.possessive} footwear by category`} />
        <ul className={styles.categoryGrid}>
          {categories.map((category) => {
            const first = productsIn(category.slug)[0];
            const count = productsIn(category.slug).length;
            return (
              <li key={category.slug}>
                <Link href={categoryHref(category)} className={styles.categoryCard}>
                  {first && (
                    <Photo
                      image={resolveGallery(first).primary}
                      sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
                      ratio="4/5"
                    />
                  )}
                  <span className={styles.categoryMeta}>
                    <span className="t-product">{category.name}</span>
                    <span className="t-spec c-secondary">{count}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section-tight">
        <SectionHead label="Everything" title={`All ${info.possessive.toLowerCase()} footwear`} />
        <CatalogView pool={pool} searchParams={sp} basePath={`/${department}`} />
      </section>
    </div>
  );
}
