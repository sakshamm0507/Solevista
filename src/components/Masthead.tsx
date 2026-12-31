'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useEnquiry } from './EnquiryProvider.tsx';
import styles from './Masthead.module.css';

const PRIMARY = [
  { href: '/men', label: 'Men' },
  { href: '/women', label: 'Women' },
  { href: '/kids', label: 'Kids' },
  { href: '/sports', label: 'Sports' },
  { href: '/categories', label: 'Categories' },
  { href: '/shoes', label: 'Everything' },
];

const SECONDARY = [
  { href: '/categories', label: 'Categories' },
  { href: '/shoes', label: 'Everything' },
  { href: '/craft', label: 'Craft and construction' },
  { href: '/size-guide', label: 'Size and fit' },
  { href: '/care', label: 'Footwear care' },
  { href: '/resoling', label: 'Resoling and repair' },
  { href: '/about', label: 'About' },
  { href: '/stockists', label: 'Stockists' },
  { href: '/account/messages', label: 'Messages' },
  { href: '/account', label: 'Account' },
  { href: '/cart', label: 'Cart' },
];

export function Masthead({ brand, availableDepartments }: { brand: string; availableDepartments: string[] }) {
  const primary = PRIMARY.filter((item) => !['/men', '/women', '/kids', '/sports'].includes(item.href)
    || availableDepartments.includes(item.href.slice(1)));
  const [compact, setCompact] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const { count, setOpen } = useEnquiry();
  const searchInput = useRef<HTMLInputElement>(null);
  const navTrigger = useRef<HTMLButtonElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);

  /* Compacts to 48px past 200px of scroll. The only chrome that moves. */
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCompact(window.scrollY > 200));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => { setNavOpen(false); setSearchOpen(false); }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!navOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (searchOpen) { setSearchOpen(false); searchTrigger.current?.focus(); }
      else { setNavOpen(false); navTrigger.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen, searchOpen]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <>
      <header className={`${styles.masthead} ${compact ? styles.compact : ''}`}>
        <div className={styles.inner}>
          <button
            ref={navTrigger}
            type="button"
            className={`${styles.iconBtn} ${styles.menuBtn}`}
            aria-expanded={navOpen}
            aria-controls="nav-drawer"
            onClick={() => setNavOpen(true)}
          >
            <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
              <path d="M0 1h18M0 6h18M0 11h18" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
            <span className="visually-hidden">Open menu</span>
          </button>

          <Link href="/" className={styles.wordmark} aria-label={`${brand} — home`}>
            {brand.toLowerCase() === 'solevista' && <span className={styles.monogram} aria-hidden="true" />}
            {brand}
          </Link>

          <nav className={styles.primaryNav} aria-label="Primary">
            {primary.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.navLink}
                aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <form
              className={`${styles.searchForm} ${searchOpen ? styles.searchOpen : ''}`}
              onSubmit={submitSearch}
              role="search"
            >
              <label htmlFor="masthead-search" className="visually-hidden">Search the catalogue</label>
              <input
                ref={searchInput}
                id="masthead-search"
                type="search"
                className={styles.searchInput}
                placeholder="Search styles, leathers, lasts"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                tabIndex={searchOpen ? 0 : -1}
              />
              <button
                ref={searchTrigger}
                type={searchOpen ? 'submit' : 'button'}
                className={styles.iconBtn}
                onClick={() => { if (!searchOpen) setSearchOpen(true); }}
                aria-expanded={searchOpen}
              >
                <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
                  <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1" fill="none" />
                  <path d="M10.2 10.2L14 14" stroke="currentColor" strokeWidth="1" />
                </svg>
                <span className="visually-hidden">{searchOpen ? 'Search' : 'Open search'}</span>
              </button>
            </form>

            <Link href="/account" className={`${styles.iconBtn} ${styles.accountBtn}`}>
              <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
                <circle cx="7.5" cy="4.5" r="3" stroke="currentColor" strokeWidth="1" fill="none" />
                <path d="M1.5 14c0-3.3 2.7-5 6-5s6 1.7 6 5" stroke="currentColor" strokeWidth="1" fill="none" />
              </svg>
              <span className="visually-hidden">Account</span>
            </Link>

            <button type="button" className={styles.enquiryBtn} onClick={() => setOpen(true)}>
              <span aria-hidden="true">Cart</span>
              <span className={styles.count} aria-hidden="true">{count}</span>
              <span className="visually-hidden">
                Open cart, {count} {count === 1 ? 'pair' : 'pairs'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile: full-height drawer from the left — component 02 */}
      <div
        className={`${styles.scrim} ${navOpen ? styles.scrimOn : ''}`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />
      <nav
        id="nav-drawer"
        className={`${styles.drawer} ${navOpen ? styles.drawerOpen : ''}`}
        aria-label="All pages"
        aria-modal={navOpen || undefined}
        role={navOpen ? 'dialog' : undefined}
        inert={!navOpen ? true : undefined}
      >
        <div className={styles.drawerHead}>
          <span className="t-label">Menu</span>
          <button type="button" className={styles.iconBtn} onClick={() => setNavOpen(false)}>
            <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
              <path d="M1 1 L12 12 M12 1 L1 12" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
            <span className="visually-hidden">Close menu</span>
          </button>
        </div>
        <ul className={styles.drawerList}>
          {primary.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className={styles.drawerLinkMajor}>{item.label}</Link>
            </li>
          ))}
        </ul>
        <hr />
        <ul className={styles.drawerList}>
          {SECONDARY.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className={styles.drawerLink}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
