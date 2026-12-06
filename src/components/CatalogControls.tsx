'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styles from './CatalogControls.module.css';

/* Components 09–12: filter bar (desktop, sticky), filter sheet (mobile bottom
   sheet, applies on close), sort control, and dismissible active chips. */

export interface FacetOption { value: string; label: string; count: number }
export interface FacetGroup { key: string; label: string; options: FacetOption[] }

interface Props {
  groups: FacetGroup[];
  sortOptions: { value: string; label: string }[];
  activeSort: string;
  resultCount: number;
  totalCount: number;
  basePath: string;
}

type Draft = Record<string, string[]>;

function readDraft(params: URLSearchParams, groups: FacetGroup[]): Draft {
  const draft: Draft = {};
  for (const g of groups) {
    const raw = params.get(g.key);
    draft[g.key] = raw ? raw.split(',').filter(Boolean) : [];
  }
  return draft;
}

export function CatalogControls({
  groups, sortOptions, activeSort, resultCount, totalCount, basePath,
}: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => readDraft(new URLSearchParams(params.toString()), groups));
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setDraft(readDraft(new URLSearchParams(params.toString()), groups));
  }, [params, groups]);

  const applied = useMemo(() => readDraft(new URLSearchParams(params.toString()), groups), [params, groups]);
  const activeCount = Object.values(applied).reduce((n, v) => n + v.length, 0);

  const push = useCallback(
    (next: Draft, extra?: Record<string, string | null>) => {
      const sp = new URLSearchParams(params.toString());
      for (const g of groups) {
        const values = next[g.key] ?? [];
        if (values.length) sp.set(g.key, values.join(','));
        else sp.delete(g.key);
      }
      for (const [k, v] of Object.entries(extra ?? {})) {
        if (v === null) sp.delete(k);
        else sp.set(k, v);
      }
      sp.delete('show'); // a filter change resets pagination
      const qs = sp.toString();
      router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [params, groups, router, basePath],
  );

  function toggle(groupKey: string, value: string, immediate: boolean) {
    const current = draft[groupKey] ?? [];
    const next = {
      ...draft,
      [groupKey]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
    };
    setDraft(next);
    if (immediate) push(next);
  }

  function clearAll() {
    const cleared: Draft = Object.fromEntries(groups.map((g) => [g.key, []]));
    setDraft(cleared);
    push(cleared);
    setSheetOpen(false);
  }

  /* Mobile sheet applies on close — component 10. */
  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    push(draft);
    sheetTrigger.current?.focus();
  }, [draft, push]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeSheet(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [sheetOpen, closeSheet]);

  const chips = groups.flatMap((g) =>
    (applied[g.key] ?? []).map((value) => ({
      groupKey: g.key,
      value,
      label: g.options.find((o) => o.value === value)?.label ?? value,
    })),
  );

  return (
    <div className={styles.wrap}>
      <div className={styles.bar}>
        {/* Desktop: inline horizontal filter bar */}
        <div className={styles.groups}>
          {groups.map((group) => (
            <div key={group.key} className={styles.group}>
              <button
                type="button"
                className={styles.groupBtn}
                aria-expanded={openGroup === group.key}
                onClick={() => setOpenGroup(openGroup === group.key ? null : group.key)}
              >
                {group.label}
                {(applied[group.key]?.length ?? 0) > 0 && (
                  <span className={styles.groupCount}>{applied[group.key].length}</span>
                )}
                <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden="true" className={styles.caret}>
                  <path d="M0.5 0.5L4.5 4.5L8.5 0.5" stroke="currentColor" fill="none" strokeWidth="1" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        {/* Mobile: a single button into the bottom sheet */}
        <button
          ref={sheetTrigger}
          type="button"
          className={styles.sheetBtn}
          onClick={() => setSheetOpen(true)}
        >
          Filter{activeCount > 0 && ` (${activeCount})`}
        </button>

        <div className={styles.right}>
          <span className={`t-spec ${styles.count}`}>
            {resultCount} of {totalCount}
          </span>
          <SortControl options={sortOptions} value={activeSort} onChange={(v) => push(draft, { sort: v === 'featured' ? null : v })} />
        </div>
      </div>

      {/* Desktop reveal panel for the open group */}
      {openGroup && (
        <div className={styles.panel}>
          <fieldset className={styles.panelInner}>
            <legend className="visually-hidden">
              {groups.find((g) => g.key === openGroup)?.label}
            </legend>
            {groups.find((g) => g.key === openGroup)?.options.map((option) => {
              const on = (draft[openGroup] ?? []).includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  className={styles.option}
                  aria-pressed={on}
                  disabled={option.count === 0 && !on}
                  onClick={() => toggle(openGroup, option.value, true)}
                >
                  {option.label}
                  <span className={styles.optionCount}>{option.count}</span>
                </button>
              );
            })}
          </fieldset>
        </div>
      )}

      {/* Active filter chips — dismissible, --accent-wash */}
      {chips.length > 0 && (
        <ul className={styles.chips}>
          {chips.map((chip) => (
            <li key={`${chip.groupKey}-${chip.value}`}>
              <button
                type="button"
                className={styles.chip}
                onClick={() => toggle(chip.groupKey, chip.value, true)}
              >
                {chip.label}
                <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
                  <path d="M1 1 L8 8 M8 1 L1 8" stroke="currentColor" strokeWidth="1" fill="none" />
                </svg>
                <span className="visually-hidden">Remove filter</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.clear} onClick={clearAll}>Clear all</button>
          </li>
        </ul>
      )}

      {/* Filter changes announce the new result count — section 12 */}
      <p className="visually-hidden" role="status" aria-live="polite">
        {resultCount} {resultCount === 1 ? 'shoe' : 'shoes'} match.
      </p>

      {/* ── Mobile bottom sheet ─────────────────────────────────────────── */}
      <div
        className={`${styles.scrim} ${sheetOpen ? styles.scrimOn : ''}`}
        onClick={closeSheet}
        aria-hidden="true"
      />
      <div
        ref={sheetRef}
        className={`${styles.sheet} ${sheetOpen ? styles.sheetOpen : ''}`}
        role="dialog"
        aria-modal={sheetOpen || undefined}
        aria-label="Filters"
        inert={!sheetOpen ? true : undefined}
      >
        <div className={styles.sheetHead}>
          <h2 className="t-heading">Filter</h2>
          <button type="button" className={styles.sheetClose} onClick={closeSheet}>
            <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
              <path d="M1 1 L12 12 M12 1 L1 12" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
            <span className="visually-hidden">Apply and close</span>
          </button>
        </div>

        <div className={styles.sheetBody}>
          {groups.map((group) => (
            <fieldset key={group.key} className={styles.sheetGroup}>
              <legend className="t-label">{group.label}</legend>
              <div className={styles.sheetOptions}>
                {group.options.map((option) => {
                  const on = (draft[group.key] ?? []).includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={styles.option}
                      aria-pressed={on}
                      disabled={option.count === 0 && !on}
                      onClick={() => toggle(group.key, option.value, false)}
                    >
                      {option.label}
                      <span className={styles.optionCount}>{option.count}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className={styles.sheetFoot}>
          <button type="button" className="btn btn-secondary" onClick={clearAll}>Clear</button>
          <button type="button" className="btn btn-primary" onClick={closeSheet}>Show results</button>
        </div>
      </div>
    </div>
  );
}

/* Component 11 — native select on mobile, custom listbox on desktop. */
function SortControl({
  options, value, onChange,
}: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <label className={styles.nativeSort}>
        <span className="visually-hidden">Sort by</span>
        <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>

      <div className={styles.listbox} ref={ref}>
        <button
          type="button"
          className={styles.groupBtn}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="visually-hidden">Sort by: </span>
          {current.label}
          <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden="true" className={styles.caret}>
            <path d="M0.5 0.5L4.5 4.5L8.5 0.5" stroke="currentColor" fill="none" strokeWidth="1" />
          </svg>
        </button>
        {open && (
          <ul className={styles.listboxMenu} role="listbox" aria-label="Sort by">
            {options.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === value}>
                <button
                  type="button"
                  className={styles.listboxOption}
                  onClick={() => { onChange(o.value); setOpen(false); }}
                >
                  {o.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
