'use client';

import Link from 'next/link';
import { NewsletterCapture } from '@/components/NewsletterCapture.tsx';
import styles from './motion-footer.module.css';

const groups = [
  {
    title: 'Explore',
    links: [
      { href: '/shoes', label: 'All shoes' },
      { href: '/men', label: 'Men' },
      { href: '/women', label: 'Women' },
      { href: '/kids', label: 'Kids' },
      { href: '/sports', label: 'Sports' },
    ],
  },
  {
    title: 'Solevista',
    links: [
      { href: '/about', label: 'Our story' },
      { href: '/craft', label: 'Craft and construction' },
      { href: '/stockists', label: 'Stockists' },
      { href: '/account', label: 'Account' },
      { href: '/account/messages', label: 'Messages' },
    ],
  },
  {
    title: 'Help',
    links: [
      { href: '/size-guide', label: 'Size and fit' },
      { href: '/care', label: 'Footwear care' },
      { href: '/resoling', label: 'Resoling and repair' },
      { href: '/legal/shipping', label: 'Shipping' },
      { href: '/legal/returns', label: 'Returns' },
    ],
  },
];

export function CinematicFooter({ brand, founded, availableDepartments }: { brand: string; founded?: string; availableDepartments: string[] }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <div className={styles.lower}>
          <div className={styles.navigation}>
            {groups.map(group => <div className={styles.group} key={group.title}>
              <h3>{group.title}</h3>
              <ul>{group.links.filter(link => !['/men', '/women', '/kids', '/sports'].includes(link.href) || availableDepartments.includes(link.href.slice(1))).map(link => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>
            </div>)}
          </div>
          <div className={styles.newsletter}>
            <h3>Letters from Solevista</h3>
            <NewsletterCapture />
          </div>
        </div>

        <div className={styles.base}>
          <p>{brand}{founded ? `, established ${founded}` : ''}. Made for the way you move.</p>
          <nav aria-label="Legal">
            <Link href="/legal/privacy">Privacy</Link>
            <Link href="/legal/terms">Terms</Link>
            <Link href="/legal/shipping">Shipping</Link>
            <Link href="/legal/returns">Returns</Link>
          </nav>
          <a href="#main" onClick={event => { event.preventDefault(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }} aria-label="Back to top" className={styles.top}>↑</a>
        </div>
      </div>
    </footer>
  );
}
