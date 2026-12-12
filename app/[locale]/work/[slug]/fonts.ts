import { Newsreader } from 'next/font/google';

/**
 * Newsreader italic, case studies only: <em> in prose and the italic English
 * translation under Indonesian screenshot captions (.tr). Lazy; it adds no
 * preload to the route.
 */
export const serifItalic = Newsreader({
  subsets: ['latin'],
  weight: ['400'],
  style: ['italic'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-italic',
  adjustFontFallback: false,
  // Replaces Turbopack's automatic Times fallback (see app/fonts.ts), so
  // Greek and ḥ/ẓ still reach Source Serif 4.
  fallback: ['Newsreader Fallback Latin'],
});
