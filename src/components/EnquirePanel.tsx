'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useEnquiry } from './EnquiryProvider.tsx';
import { SizeGuideModal, type SizeGuideRow } from './SizeGuideModal.tsx';
import { StockIndicator } from './StockIndicator.tsx';
import { composeEnquiryText, newReference, type EnquiryLine } from '@/lib/enquiry-message.ts';
import { buildWaLink } from '@/lib/wa-link.ts';
import styles from './EnquirePanel.module.css';

/* Component 16, repurposed. There is no add-to-bag and no checkout — the panel
   terminates in a WhatsApp message or an email. Sticky on desktop, offset by
   masthead + space-6. */

export interface PanelSize {
  size_uk: string;
  size_us: string;
  size_eu: string;
  sort: number;
  width: string | null;
  stock: number;
}
export interface PanelVariant { sku: string; slug: string; color_name: string; swatch: string }

export interface PanelProduct {
  sku: string;
  slug: string;
  style_name: string;
  color_name: string;
  price: number;
  mrp: number | null;
  currency: string;
  last_name: string | null;
  width_fittings: string[];
  size_profile: string;
  sizes: PanelSize[];
  break_in_notes: string | null;
  description: string;
}

const WIDTH_NAME: Record<string, string> = {
  D: 'narrow', E: 'standard', EE: 'wide', F: 'wide', G: 'extra wide',
};

function money(minor: number, currency: string) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency', currency, minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

