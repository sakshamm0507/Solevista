'use client';

import Link from 'next/link';
import { useState } from 'react';
import { lineKey, useEnquiry, type Account } from './EnquiryProvider.tsx';
import { SignIn } from './SignIn.tsx';
import { QuantityStepper } from './QuantityStepper.tsx';
import {
  composeEnquiryText, enquiryTotal, newReference, type EnquiryContact,
} from '@/lib/enquiry-message.ts';
import { buildWaLink } from '@/lib/wa-link.ts';
import styles from './CartComposer.module.css';

/* The cart, and what happens instead of paying.

   Sending requires an account, because the message is a DM *from* the customer:
   it goes out under the WhatsApp number that received their sign-in code. So a
   signed-out cart shows the sign-in form in place rather than a guest form —
   one identity, verified once, used for the whole conversation. */

function money(minor: number, currency: string) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency', currency, minimumFractionDigits: 0,
  }).format(minor / 100);
}

export function CartComposer({
  brand, layout, onNavigate,
}: { brand: string; layout: 'drawer' | 'page'; onNavigate?: () => void }) {
  const { lines, remove, setPairs, clear, notify, account, refreshAccount } = useEnquiry();

  const [alsoWhatsApp, setAlsoWhatsApp] = useState(false);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ reference: string; waLink: string; conversation: string | null } | null>(null);

  const me: Account | null | undefined = account;

  const total = enquiryTotal(lines);
  const signedIn = Boolean(me);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!lines.length || !me) return;

    const contact: EnquiryContact = {
      name: me.name,
      phone: `+${me.phone}`,
      email: me.email,
      message: note.trim() || null,
    };
    const reference = newReference();
    const text = composeEnquiryText(lines, contact, reference, brand);
    const waLink = buildWaLink(text);

    /* Opened synchronously inside the handler — awaiting the POST first puts it
       behind the popup blocker. */
    if (alsoWhatsApp) window.open(waLink, '_blank', 'noopener,noreferrer');

    setSending(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, channel: 'both', contact, lines }),
      });
      const json = (await res.json()) as {
        ok: boolean; error?: string; conversation?: string | null; needsAuth?: boolean;
      };
      if (json.needsAuth) { void refreshAccount(); throw new Error('Your session expired. Sign in again.'); }
      if (!json.ok) throw new Error(json.error ?? 'Could not send the cart.');

      setSent({ reference, waLink, conversation: json.conversation ?? null });
      clear();
      notify(
        json.conversation
          ? `Cart sent. ${brand} will reply in your messages.`
          : `Cart sent — reference ${reference}.`,
        json.conversation
          ? { label: 'Open conversation', href: `/account/messages/${json.conversation}` }
          : undefined,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  /* ── Sent ──────────────────────────────────────────────────────────────── */
  if (sent) {
    return (
      <div className={styles.done}>
        <p className="t-body">
          Cart <strong>{sent.reference}</strong> is with us. We reply to everything within one
          working day.
        </p>
        {sent.conversation ? (
          <Link
            href={`/account/messages/${sent.conversation}`}
            className="btn btn-primary btn-block"
            onClick={onNavigate}
          >
            Open the conversation
          </Link>
        ) : (
          <p className="t-spec c-secondary">
            Quote {sent.reference} when we get back to you.{' '}
            <Link href="/account" className={styles.link} onClick={onNavigate}>
              Sign in
            </Link>{' '}
            and your next one keeps the whole exchange in one place.
          </p>
        )}
        <a className="btn btn-secondary btn-block" href={sent.waLink} target="_blank" rel="noreferrer">
          Open on WhatsApp
        </a>
      </div>
    );
  }

  /* ── Empty ─────────────────────────────────────────────────────────────── */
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
          {lines.map((l) => {
            const key = lineKey(l);
            return (
              <li key={key} className={styles.line}>
                <div className={styles.lineHead}>
                  <Link href={`/products/${l.slug}`} className="t-product" onClick={onNavigate}>
                    {l.style_name}
                  </Link>
                  <span className="t-price">{money(l.price * l.pairs, l.currency)}</span>
                </div>
                <p className={`t-spec c-secondary ${styles.lineSpec}`}>
                  {l.color_name}
                  {l.size_uk ? ` · UK ${l.size_uk}` : ' · size to confirm'}
                  {l.width && ` · width ${l.width}`}
                </p>
                <div className={styles.lineFoot}>
                  <QuantityStepper
                    value={l.pairs}
                    onChange={(v) => setPairs(key, v)}
                    label={`Pairs of ${l.style_name}`}
                  />
                  <button type="button" className={styles.remove} onClick={() => remove(key)}>
                    Remove<span className="visually-hidden"> {l.style_name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className={styles.total}>
          <span className="t-label">Indicative total</span>
          <span className="t-price">{money(total.minor, total.currency)}</span>
        </div>
      </div>

      <div className={styles.sendCol}>
        {me === undefined ? (
          <p className="t-spec c-secondary">Checking your account…</p>
        ) : signedIn ? (
          <form className={styles.sendForm} onSubmit={submit}>
            <p className={`t-spec ${styles.asWho}`}>
              Sending as <strong>{me!.name || 'you'}</strong>. {brand} replies in your messages,
              and you get a WhatsApp and an email when they do.
            </p>

            <div className="field">
              <label htmlFor="cart-note" className="t-spec">Anything we should know</label>
              <textarea
                id="cart-note"
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Fit questions, a deadline, a size you cannot find."
              />
            </div>

            <label className={styles.check}>
              <input
                type="checkbox"
                checked={alsoWhatsApp}
                onChange={(e) => setAlsoWhatsApp(e.target.checked)}
              />
              <span className="t-spec">Also open it in my own WhatsApp</span>
            </label>

            {error && <p className="field-error" role="alert">{error}</p>}

            <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
              {sending ? 'Sending' : `Send cart to ${brand}`}
            </button>
            <p className={`t-spec c-secondary ${styles.fine}`}>
              No payment is taken. We confirm availability, fit and delivery first.
            </p>
          </form>
        ) : (
          <div className={styles.gate}>
            <p className={`t-spec ${styles.asWho}`}>
              Sending your cart is a message to us from your own WhatsApp number, so sign in
              first. We text a six-digit code to that number — no password, and it is the
              same number we reply on.
            </p>
            <SignIn compact onSignedIn={() => { void refreshAccount(); }} />
          </div>
        )}
      </div>
    </div>
  );
}
