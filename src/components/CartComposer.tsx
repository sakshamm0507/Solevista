'use client';

import Link from 'next/link';
import { useState } from 'react';
import { lineKey, useEnquiry } from './EnquiryProvider.tsx';
import { QuantityStepper } from './QuantityStepper.tsx';
import { composeEnquiryText, newReference } from '@/lib/enquiry-message.ts';
import { buildWaLink, businessNumber } from '@/lib/wa-link.ts';
import styles from './CartComposer.module.css';

export function CartComposer({
  brand, layout, onNavigate, salesEmail,
}: { brand: string; layout: 'drawer' | 'page'; onNavigate?: () => void; salesEmail: string }) {
  const { lines, remove, setPairs, account } = useEnquiry();
  const [proceeding, setProceeding] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  function message(): string | null {
    const customer = name.trim() || account?.name?.trim();
    if (!customer) {
      setError('Enter your name to prepare the enquiry.');
      return null;
    }
    setError(null);
    return composeEnquiryText(lines, { name: customer, message: note.trim() || null }, newReference(), brand);
  }

  function openWhatsApp() {
    if (!businessNumber()) {
      setError('WhatsApp is not configured yet.');
      return;
    }
    const text = message();
    if (text) window.open(buildWaLink(text), '_blank', 'noopener,noreferrer');
  }

  function openEmail() {
    if (!salesEmail) {
      setError('The enquiry email address is not configured yet.');
      return;
    }
    const text = message();
    if (!text) return;
    const subject = `Footwear enquiry — ${lines.map((line) => line.sku).join(', ')}`;
    window.location.href = `mailto:${salesEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }

  if (lines.length === 0) {
    return (
      <div className={styles.done}>
        <p className="t-body c-secondary">Your cart is empty.</p>
        <Link href="/shoes" className="btn btn-secondary btn-block" onClick={onNavigate}>
          Browse the catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className={`${styles.form} ${layout === 'page' ? styles.page : ''}`}>
      <div className={styles.linesCol}>
        <ul className={styles.lines}>
          {lines.map((line) => {
            const key = lineKey(line);
            return (
              <li key={key} className={styles.line}>
                <div className={styles.lineHead}>
                  <Link href={`/products/${line.slug}`} className="t-product" onClick={onNavigate}>
                    {line.style_name}
                  </Link>
                </div>
                <p className={`t-spec c-secondary ${styles.lineSpec}`}>
                  Article {line.sku}{line.color_name ? ` · ${line.color_name}` : ' · colour to confirm'}
                  {line.size_uk ? ` · UK ${line.size_uk}` : ' · size to confirm'}
                </p>
                <div className={styles.lineFoot}>
                  <QuantityStepper
                    value={line.pairs}
                    onChange={(value) => setPairs(key, value)}
                    label={`Pairs of ${line.style_name}`}
                    max={999}
                  />
                  <button type="button" className={styles.remove} onClick={() => remove(key)}>
                    Remove<span className="visually-hidden"> {line.style_name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={styles.sendCol}>
        {!proceeding ? (
          <button type="button" className="btn btn-primary btn-block" onClick={() => setProceeding(true)}>
            Proceed
          </button>
        ) : (
          <div className={styles.sendForm}>
            <p className="t-body">How would you like to send your enquiry?</p>
            <div className="field">
              <label htmlFor={`cart-name-${layout}`} className="t-spec">Your name</label>
              <input
                id={`cart-name-${layout}`}
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={account?.name || 'Your name'}
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label htmlFor={`cart-note-${layout}`} className="t-spec">Anything else to ask? (optional)</label>
              <textarea
                id={`cart-note-${layout}`}
                className="textarea"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="For example, ask about size 11–16."
              />
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button type="button" className="btn btn-primary btn-block" onClick={openWhatsApp}>
              Continue on WhatsApp
            </button>
            <button type="button" className="btn btn-secondary btn-block" onClick={openEmail}>
              Continue by email
            </button>
            <p className={`t-spec c-secondary ${styles.fine}`}>
              Your message opens in the selected app. Review it and press Send there. No payment is taken here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
