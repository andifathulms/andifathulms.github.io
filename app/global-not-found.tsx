import './globals.css';
import type { Metadata, Viewport } from 'next';
import { preload } from 'react-dom';
import './fonts.css';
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
  // Preload only the two Latin files the first screen paints with (app/fonts.css).
  preload('/fonts/newsreader-normal-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
  preload('/fonts/hanken-grotesk-normal-latin.woff2', { as: 'font', type: 'font/woff2', crossOrigin: '' });
  // slug → title, for "Did you mean …?" (titles are the same in both languages).
  const titles = Object.fromEntries(getAllProjects('en').map((p) => [p.slug, p.title]));

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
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