export function EnquirePanel({
  product, variants, gallerySentinel, brand,
}: { product: PanelProduct; variants: PanelVariant[]; gallerySentinel: string; brand: string }) {
  const { add, setOpen, notify, account } = useEnquiry();
  /* Null width means the style is cut on a single standard fitting. */
  const [width, setWidth] = useState<string | null>(
    product.width_fittings[1] ?? product.width_fittings[0] ?? null,
  );
  const [size, setSize] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stickyOn, setStickyOn] = useState(false);

  const sizesForWidth = useMemo(
    () => product.sizes.filter((s) => s.width === width).sort((a, b) => a.sort - b.sort),
    [product.sizes, width],
  );

  const selected = sizesForWidth.find((s) => s.size_uk === size) ?? null;

  /* Changing width can invalidate the chosen size — 9D and 9E are separate rows. */
  useEffect(() => {
    if (size == null) return;
    const stillThere = sizesForWidth.some((s) => s.size_uk === size && s.stock > 0);
    if (!stillThere) setSize(null);
  }, [width, size, sizesForWidth]);

  /* Sticky bar appears once the gallery scrolls out — component 23, mobile only. */
  useEffect(() => {
    const el = document.getElementById(gallerySentinel);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setStickyOn(!entry.isIntersecting), {
      rootMargin: '-120px 0px 0px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, [gallerySentinel]);

  const guideRows: SizeGuideRow[] = useMemo(() => {
    const seen = new Set<string>();
    return product.sizes
      .filter((s) => (seen.has(s.size_uk) ? false : (seen.add(s.size_uk), true)))
      .sort((a, b) => a.sort - b.sort)
      .map((s) => ({ uk: s.size_uk, us: s.size_us, eu: s.size_eu }));
  }, [product.sizes]);

  function toLine(): EnquiryLine {
    return {
      sku: product.sku,
      slug: product.slug,
      style_name: product.style_name,
      color_name: product.color_name,
      size_uk: size,
      width: size != null ? width : null,
      pairs: 1,
      price: product.price,
      currency: product.currency,
    };
  }

  /* Sending is account-only — the message goes from the customer's own verified
     WhatsApp number. Signed out, this drops the pair into the cart and opens the
     drawer, where the sign-in form is waiting. */
  async function enquireNow() {
    setError(null);
    const line = toLine();

    if (!account) {
      add(line);
      setOpen(true);
      notify('Sign in to send this to us — it takes one code.');
      return;
    }

    const reference = newReference();
    const text = composeEnquiryText(
      [line],
      { name: account.name, phone: `+${account.phone}`, email: account.email },
      reference,
      brand,
    );

    /* Opened synchronously inside the handler, before any await. */
    window.open(buildWaLink(text), '_blank', 'noopener,noreferrer');

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, channel: 'both', contact: {}, lines: [line] }),
      });
      const json = (await res.json()) as { ok: boolean; conversation?: string | null; error?: string };
      if (!json.ok) throw new Error(json.error ?? 'Could not record that enquiry.');
      notify(`Sent as ${reference}. ${brand} replies in your messages.`, {
        label: 'Open conversation',
        href: `/account/messages/${json.conversation}`,
      });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function addToList() {
    setError(null);
    add(toLine());
    notify(
      size == null
        ? `${product.style_name} added to your cart — size to confirm.`
        : `${product.style_name}, UK ${size}${width ? ` ${width}` : ''}, added to your cart.`,
    );
    setOpen(true);
  }

  return (
    <>
      <div className={styles.panel}>
        <h1 className="t-display-2">{product.style_name}</h1>
        <p className={`t-price ${styles.price}`}>
          {money(product.price, product.currency)}
          {/* Struck-through only. No percentage badge, per section 15. */}
          {product.mrp && product.mrp > product.price && (
            <>
              <span className={styles.mrp}>{money(product.mrp, product.currency)}</span>
              <span className="visually-hidden">
                , reduced from {money(product.mrp, product.currency)}
              </span>
            </>
          )}
        </p>
        <p className={`t-body ${styles.description}`}>{product.description}</p>

        {/* Swatch row — 48px crops, name shown below. Never a CSS colour chip. */}
        <div className={styles.swatchBlock}>
          <p className="t-label">Leather — {product.color_name}</p>
          <ul className={styles.swatches}>
            {variants.map((v) => (
              <li key={v.sku}>
                <Link
                  href={`/products/${v.slug}`}
                  className={styles.swatch}
                  aria-current={v.sku === product.sku ? 'true' : undefined}
                  title={v.color_name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.swatch} alt="" width={48} height={48} />
                  <span className="visually-hidden">{v.color_name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Width toggle — component 19 */}
        {product.width_fittings.length > 1 && (
          <fieldset className={styles.fieldset}>
            <legend className="t-label">Width fitting</legend>
            <div className={styles.segmented}>
              {product.width_fittings.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={styles.segment}
                  aria-pressed={w === width}
                  onClick={() => setWidth(w)}
                >
                  {w}
                  <span className="visually-hidden"> — {WIDTH_NAME[w] ?? 'fitting'}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {/* Size selector — component 18. Real buttons, never a select. */}
        <fieldset className={styles.fieldset}>
          <div className={styles.sizeHead}>
            <legend className="t-label">Size — UK</legend>
            <SizeGuideModal
              rows={guideRows}
              lastName={product.last_name}
              fitNote={product.break_in_notes}
            />
          </div>
          <div className={styles.sizes}>
            {sizesForWidth.map((s) => {
              const soldOut = s.stock <= 0;
              return (
                <button
                  key={`${s.size_uk}-${s.width ?? "std"}`}
                  type="button"
                  className={`${styles.size} ${soldOut ? styles.sizeOut : ''}`}
                  aria-pressed={s.size_uk === size}
                  aria-disabled={soldOut || undefined}
                  onClick={() => (soldOut ? setError('That size is sold out. Enquire and we will tell you when it returns.') : setSize(s.size_uk))}
                >
                  <span aria-hidden="true">{s.size_uk}</span>
                  <span className="visually-hidden">
                    UK {s.size_uk}
                    {s.width ? `, width ${s.width}` : ''}
                    {soldOut ? ', sold out' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className={styles.stock} aria-live="polite">
          {selected ? (
            <StockIndicator stock={selected.stock} />
          ) : (
            <p className="t-spec c-secondary">Choose a size, or enquire and we will advise on fit.</p>
          )}
        </div>

        {error && <p className="field-error" role="alert">{error}</p>}

        <div className={styles.actions}>
          <button type="button" className="btn btn-primary btn-block" onClick={() => void enquireNow()}>
            {account === null ? 'Sign in to enquire' : 'Enquire on WhatsApp'}
          </button>
          <button type="button" className="btn btn-secondary btn-block" onClick={addToList}>
            Add to cart
          </button>
        </div>

        <p className={`t-spec ${styles.delivery}`}>
          No payment is taken on this site. We confirm availability, fit and delivery first —
          usually within one working day. Free UK delivery, 30-day returns,{' '}
          <Link href="/resoling" className={styles.inlineLink}>resoleable for life</Link>.
        </p>
      </div>

      {/* Component 23 — mobile only, appears once the gallery scrolls out. */}
      <div className={`${styles.stickyBar} ${stickyOn ? styles.stickyOn : ''}`}>
        <div className={styles.stickyMeta}>
          <p className="t-product">{product.style_name}</p>
          <p className="t-price c-secondary">
            {money(product.price, product.currency)}
            {size != null && ` · UK ${size}${width ? ` ${width}` : ''}`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => void enquireNow()}>
          {account === null ? 'Sign in' : 'Enquire'}
        </button>
      </div>
    </>
  );
}
