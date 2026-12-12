'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import BrandMark from './BrandMark';
import { buttonClasses } from './ui/Button';
import { textLinkClasses } from './ui/TextLink';

type Loc = 'en' | 'id';

const COPY = {
  en: {
    title: 'This page isn’t here.',
    guess: (link: ReactNode) => <>Did you mean {link}?</>,
    search: (q: string) => `Search the lab for “${q}”`,
    nav: 'Pages',
  },
  id: {
    title: 'Halaman ini tidak ada.',
    guess: (link: ReactNode) => <>Mungkin maksud Anda {link}?</>,
    search: (q: string) => `Cari “${q}” di lab`,
    nav: 'Halaman',
  },
} as const;

const PAGES: { path: string; en: string; id: string }[] = [
  { path: '', en: 'Home', id: 'Beranda' },
  { path: 'work/', en: 'Work', id: 'Karya' },
  { path: 'lab/', en: 'Lab', id: 'Lab' },
  { path: 'cv/', en: 'CV', id: 'CV' },
  { path: 'contact/', en: 'Contact', id: 'Kontak' },
];

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

const noop = () => () => {};

/**
 * The 404 body. The prerendered HTML is the English version (server
 * snapshot); in the browser it re-renders for the URL it was served at.
 */
export default function NotFoundContent({ titles }: { titles: Record<string, string> }) {
  const pathname = useSyncExternalStore(noop, () => window.location.pathname, () => '/en/');
  const loc: Loc = pathname.startsWith('/id/') ? 'id' : 'en';
  const other: Loc = loc === 'en' ? 'id' : 'en';

  useEffect(() => {
    document.documentElement.lang = loc;
  }, [loc]);

  let segment = '';
  try {
    segment = decodeURIComponent(pathname.split('/').filter(Boolean).pop() ?? '').toLowerCase();
  } catch {
    segment = '';
  }
  segment = segment.replace(/\.html?$/, '');
  const meaningful = segment !== '' && segment !== 'en' && segment !== 'id' && segment !== '404';

  let guess: string | null = null;
  if (meaningful) {
    let best = 4;
    for (const slug of Object.keys(titles)) {
      const d = levenshtein(segment, slug);
      if (d < best) {
        best = d;
        guess = slug;
      }
    }
  }
  const q = segment.replace(/[-_]+/g, ' ').trim();

  return (
    <main className="mx-auto w-full max-w-page px-gutter pb-section pt-12">
      <BrandMark register className="size-14" />

      <h1 className="mt-10 flex max-w-[22ch] flex-col gap-3 font-heading">
        <span lang={loc} className="text-display text-ink">
          {COPY[loc].title}
        </span>
        <span lang={other} className="text-h3 text-muted">
          {COPY[other].title}
        </span>
      </h1>

      {guess && (
        <p className="mt-8 text-lead text-prose">
          {COPY[loc].guess(
            <a href={`/${loc}/work/${guess}/`} className={textLinkClasses()}>
              {titles[guess]}
            </a>
          )}
        </p>
      )}

      <nav aria-label={COPY[loc].nav} className="mt-10 flex flex-wrap items-center gap-x-2 gap-y-3">
        {PAGES.map((p, i) => (
          <a
            key={p.path}
            href={`/${loc}/${p.path}`}
            className={i === 0 ? buttonClasses() : buttonClasses({ variant: 'quiet' })}
          >
            {p[loc]}
          </a>
        ))}
      </nav>

      {meaningful && q && (
        <p className="mt-6 text-body">
          <a href={`/${loc}/lab/?q=${encodeURIComponent(q)}`} className={textLinkClasses()}>
            {COPY[loc].search(q)}
          </a>
        </p>
      )}
    </main>
  );
}
