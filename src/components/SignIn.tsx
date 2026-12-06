'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from './SignIn.module.css';

/* Phone + one-time code over WhatsApp.

   With WhatsApp Cloud API credentials set, the code is delivered as an approved
   authentication template. Without them the code is printed to the server
   console and — when OTP_DEV_ECHO=true — shown here, so login works before any
   Meta account exists. */

export function SignIn({
  redirectTo = '/account',
  onSignedIn,
  compact = false,
}: {
  redirectTo?: string;
  /** Provided when the form is embedded (the cart) — no navigation happens. */
  onSignedIn?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [display, setDisplay] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (step === 'code') codeInput.current?.focus(); }, [step]);

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const json = (await res.json()) as {
        ok: boolean; error?: string; devCode?: string; phone?: string; display?: string;
      };
      if (!json.ok) throw new Error(json.error ?? 'Could not send a code.');
      setDisplay(json.display ?? phone);
      setDevCode(json.devCode ?? null);
      setStep('code');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? 'That code did not work.');
      if (onSignedIn) { onSignedIn(); return; }
      router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ""}`}>
      {step === 'phone' ? (
        <form className={styles.form} onSubmit={requestCode}>
          <div className="field">
            <label htmlFor="signin-phone" className="t-spec">Mobile number</label>
            <input
              id="signin-phone"
              className="input"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              aria-describedby={compact ? undefined : "signin-help"}
            />
            {!compact && (
              <p id="signin-help" className="t-spec c-secondary">
                We send a six-digit code to this number on WhatsApp. That same number is the one
                your enquiry comes from, so we always know who we are talking to. No password,
                and we never call you.
              </p>
            )}
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Sending' : 'Send code on WhatsApp'}
          </button>
        </form>
      ) : (
        <form className={styles.form} onSubmit={verify}>
          <p className="t-body c-secondary">
            Code sent to <strong>{display}</strong>.{' '}
            <button type="button" className="btn-text" onClick={() => setStep('phone')}>
              Change number
            </button>
          </p>

          {devCode && (
            <p className={styles.devHint} role="status">
              Development mode — WhatsApp is not configured, so the code is{' '}
              <strong className={styles.devCode}>{devCode}</strong>. It is also printed in the
              server console. Set WHATSAPP_ACCESS_TOKEN to send it for real.
            </p>
          )}

          <div className="field">
            <label htmlFor="signin-code" className="t-spec">Six-digit code</label>
            <input
              ref={codeInput}
              id="signin-code"
              className={`input ${styles.code}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
            />
          </div>

          {error && <p className="field-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy || code.length < 6}>
            {busy ? 'Checking' : 'Sign in'}
          </button>
          <button type="button" className="btn btn-secondary btn-block" onClick={() => requestCode()} disabled={busy}>
            Send another code
          </button>
        </form>
      )}
    </div>
  );
}
