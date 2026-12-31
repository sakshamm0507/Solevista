'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useEnquiry } from './EnquiryProvider.tsx';
import { SizeGuideModal, type SizeGuideRow } from './SizeGuideModal.tsx';
import type { EnquiryLine } from '@/lib/enquiry-message.ts';
import styles from './EnquirePanel.module.css';

/* Component 16, repurposed. There is no add-to-bag and no checkout — the panel
   terminates in a WhatsApp message or an email. Sticky on desktop, offset by
   masthead + space-6. */

export interface PanelSize {
  size_uk: string;
  size_us: string;
  size_eu: string;
  sort: number;
}
export interface PanelVariant { sku: string; slug: string; color_name: string; swatch: string }

export interface PanelProduct {
  sku: string;
  slug: string;
  style_name: string;
  color_name: string;
  last_name: string | null;
  size_profile: string;
  sizes: PanelSize[];
  break_in_notes: string | null;
  description: string;
}

export function EnquirePanel({
  product, variants, gallerySentinel,
}: { product: PanelProduct; variants: PanelVariant[]; gallerySentinel: string }) {
  const { add, setOpen, notify } = useEnquiry();
  const [size, setSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [stickyOn, setStickyOn] = useState(false);
  const colors = useMemo(() => product.color_name.split(',').map((color) => color.trim()).filter(Boolean), [product.color_name]);

  const sizes = useMemo(
    () => [...new Map(product.sizes
      .filter((s) => product.size_profile !== 'men' || Number(s.size_uk) <= 10)
      .sort((a, b) => a.sort - b.sort)
      .map((s) => [s.size_uk, s] as const)).values()],
    [product.sizes, product.size_profile],
  );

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
    return sizes
      .map((s) => ({ uk: s.size_uk, us: s.size_us, eu: s.size_eu }));
  }, [sizes]);

  function toLine(): EnquiryLine {
    return {
      sku: product.sku,
      slug: product.slug,
      style_name: product.style_name,
      color_name: selectedColor ?? (colors.length === 1 ? colors[0] : ''),
      size_uk: size,
      width: null,
      pairs: 1,
      price: 0,
      currency: 'INR',
    };
  }

  function addToList() {
    add(toLine());
    notify(
      size == null
        ? `${product.style_name} added to your cart — size to confirm.`
        : `${product.style_name}, UK ${size}, added to your cart.`,
    );
    setOpen(true);
  }

  return (
    <>
      <div className={styles.panel}>
        <h1 className="t-display-2">{product.style_name}</h1>
        <p className={`t-body ${styles.description}`}>{product.description}</p>

        <div className={styles.swatchBlock}>
          <p className="t-label">{colors.length > 1 ? 'Available colours' : `Colour — ${product.color_name}`}</p>
          {colors.length > 1 ? (
            <div className={styles.colorChoices} role="group" aria-label="Choose a colour">
              {colors.map((color) => (
                <button key={color} type="button" className={styles.colorChoice}
                  aria-pressed={selectedColor === color} onClick={() => setSelectedColor(color)}>
                  {color}
                </button>
              ))}
            </div>
          ) : variants.length > 1 ? (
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
          ) : null}
        </div>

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
            {sizes.map((s) => {
              return (
                <button
                  key={s.size_uk}
                  type="button"
                  className={styles.size}
                  aria-pressed={s.size_uk === size}
                  onClick={() => setSize(s.size_uk)}
                >
                  <span aria-hidden="true">{s.size_uk}</span>
                  <span className="visually-hidden">
                    UK {s.size_uk}
                  </span>
                </button>
              );
            })}
          </div>
          {product.size_profile === 'men' && (
            <p className={`t-spec c-secondary ${styles.sizeNote}`}>
              For larger sizes 11–16, special prices apply. Ask us in your enquiry.
            </p>
          )}
        </fieldset>

        <p className="t-spec c-secondary">Choose a size, or leave it open and ask us about fit.</p>

        <div className={styles.actions}>
          <button type="button" className="btn btn-primary btn-block" onClick={addToList}>
            Add to cart
          </button>
        </div>

        <p className={`t-spec ${styles.delivery}`}>
          No payment is taken here. Send your cart by WhatsApp or email to ask about
          availability, larger sizes and delivery.
        </p>
      </div>

      {/* Component 23 — mobile only, appears once the gallery scrolls out. */}
      <div className={`${styles.stickyBar} ${stickyOn ? styles.stickyOn : ''}`}>
        <div className={styles.stickyMeta}>
          <p className="t-product">{product.style_name}</p>
          {size != null && <p className="t-spec c-secondary">UK {size}</p>}
        </div>
        <button type="button" className="btn btn-primary" onClick={addToList}>
          Add to cart
        </button>
      </div>
    </>
  );
}
