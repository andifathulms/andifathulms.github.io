import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader, Source_Serif_4 } from 'next/font/google';

/**
 * The site's fonts. Imported by app/[locale]/layout.tsx (and the 404 in
 * app/global-not-found.tsx). The variables are --nf-*, mapped in the @theme
 * block of app/globals.css to --font-heading / --font-sans / --font-mono.
 * Preload budget: 162.7 KiB per route (Newsreader 128.8 + Hanken 33.9),
 * ceiling 165 KiB. Don't add weights, axes or preloaded files.
 */

// Newsreader roman, variable, with the optical-size axis (no `weight`: a
// custom axis needs the variable file). globals.css declares "Newsreader
// Fallback Latin" (metric-matched, Latin range only) so glyphs Newsreader
// lacks reach Source Serif 4. See docs/redesign/01-foundations.md Task 2.
//
// Turbopack (the default builder in Next 16) ignores `adjustFontFallback:
// false` and still adds its own "Newsreader Fallback" face (Times, no
// unicode-range) to the variable, unless a `fallback` list is given: the list
// replaces it. So each serif call names the next family of its stack as its
// fallback, and the variable holds exactly that.
export const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--nf-serif',
  adjustFontFallback: false,
  fallback: ['Newsreader Fallback Latin'],
});

// Hanken Grotesk, variable: 400 / 500 / 600 come from one file.
export const sans = Hanken_Grotesk({
  subsets: ['latin'],
  style: ['normal'],
  display: 'swap',
  variable: '--nf-sans',
  fallback: ['Helvetica Neue', 'Arial', 'sans-serif'],
});

// Code in "Under the hood" only. Lazy.
export const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-mono',
  fallback: ['ui-monospace', 'Menlo', 'monospace'],
});

// Glyph fallback for Greek, ḥ, ẓ in hadith, physics and falak prose. Lazy:
// the browser fetches a subset file only when such a glyph is on the page.
export const serifFallback = Source_Serif_4({
  subsets: ['latin-ext', 'greek'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-fallback',
  adjustFontFallback: false,
  fallback: ['Iowan Old Style', 'Georgia'],
});
