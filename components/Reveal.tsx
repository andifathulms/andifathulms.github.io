'use client';

/**
 * Reveal: the `develop` entrance for screenshots BELOW THE FOLD. Wrap exactly
 * one child (the image); the element itself is the plate frame and never
 * moves. Never for headings, paragraphs, numbers or buttons, and never for an
 * image that can be the LCP element.
 *
 * - The server HTML is the final state. Only elements whose top is below 88%
 *   of the viewport after hydration are armed, so nothing visible blinks out.
 * - One shared IntersectionObserver; no scroll listeners.
 * - Once per element per tab: `seen` lives in module scope, so navigating back
 *   to a page doesn't replay it.
 * - Reduced motion or no IntersectionObserver: never armed.
 * - Waits for the image to load, at most 600ms.
 * - React never renders data-reveal, so a re-render can't reset it.
 */

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

const seen = new Set<string>();
const ids = new Map<Element, string>();
let io: IntersectionObserver | null = null;

function show(el: HTMLElement) {
  const id = ids.get(el);
  if (id) seen.add(id);
  ids.delete(el);
  el.dataset.reveal = 'shown';
  // Drop the attribute once settled (900ms develop + margin), so nothing
  // keeps overriding the element's own transitions.
  window.setTimeout(() => {
    delete el.dataset.reveal;
  }, 1200);
}

function observer(): IntersectionObserver {
  if (io) return io;
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io?.unobserve(el);
        const img = el.querySelector('img');
        if (img && !img.complete) {
          const timer = window.setTimeout(() => show(el), 600);
          img.addEventListener(
            'load',
            () => {
              window.clearTimeout(timer);
              show(el);
            },
            { once: true }
          );
        } else {
          show(el);
        }
      }
    },
    // Fires when the element's top is 12% above the viewport's bottom edge.
    { rootMargin: '0px 0px -12% 0px', threshold: 0 }
  );
  return io;
}

export default function Reveal({
  id,
  className,
  style,
  children,
}: {
  /** Unique per page and stable across renders, e.g. `shot-lab-${slug}`. */
  id: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || seen.has(id)) return;
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Already on screen (or above it): stay put.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.88) return;

    el.dataset.reveal = 'armed';
    ids.set(el, id);
    const o = observer();
    o.observe(el);
    return () => {
      o.unobserve(el);
      ids.delete(el);
      delete el.dataset.reveal;
    };
  }, [id]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
