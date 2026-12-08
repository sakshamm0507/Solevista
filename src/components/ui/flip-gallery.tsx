'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './flip-gallery.module.css';

gsap.registerPlugin(Flip, useGSAP);

export type FlipItem = { src: string; alt: string; title: string; note?: string };

type Props = {
  items: FlipItem[];
  /** Seconds each picture stays before advancing. 0 turns autoplay off. */
  interval?: number;
  /** Swap duration in seconds. */
  duration?: number;
  className?: string;
};

const RING = 2 * Math.PI * 15;

/** Images stay mounted in one layer while GSAP Flip moves them between viewer and thumbnail slots. */
export function FlipGallery({ items, interval = 4.5, duration = 0.9, className = '' }: Props) {
  const root = useRef<HTMLElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const count = items.length;
  const [view, setView] = useState({ active: 0, slots: items.map((_, i) => i).slice(1) });
  const [label, setLabel] = useState(0);
  const words = useRef<gsap.core.Timeline | null>(null);
  const placed = useRef(view);
  const { active, slots } = view;

  const placeOf = (i: number, v: typeof view) =>
    root.current!.querySelector<HTMLElement>(i === v.active ? '[data-viewer]' : `[data-slot="${v.slots.indexOf(i)}"]`)!;
  const frames = () => gsap.utils.toArray<HTMLElement>('[data-frame]', root.current);

  const settle = useCallback(() => {
    if (!root.current) return;
    frames().forEach((frame, i) => Flip.fit(frame, placeOf(i, placed.current), { scale: false }));
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    settle();
    const observer = new ResizeObserver(settle);
    observer.observe(element);
    return () => observer.disconnect();
  }, [settle]);

  const show = useCallback((target: number) => {
    if (count < 2 || busy.current) return;
    const to = ((target % count) + count) % count;
    if (to === active) return;
    setView((current) => ({
      active: to,
      slots: current.slots.map((slot) => slot === to ? current.active : slot),
    }));
  }, [active, count]);

  useEffect(() => {
    if (!root.current || placed.current.active === view.active) return;
    const from = placed.current.active;
    placed.current = view;
    const pictures = frames();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      queueMicrotask(() => setLabel(view.active));
      settle();
      return;
    }

    busy.current = true;
    gsap.set(pictures[view.active], { zIndex: 3 });
    gsap.set(pictures[from], { zIndex: 2 });
    Flip.fit(pictures[from], placeOf(from, view), { scale: false, duration, ease: 'power3.inOut' });
    Flip.fit(pictures[view.active], placeOf(view.active, view), {
      scale: false,
      duration,
      ease: 'power3.inOut',
      onComplete: () => {
        busy.current = false;
        gsap.set(pictures, { zIndex: 1 });
      },
    });

    const lines = caption.current ? Array.from(caption.current.children) : [];
    words.current?.kill();
    words.current = gsap.timeline()
      .to(lines, { yPercent: -50, opacity: 0, duration: 0.25, ease: 'power2.in', stagger: 0.03 })
      .add(() => setLabel(view.active))
      .fromTo(lines, { yPercent: 60, opacity: 0 }, {
        yPercent: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.06,
        immediateRender: false,
      }, '+=0.15');
  }, [view, duration, settle]);

  const timer = useRef<gsap.core.Tween | null>(null);
  const paused = useRef({ hover: false, away: false });
  const started = useRef(false);

  useGSAP(() => {
    if (!ring.current) return;
    if (!interval || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(ring.current, { strokeDashoffset: RING });
      return;
    }
    timer.current = gsap.fromTo(ring.current, { strokeDashoffset: RING }, {
      strokeDashoffset: 0,
      duration: interval,
      ease: 'none',
      delay: started.current ? duration * 0.6 : 0,
      onComplete: () => show(active + 1),
    });
    started.current = true;
    if (paused.current.hover || paused.current.away) timer.current.pause();
    return () => timer.current?.kill();
  }, { dependencies: [active, interval, count, show], revertOnUpdate: true });

  const hold = () => {
    if (paused.current.hover || paused.current.away) timer.current?.pause();
    else timer.current?.resume();
  };

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      paused.current.away = !entry.isIntersecting;
      hold();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const nudge = (slot: number, on: boolean) => {
    const picture = frames()[slots[slot]]?.firstElementChild;
    if (picture) gsap.to(picture, { scale: on ? 1.06 : 1, duration: 0.7, ease: 'power3.out' });
  };

  const item = items[label];
  const pad = (value: number) => String(value).padStart(2, '0');
  if (!item) return null;

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Product gallery"
      onPointerEnter={() => { paused.current.hover = true; hold(); }}
      onPointerLeave={() => { paused.current.hover = false; hold(); }}
      onFocus={() => { paused.current.hover = true; hold(); }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        paused.current.hover = false;
        hold();
      }}
      className={`${styles.gallery} ${className}`}
    >
      <div data-viewer className={styles.viewer}>
        <div className={styles.overlay}>
          <div ref={caption} className={styles.caption}>
            <p className={styles.title}>{item.title}</p>
            {item.note && <p className={styles.note}>{item.note}</p>}
          </div>
          {count > 1 && (
            <div className={styles.controls}>
              <button type="button" onClick={() => show(active - 1)} aria-label="Previous image">Prev</button>
              <div className={styles.counter}>
                <svg viewBox="0 0 36 36" aria-hidden="true">
                  <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
                  <circle ref={ring} cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} />
                </svg>
                <span aria-hidden="true">{pad(active + 1)}</span>
              </div>
              <button type="button" onClick={() => show(active + 1)} aria-label="Next image">Next</button>
            </div>
          )}
        </div>
      </div>

      {count > 1 && (
        <ul className={styles.thumbnails} style={{ ['--thumbnail-count' as string]: slots.length }} aria-label="Gallery thumbnails">
          {slots.map((i, slot) => (
            <li key={slot}>
              <button
                type="button"
                data-slot={slot}
                onClick={() => show(i)}
                onPointerEnter={() => nudge(slot, true)}
                onPointerLeave={() => nudge(slot, false)}
                aria-label={`Show ${items[i].title}`}
                className={styles.thumbnail}
              />
            </li>
          ))}
        </ul>
      )}

      <div aria-hidden="true" className={styles.pictureLayer}>
        {items.map((picture, i) => (
          <div key={`${picture.src}-${i}`} data-frame className={styles.frame}>
            {/* eslint-disable-next-line @next/next/no-img-element -- GSAP Flip keeps these images mounted and moves their frames. */}
            <img src={picture.src} alt="" />
          </div>
        ))}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {items[active].title}, {active + 1} of {count}. {items[active].alt}
      </p>
    </section>
  );
}

export default FlipGallery;
