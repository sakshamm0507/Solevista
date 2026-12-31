'use client';

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import type { EnquiryLine } from '@/lib/enquiry-message.ts';

/* Replaces the cart. Same mechanics — a list you build across the catalog —
   but it terminates in a message rather than a payment. */

const STORAGE_KEY = 'sv_enquiry_v1';

export function lineKey(l: Pick<EnquiryLine, 'sku' | 'size_uk' | 'color_name'>): string {
  return `${l.sku}|${l.size_uk ?? '-'}|${l.color_name ?? '-'}`;
}

interface ToastState { id: number; message: string; action?: { label: string; href: string } }

export interface Account { id: string; name: string | null; phone: string; email: string | null }

interface Ctx {
  lines: EnquiryLine[];
  count: number;
  ready: boolean;
  open: boolean;
  toast: ToastState | null;
  /** undefined while the first check is in flight, null when signed out. */
  account: Account | null | undefined;
  refreshAccount: () => Promise<void>;
  add: (line: EnquiryLine) => void;
  remove: (key: string) => void;
  setPairs: (key: string, pairs: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  notify: (message: string, action?: ToastState['action']) => void;
  dismissToast: () => void;
}

const EnquiryContext = createContext<Ctx | null>(null);

export function useEnquiry(): Ctx {
  const ctx = useContext(EnquiryContext);
  if (!ctx) throw new Error('useEnquiry must be used inside EnquiryProvider');
  return ctx;
}

export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<EnquiryLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const restored = JSON.parse(raw) as EnquiryLine[];
        const bySize = new Map<string, EnquiryLine>();
        for (const line of restored) {
          const clean = { ...line, width: null };
          const key = lineKey(clean);
          const previous = bySize.get(key);
          bySize.set(key, previous ? { ...clean, pairs: previous.pairs + clean.pairs } : clean);
        }
        setLines([...bySize.values()]);
      }
    } catch { /* corrupt payload — start empty */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)); } catch { /* quota */ }
  }, [lines, ready]);

  /* One account check for the whole app, shared by the cart and every product
     panel, instead of a fetch per component. */
  const refreshAccount = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const json = (await res.json()) as { user?: Account | null };
      setAccount(json.user ?? null);
    } catch {
      setAccount(null);
    }
  }, []);

  useEffect(() => { void refreshAccount(); }, [refreshAccount]);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const notify = useCallback((message: string, action?: ToastState['action']) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, action });
    toastTimer.current = setTimeout(() => setToast(null), 5200);
  }, []);

  const add = useCallback((line: EnquiryLine) => {
    setLines((prev) => {
      const key = lineKey(line);
      const found = prev.find((l) => lineKey(l) === key);
      if (found) return prev.map((l) => (lineKey(l) === key ? { ...l, pairs: l.pairs + line.pairs } : l));
      return [...prev, line];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => lineKey(l) !== key));
  }, []);

  const setPairs = useCallback((key: string, pairs: number) => {
    setLines((prev) =>
      prev.flatMap((l) => (lineKey(l) !== key ? [l] : pairs <= 0 ? [] : [{ ...l, pairs }])),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  // Escape closes the drawer; body scroll locks while it is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const value = useMemo<Ctx>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.pairs, 0),
      ready, open, toast, account, refreshAccount,
      add, remove, setPairs, clear, setOpen, notify, dismissToast,
    }),
    [lines, ready, open, toast, account, refreshAccount, add, remove, setPairs, clear, notify, dismissToast],
  );

  return <EnquiryContext.Provider value={value}>{children}</EnquiryContext.Provider>;
}
