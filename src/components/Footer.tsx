import Link from 'next/link';
import { CATEGORY_BY_SLUG, DEPARTMENT_BY_SLUG, DEPARTMENTS, categoryHref } from '@/lib/catalog.ts';
import { NewsletterCapture } from './NewsletterCapture.tsx';
import styles from './Footer.module.css';

const POPULAR = [
  'men-formals', 'men-casual', 'women-heels', 'women-sneakers', 'kids-shoes', 'sports-running-shoes',
];

const HELP = [
  { href: '/size-guide', label: 'Size and fit' },
  { href: '/care', label: 'Leather care' },
  { href: '/resoling', label: 'Resoling and repair' },
  { href: '/legal/shipping', label: 'Shipping' },
  { href: '/legal/returns', label: 'Returns' },
];

const HOUSE = [
  { href: '/about', label: 'About and heritage' },
  { href: '/craft', label: 'Craft and construction' },
  { href: '/stockists', label: 'Stockists' },
  { href: '/account', label: 'Account' },
  { href: '/account/messages', label: 'Messages' },
];

export function Footer({ brand, founded }: { brand: string; founded: string }) {
  return (
    <footer className={styles.footer}>
      {brand.toLowerCase() === 'solevista' && (
        <Link href="/" aria-label="Solevista home" className={styles.imprint}>
          <span className={styles.footerWordmark} />
        </Link>
      )}
      <div className="container">
        <div className={styles.columns}>
          <FooterColumn title="Shop">
            {DEPARTMENTS.map((d) => (
              <li key={d.slug}>
                <Link href={`/${d.slug}`} className={styles.link}>{d.name}</Link>
              </li>
            ))}
            <li><Link href="/shoes" className={styles.link}>Everything</Link></li>
          </FooterColumn>

          <FooterColumn title="Popular">
            {POPULAR.map((slug) => {
              const c = CATEGORY_BY_SLUG.get(slug);
              if (!c) return null;
              return (
                <li key={slug}>
                  <Link href={categoryHref(c)} className={styles.link}>
                    {DEPARTMENT_BY_SLUG.get(c.department)?.possessive} {c.name.toLowerCase()}
                  </Link>
                </li>
              );
            })}
          </FooterColumn>

          <FooterColumn title="Help">
            {HELP.map((i) => (
              <li key={i.href}><Link href={i.href} className={styles.link}>{i.label}</Link></li>
            ))}
          </FooterColumn>

          <FooterColumn title="House">
            {HOUSE.map((i) => (
              <li key={i.href}><Link href={i.href} className={styles.link}>{i.label}</Link></li>
            ))}
          </FooterColumn>

          <div className={styles.column}>
            <h2 className={`t-label ${styles.heading}`}>Newsletter</h2>
            <NewsletterCapture />
          </div>
        </div>

        <div className={styles.base}>
          <p className={styles.fine}>
            {brand}, established {founded}. Men, women, kids and sports — made in India.
          </p>
          <ul className={styles.legal}>
            <li><Link href="/legal/privacy" className={styles.link}>Privacy</Link></li>
            <li><Link href="/legal/terms" className={styles.link}>Terms</Link></li>
            <li><Link href="/legal/shipping" className={styles.link}>Shipping</Link></li>
            <li><Link href="/legal/returns" className={styles.link}>Returns</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

/* 4-column desktop, stacked accordion on mobile — component 06 */
function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className={styles.column} open>
      <summary className={`t-label ${styles.heading}`}>{title}</summary>
      <ul className={styles.list}>{children}</ul>
    </details>
  );
}
