import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb.tsx';
import { categoriesIn, categoryHref, DEPARTMENTS, PRODUCTS, SOURCE, productsIn } from '@/lib/catalog.ts';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Shop by category',
  description: 'Explore footwear by department and style.',
};

export default function CategoriesPage() {
  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <Breadcrumb trail={[{ href: '/', label: 'Home' }, { label: 'Categories' }]} />
        <p className="t-label">Find your pair</p>
        <h1 className="t-display-2">Shop by category</h1>
        <p className="t-body c-secondary">Choose a department, then explore the styles within it.</p>
      </header>

      {DEPARTMENTS.filter((department) => SOURCE.origin !== 'csv' || PRODUCTS.some((product) => product.department === department.slug)).map((department) => (
        <section key={department.slug} className={styles.department} aria-labelledby={`${department.slug}-heading`}>
          <div className={styles.departmentHeading}>
            <h2 id={`${department.slug}-heading`} className="t-heading">{department.name}</h2>
            <Link href={`/${department.slug}`} className={styles.allLink}>View all {department.name.toLowerCase()} ↗</Link>
          </div>
          <ul className={styles.categories}>
            {categoriesIn(department.slug).filter((category) => SOURCE.origin !== 'csv' || productsIn(category.slug).length > 0).map((category) => (
              <li key={category.slug}>
                <Link href={categoryHref(category)} className={styles.category}>
                  <span>{category.name}</span><span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
