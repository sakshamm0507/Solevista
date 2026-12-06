'use client';

import { useState } from 'react';
import styles from './NewsletterCapture.module.css';

/* Inline in the footer. Never a popup — component 27. */
export function NewsletterCapture() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (json.ok) { setState('done'); setMessage('You are on the list.'); }
      else { setState('error'); setMessage(json.error ?? 'That did not work.'); }
    } catch {
      setState('error');
      setMessage('Network error. Try again.');
    }
  }

  if (state === 'done') {
    return <p className={styles.done} role="status">{message}</p>;
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <label htmlFor="newsletter-email" className={styles.label}>
        New styles and restocks, roughly monthly.
      </label>
      <div className={styles.row}>
        <input
          id="newsletter-email"
          type="email"
          required
          className={`input ${styles.input}`}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby={state === 'error' ? 'newsletter-error' : undefined}
          aria-invalid={state === 'error' || undefined}
        />
        <button type="submit" className="btn btn-secondary" disabled={state === 'sending'}>
          {state === 'sending' ? 'Sending' : 'Sign up'}
        </button>
      </div>
      {state === 'error' && (
        <p id="newsletter-error" className="field-error" role="alert">{message}</p>
      )}
    </form>
  );
}
