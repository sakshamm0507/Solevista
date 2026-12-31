'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, type ReactNode } from 'react';
import styles from './ParallaxImage.module.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Adapted from 21st.dev's Parallax Image pattern for Solevista's existing GSAP setup. */
export function ParallaxImage({
  children,
  className = '',
  intensity = 18,
}: {
  children: ReactNode;
  className?: string;
  /** Vertical travel in percent of the image layer; negative values reverse direction. */
  intensity?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!root.current || !layer.current) return;
    const media = gsap.matchMedia();

    media.add('(min-width: 651px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(layer.current, { yPercent: -intensity / 2 }, {
        yPercent: intensity / 2,
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => media.revert();
  }, { scope: root, dependencies: [intensity], revertOnUpdate: true });

  return (
    <div ref={root} className={`${styles.frame} ${className}`}>
      <div ref={layer} className={styles.layer}>{children}</div>
    </div>
  );
}
