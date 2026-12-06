'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import styles from './AccountForm.module.css';

export function AccountForm({
  initial,
}: { initial: { name: string; email: string; size_uk: string; width: string } }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');

  function field(key: keyof typeof form) {
    return {
      value: form[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm({ ...form, [key]: e.target.value });
        setState('idle');
      },
    };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState('saving');
    const res = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (json.ok) { setState('saved'); router.refresh(); }
    else { setState('error'); setError(json.error ?? 'Could not save.'); }
  }

  async function signOut() {
    await fetch('/api/auth/sign-out', { method: 'POST' });
    router.replace('/');
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={save}>
      <div className="field">
        <label htmlFor="acct-name" className="t-spec">Name</label>
        <input id="acct-name" className="input" autoComplete="name" {...field('name')} />
      </div>

      <div className="field">
        <label htmlFor="acct-email" className="t-spec">Email</label>
        <input id="acct-email" className="input" type="email" autoComplete="email" {...field('email')} />
        <p className="t-spec c-secondary">Used only to send you a copy of your enquiries.</p>
      </div>

      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="acct-size" className="t-spec">Usual size — UK</label>
          <input id="acct-size" className="input" inputMode="decimal" placeholder="9" {...field('size_uk')} />
        </div>
        <div className="field">
          <label htmlFor="acct-width" className="t-spec">Width</label>
          <select id="acct-width" className="select" {...field('width')}>
            <option value="">Not sure</option>
            <option value="D">D — narrow</option>
            <option value="E">E — standard</option>
            <option value="F">F — wide</option>
            <option value="G">G — extra wide</option>
          </select>
        </div>
      </div>

      {state === 'error' && <p className="field-error" role="alert">{error}</p>}

      <div className={styles.actions}>
        <button type="submit" className="btn btn-primary" disabled={state === 'saving'}>
          {state === 'saving' ? 'Saving' : state === 'saved' ? 'Saved' : 'Save details'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={signOut}>Sign out</button>
      </div>
      <p className="t-spec c-secondary" role="status">
        {state === 'saved' ? 'Your details are saved and will pre-fill your next enquiry.' : ''}
      </p>
    </form>
  );
}
