/* eslint-disable @next/next/no-html-link-for-pages -- GitHub Pages serves this
   file at any unknown URL, outside the app's router and locale layout, so its
   links are plain full-page loads. */
import './globals.css';
import type { Metadata } from 'next';

/**
 * The one 404 for the whole static export. It renders outside every layout,
 * so it has no locale, no next-intl and no next/font: both languages sit on
 * one page and the type falls back to system faces. It must return a full
 * <html> document.
 */
export const metadata: Metadata = {
  title: 'Page not found · Halaman tidak ditemukan — AFM Studio',
  robots: { index: false, follow: true },
};

const SERIF = '[font-family:Georgia,"Times_New_Roman",serif]';

export default function GlobalNotFound() {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="[font-family:system-ui,-apple-system,'Segoe_UI',sans-serif]">
        <main className="mx-auto flex min-h-dvh max-w-doc flex-col justify-center px-gutter py-section">
          <p className="mb-6 text-meta text-text-subtle [font-family:ui-monospace,monospace]">404</p>

          <h1 className={`mb-4 text-h1 font-normal text-cream ${SERIF}`}>Page not found</h1>
          <p className="mb-10 max-w-prose text-lead text-text-muted">
            There’s no page at this address. The work and the lab are one click away.
          </p>

          <div lang="id" className="mb-12 border-t border-line pt-8">
            <p className={`mb-3 text-h3 font-normal text-cream ${SERIF}`}>Halaman tidak ditemukan</p>
            <p className="max-w-prose text-body text-text-muted">
              Tidak ada halaman di alamat ini. Karya dan lab tinggal satu klik.
            </p>
          </div>

          <nav aria-label="Pages · Halaman" className="flex flex-wrap gap-3">
            <a
              href="/en/"
              className="inline-flex min-h-touch items-center rounded-control bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
            >
              Home
            </a>
            <a
              href="/id/"
              lang="id"
              className="inline-flex min-h-touch items-center rounded-control border border-edge px-5 text-sm text-cream transition-colors hover:border-edge-strong"
            >
              Beranda
            </a>
            <a
              href="/en/work/"
              className="inline-flex min-h-touch items-center px-3 text-sm text-text-muted transition-colors hover:text-cream"
            >
              Government work
            </a>
            <a
              href="/en/lab/"
              className="inline-flex min-h-touch items-center px-3 text-sm text-text-muted transition-colors hover:text-cream"
            >
              Lab
            </a>
          </nav>
        </main>
      </body>
    </html>
  );
}
