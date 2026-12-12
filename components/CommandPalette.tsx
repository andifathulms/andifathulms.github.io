'use client';

import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { CONTACT } from '@/lib/site';
import { cx } from '@/lib/cx';
import type { SearchEntry } from '@/lib/search-index';
import StatusMark from './StatusMark';
import TrackMark from './TrackMark';
import { buttonClasses } from './ui/Button';
import { SearchIcon } from './ui/icons';
import type { ContactLinks } from './Header';

type Group = 'actions' | 'gov' | 'lab' | 'results' | 'pages';
type Item =
  | { kind: 'action'; key: string; group: 'actions'; label: string; terms: string }
  | { kind: 'page'; key: string; group: 'pages'; label: string; href: string }
  | { kind: 'project'; key: string; group: 'gov' | 'lab' | 'results'; entry: SearchEntry };

const MAX_RESULTS = 12;
const LAB_PICKS = 6;
// Navigations from the palette start from the keyboard: no exit fade.
const INSTANT = { transitionTypes: ['instant'] };

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function startsWord(text: string, term: string): boolean {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}`, 'iu').test(text);
}

/** Title before tagline; the start of a word before the middle of one. */
function rank(e: SearchEntry, term: string): number {
  if (startsWord(e.title, term)) return 0;
  if (e.title.toLowerCase().includes(term)) return 1;
  if (startsWord(e.tagline, term) || startsWord(e.terms, term)) return 2;
  return 3;
}

function highlight(text: string, terms: string[]): ReactNode {
  if (terms.length === 0) return text;
  const re = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'giu');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-transparent text-inherit underline decoration-2 underline-offset-[0.2em]">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function ProjectIcon({ entry }: { entry: SearchEntry }) {
  if (entry.icon) {
    return <Image src={entry.icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded-control" />;
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center bg-band font-heading text-[0.9375rem] leading-none text-band-text"
    >
      {entry.title.charAt(0)}
    </span>
  );
}

/**
 * ⌘K / Ctrl K: search every project and page, and the four things a
 * recruiter comes for. A native <dialog> opened with showModal(), so focus
 * containment, Escape and the inert page come from the browser.
 */
export default function CommandPalette({
  projectCount,
  pages,
  links,
}: {
  projectCount: number;
  pages: { href: string; label: string }[];
  links: ContactLinks;
}) {
  const t = useTranslations('palette');
  const tn = useTranslations('nav');
  const ta = useTranslations('a11y');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const requested = useRef(false);
  // Platform only affects the hint label; the shortcut accepts both keys.
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => true
  );

  // The index is a static file per locale, fetched on first hover, focus or open.
  const loadIndex = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    setLoading(true);
    fetch(`/${locale}/search-index.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: SearchEntry[]) => setEntries(data))
      .catch(() => {
        requested.current = false;
      })
      .finally(() => setLoading(false));
  }, [locale]);

  const open = useCallback(
    (viaKeyboard: boolean) => {
      const d = dialog.current;
      if (!d) return;
      loadIndex();
      setQuery('');
      setActive(0);
      // data-instant switches the pop transition off (globals.css). Set on the
      // element directly so it is in place before showModal() paints.
      if (viaKeyboard) d.dataset.instant = '';
      else delete d.dataset.instant;
      d.showModal();
      input.current?.focus();
    },
    [loadIndex]
  );

  const close = useCallback((instant = false) => {
    const d = dialog.current;
    if (!d?.open) return;
    if (instant) d.dataset.instant = '';
    else delete d.dataset.instant;
    d.close();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.current?.open) close(true);
        else open(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const navigate = useCallback(
    (href: string) => {
      close(true);
      router.push(href, INSTANT);
    },
    [close, router]
  );

  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;
  const otherLanguage = ta(other === 'id' ? 'language_id' : 'language_en');

  // Data only: what each action does lives in runAction (an event handler),
  // so nothing that touches the dialog ref is read during render.
  const actions = useMemo<Item[]>(
    () => [
      {
        kind: 'action',
        key: 'a-cv',
        group: 'actions',
        label: tn('view_cv'),
        terms: `cv resume ${tn('view_cv')}`.toLowerCase(),
      },
      {
        kind: 'action',
        key: 'a-email',
        group: 'actions',
        label: t('copy_email'),
        terms: `email mail contact ${t('copy_email')} ${CONTACT.email}`.toLowerCase(),
      },
      {
        kind: 'action',
        key: 'a-wa',
        group: 'actions',
        label: tn('whatsapp'),
        terms: `whatsapp wa chat ${tn('whatsapp')}`.toLowerCase(),
      },
      {
        kind: 'action',
        key: 'a-locale',
        group: 'actions',
        label: ta('switch_to', { language: otherLanguage }),
        terms: `language bahasa english indonesia ${otherLanguage}`.toLowerCase(),
      },
    ],
    [t, tn, ta, otherLanguage]
  );

  const runAction = (key: string) => {
    if (key === 'a-cv') {
      navigate('/cv');
    } else if (key === 'a-email') {
      navigator.clipboard
        .writeText(CONTACT.email)
        .then(() => setAnnounce(t('copied')))
        .catch(() => setAnnounce(CONTACT.email));
      close(true);
    } else if (key === 'a-wa') {
      close(true);
      window.location.href = links.whatsapp;
    } else if (key === 'a-locale') {
      close(true);
      router.replace(pathname, { locale: other, ...INSTANT });
    }
  };

  const terms = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const trimmed = query.trim();

  const { items, noResults } = useMemo(() => {
    const list = entries ?? [];
    const pageItems: Item[] = pages
      .filter((p) => terms.every((term) => p.label.toLowerCase().includes(term)))
      .map((p): Item => ({ kind: 'page', key: `p-${p.href}`, group: 'pages', label: p.label, href: p.href }));

    if (terms.length === 0) {
      const gov = list
        .filter((e) => e.track === 'government')
        .map((e): Item => ({ kind: 'project', key: `g-${e.slug}`, group: 'gov', entry: e }));
      const lab = list
        .filter((e) => e.track === 'lab' && e.selectedRank !== null)
        .sort((a, b) => (a.selectedRank ?? 0) - (b.selectedRank ?? 0))
        .slice(0, LAB_PICKS)
        .map((e): Item => ({ kind: 'project', key: `l-${e.slug}`, group: 'lab', entry: e }));
      return { items: [...actions, ...gov, ...lab, ...pageItems], noResults: false };
    }

    const actionItems = actions.filter(
      (a) => a.kind === 'action' && terms.every((term) => a.terms.includes(term))
    );
    const results = list
      .filter((e) => {
        const haystack = `${e.title} ${e.tagline} ${e.terms}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      })
      .map((e) => ({ e, score: terms.reduce((sum, term) => sum + rank(e, term), 0) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, MAX_RESULTS)
      .map(({ e }): Item => ({ kind: 'project', key: `r-${e.slug}`, group: 'results', entry: e }));
    // "Nothing matches" only when nothing at all does: an action or page
    // that matches ("cv" → View CV) is a match.
    const empty = results.length === 0 && actionItems.length === 0 && pageItems.length === 0 && entries !== null;
    const browse: Item[] = empty
      ? [{ kind: 'page', key: 'p-browse', group: 'pages', label: t('browse_lab'), href: `/lab?q=${encodeURIComponent(trimmed)}` }]
      : [];
    return { items: [...actionItems, ...results, ...browse, ...pageItems], noResults: empty };
  }, [entries, pages, terms, actions, t, trimmed]);

  const activate = (item: Item) => {
    if (item.kind === 'action') runAction(item.key);
    else if (item.kind === 'page') navigate(item.href);
    else navigate(`/work/${item.entry.slug}`);
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      activate(items[active]);
    }
  };

  useEffect(() => {
    document.getElementById(`palette-item-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    if (!announce) return;
    const id = window.setTimeout(() => setAnnounce(''), 2500);
    return () => window.clearTimeout(id);
  }, [announce]);

  const groupLabel: Record<Group, string> = {
    actions: t('quick_actions'),
    gov: t('gov'),
    lab: t('lab_picks'),
    results: t('projects'),
    pages: t('pages'),
  };

  return (
    <>
      <button
        type="button"
        onClick={() => open(false)}
        onMouseEnter={loadIndex}
        onFocus={loadIndex}
        aria-label={t('open')}
        aria-haspopup="dialog"
        className="inline-flex size-11 items-center justify-center gap-2 rounded-control text-ink transition-colors hover:bg-sunk nav:size-auto nav:min-h-touch nav:min-w-touch nav:border nav:border-line-strong nav:px-2.5 nav:text-muted nav:hover:border-ink nav:hover:bg-transparent nav:hover:text-ink"
      >
        <SearchIcon className="size-[1.125rem] shrink-0" />
        <span className="hidden text-small search:inline">{tn('search')}</span>
        <kbd className="hidden search:pointer-fine:inline">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label={t('open')}
        onCancel={() => {
          // Escape: keyboard, so instant.
          if (dialog.current) dialog.current.dataset.instant = '';
        }}
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself.
          if (e.target === dialog.current) close(false);
        }}
        className="pop w-[min(40rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-dialog border border-line bg-sheet p-0 text-ink max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:rounded-none max-sm:border-0 max-sm:open:flex max-sm:open:flex-col"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink">
          <SearchIcon className="size-4 shrink-0 text-subtle" />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-autocomplete="list"
            aria-activedescendant={items[active] ? `palette-item-${active}` : undefined}
            aria-label={t('open')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={t('placeholder_v2', { count: projectCount })}
            autoComplete="off"
            spellCheck={false}
            // The wrapper row carries the visible focus (focus-within above).
            className="h-14 w-full bg-transparent text-ui text-ink placeholder:text-subtle focus:outline-none"
          />
          <button
            type="button"
            onClick={() => close(false)}
            className={cx(buttonClasses({ variant: 'quiet', size: 'sm' }), 'shrink-0 sm:hidden')}
          >
            {t('close')}
          </button>
        </div>

        <ul
          id="palette-list"
          role="listbox"
          aria-label={t('open')}
          className="max-h-[55vh] overflow-y-auto p-2 max-sm:max-h-none max-sm:flex-1"
        >
          {loading && entries === null && (
            <li role="presentation" className="px-3 py-2.5 text-small text-muted">
              {t('loading')}
            </li>
          )}
          {noResults && (
            <li role="presentation">
              <p className="flex items-start gap-2 px-3 pb-4 pt-5 text-body text-ink">
                <SearchIcon className="mt-1 size-4 shrink-0" />
                {t('no_results_v2', { q: trimmed })}
              </p>
              <div aria-hidden="true" className="relative h-12 overflow-hidden text-ink">
                <span className="pattern-folio inset-0 opacity-6 [--tile:6rem]" />
              </div>
            </li>
          )}
          {items.map((item, i) => {
            const header = i === 0 || item.group !== items[i - 1].group;
            return (
              <li key={item.key} role="presentation">
                {header && <p className="px-3 pb-1.5 pt-3 text-label text-subtle">{groupLabel[item.group]}</p>}
                <div
                  id={`palette-item-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => activate(item)}
                  className="flex min-h-touch cursor-pointer items-center gap-3 rounded-control px-3 py-2 aria-selected:bg-sunk"
                >
                  {item.kind === 'project' ? (
                    <>
                      <ProjectIcon entry={item.entry} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-body leading-snug text-ink">{highlight(item.entry.title, terms)}</span>
                        <span className="block truncate text-small text-muted">{item.entry.tagline}</span>
                      </span>
                      {item.group === 'gov' ? (
                        <StatusMark
                          status={item.entry.status}
                          label={item.entry.statusLabel}
                          className="shrink-0 max-sm:hidden"
                        />
                      ) : (
                        <span className="flex shrink-0 items-center gap-2 text-label text-subtle max-sm:hidden">
                          <TrackMark track={item.entry.track} />
                          {item.entry.track === 'government' ? tn('work') : tn('lab')} · {item.entry.year}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true" className="size-7 shrink-0" />
                      <span className="flex-1 text-body text-ink">{item.label}</span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <p className="border-t border-line px-4 py-2.5 text-label text-subtle max-sm:hidden pointer-coarse:hidden">
          {t('hint')}
        </p>
      </dialog>

      <p role="status" className="sr-only">
        {announce}
      </p>
    </>
  );
}
