'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { EnquiryLine } from '@/lib/enquiry-message.ts';
import styles from './Thread.module.css';

/* The conversation itself. One component, both sides — which side you are is
   decided by the session on the server and handed down as `you`. */

export interface ThreadMessageView {
  id: string;
  author: 'customer' | 'business';
  author_name: string | null;
  kind: 'text' | 'cart';
  body: string;
  created_at: string;
  lines: EnquiryLine[] | null;
}

export interface ThreadConversation {
  reference: string;
  subject: string;
  status: string;
  created_at: string;
}

interface Props {
  conversation: ThreadConversation;
  initialMessages: ThreadMessageView[];
  you: 'customer' | 'business';
  brand: string;
  counterpartName: string;
}

const POLL_MS = 12_000;

function money(minor: number, currency: string) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency', currency, minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

function when(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function Thread({ conversation, initialMessages, you, brand, counterpartName }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveNote, setLiveNote] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const known = useRef(new Set(initialMessages.map((m) => m.id)));

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations/${conversation.reference}`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as { ok: boolean; messages: ThreadMessageView[] };
      if (!json.ok) return;
      const incoming = json.messages.filter((m) => !known.current.has(m.id));
      if (!incoming.length) return;
      incoming.forEach((m) => known.current.add(m.id));
      setMessages(json.messages);
      const fromOther = incoming.filter((m) => m.author !== you);
      if (fromOther.length) {
        setLiveNote(`${fromOther.length} new ${fromOther.length === 1 ? 'message' : 'messages'} from ${counterpartName}.`);
      }
    } catch { /* offline — the next tick tries again */ }
  }, [conversation.reference, you, counterpartName]);

  /* Poll only while the tab is actually being looked at. */
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [refresh]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/conversations/${conversation.reference}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; message?: ThreadMessageView };
      if (!json.ok || !json.message) throw new Error(json.error ?? 'Could not send that.');
      known.current.add(json.message.id);
      setMessages((prev) => [...prev, json.message!]);
      setDraft('');
      requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'nearest' }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      (e.currentTarget.form as HTMLFormElement)?.requestSubmit();
    }
  }

  return (
    <div className={styles.thread}>
      <ol className={styles.messages}>
        {messages.map((message) => {
          const mine = message.author === you;
          const name = mine ? 'You' : message.author === 'business' ? brand : (message.author_name || 'Customer');
          return (
            <li
              key={message.id}
              className={`${styles.message} ${message.author === 'business' ? styles.fromBusiness : ''}`}
            >
              <p className={`t-label ${styles.meta}`}>
                <span className={styles.author}>{name}</span>
                <time dateTime={message.created_at} suppressHydrationWarning>
                  {when(message.created_at)}
                </time>
              </p>

              {message.kind === 'cart' && message.lines && (
                <CartCard lines={message.lines} />
              )}

              <p className={`t-body ${styles.body}`}>{message.body}</p>
            </li>
          );
        })}
      </ol>
      <div ref={end} />

      <p className="visually-hidden" role="status" aria-live="polite">{liveNote}</p>

      {conversation.status === 'closed' ? (
        <p className={`t-spec ${styles.closed}`}>
          This conversation is closed. <Link href="/shoes" className={styles.link}>Start a new enquiry</Link>.
        </p>
      ) : (
        <form className={styles.composer} onSubmit={send}>
          <label htmlFor="thread-reply" className="t-label">
            {you === 'business' ? `Reply to ${counterpartName}` : `Reply to ${brand}`}
          </label>
          <textarea
            id="thread-reply"
            className="textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              you === 'business'
                ? 'Confirm stock, suggest a size, give a date.'
                : 'Ask about fit, a different width, or when a size returns.'
            }
            rows={3}
          />
          {error && <p className="field-error" role="alert">{error}</p>}
          <div className={styles.composerFoot}>
            <p className="t-spec c-secondary">
              {you === 'customer'
                ? `${brand} is notified on WhatsApp and email. Replies appear here.`
                : 'The customer is notified on WhatsApp and email.'}
            </p>
            <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
              {sending ? 'Sending' : 'Send'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function CartCard({ lines }: { lines: EnquiryLine[] }) {
  const total = lines.reduce((sum, l) => sum + l.price * l.pairs, 0);
  const currency = lines[0]?.currency ?? 'GBP';
  return (
    <div className={styles.cart}>
      <p className="t-label">Cart sent</p>
      <ul className={styles.cartLines}>
        {lines.map((l, i) => (
          <li key={`${l.sku}-${i}`} className={styles.cartLine}>
            <span>
              <Link href={`/products/${l.slug}`} className={styles.cartLink}>{l.style_name}</Link>
              <span className="c-secondary">
                {' '}— {l.color_name}
                {l.size_uk ? `, UK ${l.size_uk}` : ', size to confirm'}
                {l.width ? ` ${l.width}` : ''}
                {l.pairs > 1 ? ` × ${l.pairs}` : ''}
              </span>
            </span>
            <span className={styles.cartPrice}>{money(l.price * l.pairs, l.currency)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.cartTotal}>
        <span className="t-label">Indicative total</span>
        <span className={styles.cartPrice}>{money(total, currency)}</span>
      </p>
    </div>
  );
}
