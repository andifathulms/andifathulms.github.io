'use client';

import { useEffect } from 'react';
import { INTRO_KEY } from '@/lib/intro';

/**
 * Once the first page of a tab has been up for 1.4s (longer than the
 * `register` animation: 290ms delay + 720ms), remember it for the session and
 * mark <html>, so client-side navigations and reloads in this tab start with
 * everything in place.
 */
export default function IntroGate() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {
        // Private mode or storage disabled: the intro may replay; harmless.
      }
      document.documentElement.dataset.intro = 'seen';
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
