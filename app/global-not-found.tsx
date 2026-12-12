/* eslint-disable @next/next/no-html-link-for-pages -- GitHub Pages serves this
   file at any unknown URL, outside the app's router and locale layout, so its
   links are plain full-page loads. */
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { sans, serif, serifFallback } from './fonts';
import NotFoundContent from '@/components/NotFoundContent';
import { getAllProjects } from '@/lib/content';

/**
 * The one 404 for the whole static export (out/404.html), served by GitHub
 * Pages for every unknown URL in both languages. It renders outside every
 * layout: no next-intl, literal strings. Must return a full <html> document.
 */
export const metadata: Metadata = {
  title: 'Page not found · Halaman tidak ditemukan, AFM Studio',
  robots: { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#F3F3F0',
  colorScheme: 'light',
};

export default function GlobalNotFound() {
  // slug → title, for "Did you mean …?" (titles are the same in both languages).
  const titles = Object.fromEntries(getAllProjects('en').map((p) => [p.slug, p.title]));

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${serif.variable} ${sans.variable} ${serifFallback.variable}`}
      suppressHydrationWarning
    >
      <body>
        <div aria-hidden="true" className="relative h-24 overflow-hidden text-ink">
          <span className="pattern-folio inset-0 opacity-6 [--tile:12rem]" />
        </div>
        <NotFoundContent titles={titles} />
      </body>
    </html>
  );
}
