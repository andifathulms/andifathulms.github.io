'use client';

import { useEffect } from 'react';

/**
 * Opens "Under the hood" when the URL points at it (or at anything inside
 * it), and expands every details[data-print-open] while printing so the
 * engineer's notes reach paper. Renders nothing.
 */
export default function HoodOpener({ id }: { id: string }) {
  useEffect(() => {
    const details = document.getElementById(id) as HTMLDetailsElement | null;
    if (!details) return;

    const openForHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      const target = document.getElementById(hash);
      if (target && (target === details || details.contains(target)) && !details.open) {
        details.open = true;
        target.scrollIntoView();
      }
    };
    openForHash();
    window.addEventListener('hashchange', openForHash);

    let reopened: HTMLDetailsElement[] = [];
    const beforePrint = () => {
      reopened = Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-print-open]:not([open])'));
      for (const d of reopened) d.open = true;
    };
    const afterPrint = () => {
      for (const d of reopened) d.open = false;
      reopened = [];
    };
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('hashchange', openForHash);
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, [id]);

  return null;
}
