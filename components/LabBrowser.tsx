'use client';

import {
  addTransitionType,
  startTransition,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import HoverPrefetchLink from './HoverPrefetchLink';
import LabCard, { REFLOW } from './LabCard';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import TrackMark from './TrackMark';
import { Button } from './ui/Button';
import { PlateFrame } from './ui/PlateFrame';
import { PROBLEM_SHAPES, isProblemShape, type ProblemShape } from '@/lib/shapes';
import { TOPICS, isTopicKey, topicBlurb, topicLabel, type TopicKey } from '@/lib/topics';
import type { CardDTO } from '@/lib/project';

type View = 'shelves' | 'list';
type Sort = 'newest' | 'az';
type Scope = 'lab' | 'all' | 'government';

interface Filters {
  topic: TopicKey | null;
  type: ProblemShape | null;
  sort: Sort;
  view: View;
  scope: Scope;
}

const DEFAULTS: Filters = { topic: null, type: null, sort: 'newest', view: 'shelves', scope: 'lab' };
const SHELF_SIZE = 4;

/** Reads today's and yesterday's /lab URLs (see the compatibility table in docs/redesign/05-work-and-lab.md). */
function parse(search: string): { filters: Filters; query: string; explicitView: boolean } {
  const p = new URLSearchParams(search);
  const topic = p.get('topic');
  const type = p.get('type') ?? (p.get('shape') ?? '').split(',').find(isProblemShape) ?? null;
  const scope = p.get('filter');
  return {
    query: p.get('q') ?? '',
    explicitView: p.has('view'),
    filters: {
      topic: topic && isTopicKey(topic) ? topic : null,
      type: type && isProblemShape(type) ? type : null,
      sort: p.get('sort') === 'az' ? 'az' : 'newest',
      view: p.get('view') === 'list' ? 'list' : 'shelves',
      scope: scope === 'all' || scope === 'government' ? scope : 'lab',
    },
  };
}

/** `autoView`: the list view came from typing, so the URL leaves it out and clearing the search returns to shelves. */
function serialize(f: Filters, query: string, autoView: boolean): string {
  const out = new URLSearchParams();
  if (f.scope !== 'lab') out.set('filter', f.scope);
  if (query) out.set('q', query);
  if (f.topic) out.set('topic', f.topic);
  if (f.type) out.set('type', f.type);
  if (f.sort !== 'newest') out.set('sort', f.sort);
  if (f.view === 'list' && !autoView) out.set('view', 'list');
  return out.toString();
}

const newestFirst = (a: CardDTO, b: CardDTO) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0);

function sortCards(items: CardDTO[], sort: Sort, locale: string): CardDTO[] {
  return [...items].sort(
    sort === 'az'
      ? (a, b) => a.title.localeCompare(b.title, locale)
      : (a, b) => newestFirst(a, b) || a.title.localeCompare(b.title, locale)
  );
}

/** Which cards a closed shelf shows: showcase.selected first, in rank order, then the newest. */
function shelfPicks(items: CardDTO[]): CardDTO[] {
  const rank = (p: CardDTO) => p.selectedRank ?? Number.MAX_SAFE_INTEGER;
  return [...items].sort((a, b) => rank(a) - rank(b) || newestFirst(a, b)).slice(0, SHELF_SIZE);
}

interface Shelf {
  key: string;
  title: string;
  blurb: string | null;
  count: number;
  cards: CardDTO[];
  more: CardDTO[];
  topic: TopicKey | null;
}

/**
 * Hears client navigations to /lab?… while the browser is already on /lab
 * (the ⌘K "Browse the lab" link): Next keeps this component mounted, so the
 * one-time read on mount would miss them. It ignores the URLs LabBrowser
 * writes itself. Rendered alone in a Suspense boundary, so useSearchParams
 * never re-renders the browser while someone types.
 */
function UrlWatch({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  const first = useRef(true);
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  });
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    handler.current(search);
  }, [search]);
  return null;
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="pointer-events-none absolute right-3 size-3.5 text-muted"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function SearchGlyph({ className = 'size-4' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={`shrink-0 ${className}`}
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}

/**
 * A native <select> styled as the mock's button (label + value + chevron).
 * The select covers the whole 44 px box, invisibly, so a tap anywhere opens
 * the platform's own list; the visible text repeats its label and value.
 */
function FilterSelect({
  label,
  value,
  current,
  options,
  onChange,
  className = '',
}: {
  label: string;
  value: string;
  /** The selected option's text, without its count. */
  current: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex min-h-touch items-center gap-2 rounded-control border border-control bg-paper pl-3.5 pr-9 text-small text-ink focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${className}`}
    >
      <span aria-hidden="true" className="text-muted">
        {label}
      </span>
      <span aria-hidden="true" className="font-medium text-ink">
        {current}
      </span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute -left-px -top-px h-[calc(100%+2px)] w-[calc(100%+2px)] cursor-pointer appearance-none opacity-0 outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <Chevron />
    </span>
  );
}

function ViewToggle({
  view,
  onChange,
  labels,
}: {
  view: View;
  onChange: (view: View) => void;
  labels: { group: string; shelves: string; list: string };
}) {
  return (
    <div role="group" aria-label={labels.group} className="inline-flex self-start rounded-control border border-control">
      {(['shelves', 'list'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className="min-h-touch px-3.5 text-small text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:bg-sunk aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-[inset_0_-2px_0_var(--color-ink)]"
        >
          {v === 'shelves' ? labels.shelves : labels.list}
        </button>
      ))}
    </div>
  );
}

/**
 * The lab (DESIGN-SPEC §5.10, §6.3): Start here, a one-line toolbar, five
 * topic shelves and a list view for search. The component owns the state;
 * the URL mirrors it (history.replaceState) so a shared link lands on the
 * same view, and old /lab links (filter, q, shape, view, live) still work.
 * Filter, sort, view and Show-all changes re-lay the page out with a 'reflow'
 * view transition; typing never starts one.
 */
export default function LabBrowser({ projects, startHere }: { projects: CardDTO[]; startHere: string[] }) {
  const locale = useLocale();
  const t = useTranslations('lab');
  const tw = useTranslations('work');

  const [filters, setFilters] = useState<Filters>(DEFAULTS);
  const [query, setQuery] = useState('');
  const [announced, setAnnounced] = useState('');
  const ready = useRef(false);
  const autoList = useRef(false);
  const written = useRef<string | null>(null);
  const anchorShelf = useRef<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  /** Take the state from a URL: on mount, and when a navigation lands on /lab?… while already here. */
  const adopt = (search: string) => {
    const parsed = parse(search);
    autoList.current = false;
    if (parsed.query.trim() && !parsed.explicitView) {
      autoList.current = true;
      parsed.filters.view = 'list';
    }
    ready.current = true;
    setQuery(parsed.query);
    setFilters(parsed.filters);
  };

  // Read the URL once, after hydration (the prerendered HTML is the default view).
  useEffect(() => {
    const id = requestAnimationFrame(() => adopt(window.location.search));
    return () => cancelAnimationFrame(id);
  }, []);

  // The URL mirrors the state, so a shared link lands on the same view.
  useEffect(() => {
    if (!ready.current) return;
    const qs = serialize(filters, query, autoList.current);
    written.current = qs;
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  }, [filters, query]);

  const onUrl = (search: string) => {
    if (search === written.current) return;
    adopt(search);
  };

  // "/" focuses the search, unless the visitor is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // After "Show all": Chrome and Firefox keep the shelf in place by scroll
  // anchoring; Safari has none, so bring the shelf head back if it went above.
  useEffect(() => {
    const key = anchorShelf.current;
    if (!key) return;
    anchorShelf.current = null;
    const el = document.getElementById(key);
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }, [filters.topic]);

  /** Every change except typing re-lays the page out with a 'reflow' view transition. */
  const update = (patch: Partial<Filters>) => {
    startTransition(() => {
      addTransitionType('reflow');
      setFilters((f) => ({ ...f, ...patch }));
    });
  };
  const onQuery = (value: string) => {
    const had = query.trim() !== '';
    const has = value.trim() !== '';
    setQuery(value);
    if (!had && has && filters.view === 'shelves') {
      autoList.current = true;
      setFilters((f) => ({ ...f, view: 'list' }));
    } else if (had && !has && autoList.current) {
      autoList.current = false;
      setFilters((f) => ({ ...f, view: 'shelves' }));
    }
  };
  const setView = (view: View) => {
    autoList.current = false;
    update({ view });
  };
  const showAll = (topic: TopicKey) => {
    anchorShelf.current = topic;
    update({ topic });
  };
  const clearAll = () => {
    autoList.current = false;
    setQuery('');
    update({ topic: null, type: null, scope: 'lab', view: 'shelves' });
  };

  const terms = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const inScope = (p: CardDTO) =>
    filters.scope === 'all' || (filters.scope === 'government' ? p.track === 'government' : p.track === 'lab');
  // Title and tagline count too, as they did before shelves: CardDTO.terms holds stack, skills and tags only.
  const haystacks = useMemo(
    () => new Map(projects.map((p) => [p.slug, `${p.title} ${p.tagline} ${p.terms}`.toLowerCase()])),
    [projects]
  );
  const matchesQuery = (p: CardDTO) =>
    terms.length === 0 || terms.every((term) => (haystacks.get(p.slug) ?? '').includes(term));
  const matchesTopic = (p: CardDTO, k: TopicKey | null) => k === null || p.topics.includes(k);
  const matchesType = (p: CardDTO, s: ProblemShape | null) => s === null || p.problemShape === s;

  const visible = projects.filter(
    (p) => inScope(p) && matchesTopic(p, filters.topic) && matchesType(p, filters.type) && matchesQuery(p)
  );
  const total = projects.filter(inScope).length;
  const labTotal = projects.filter((p) => p.track === 'lab').length;
  const topicCounts = new Map(
    TOPICS.map((tp) => [
      tp.key,
      projects.filter((p) => inScope(p) && matchesType(p, filters.type) && matchesQuery(p) && p.topics.includes(tp.key))
        .length,
    ])
  );
  const typeCounts = new Map(
    PROBLEM_SHAPES.map((s) => [
      s,
      projects.filter((p) => inScope(p) && matchesTopic(p, filters.topic) && matchesQuery(p) && p.problemShape === s)
        .length,
    ])
  );

  const narrowed = filters.topic !== null || filters.type !== null || terms.length > 0 || filters.scope !== 'lab';
  const countText = narrowed ? tw('results_count', { count: visible.length, total }) : t('topic_count', { count: total });
  useEffect(() => {
    const id = window.setTimeout(() => setAnnounced(countText), 600);
    return () => window.clearTimeout(id);
  }, [countText]);

  // dto.status.label is already localised (the statusNote when there is one). Live cards show no status.
  const statusLabelOf = (p: CardDTO) => (p.live ? null : p.status.label);

  const showStart =
    filters.topic === null &&
    filters.type === null &&
    filters.scope === 'lab' &&
    (filters.view === 'list' || terms.length === 0);
  const startCards = showStart
    ? startHere.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is CardDTO => Boolean(p))
    : [];
  const startSet = new Set(startCards.map((p) => p.slug));

  let shelves: Shelf[];
  if (!narrowed) {
    shelves = TOPICS.map((tp) => {
      const rest = projects.filter((p) => p.track === 'lab' && p.topics[0] === tp.key && !startSet.has(p.slug));
      const picks = shelfPicks(rest);
      const picked = new Set(picks.map((p) => p.slug));
      return {
        key: tp.key,
        title: topicLabel(tp.key, locale),
        blurb: topicBlurb(tp.key, locale),
        count: projects.filter((p) => p.track === 'lab' && p.topics.includes(tp.key)).length,
        cards: sortCards(picks, filters.sort, locale),
        more: sortCards(
          rest.filter((p) => !picked.has(p.slug)),
          filters.sort,
          locale
        ),
        topic: tp.key,
      };
    });
  } else {
    const groups = new Map<string, CardDTO[]>();
    for (const p of sortCards(visible, filters.sort, locale)) {
      // check-content guarantees every lab project 1–2 topics; the first is its shelf.
      const key = p.track === 'government' ? 'government' : (filters.topic ?? p.topics[0] ?? TOPICS[0].key);
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    shelves = ['government', ...TOPICS.map((tp) => tp.key)]
      .filter((key) => groups.has(key))
      .map((key) => {
        const cards = groups.get(key) ?? [];
        const isGov = key === 'government';
        return {
          key,
          title: isGov ? t('gov_shelf') : topicLabel(key as TopicKey, locale),
          blurb: isGov ? null : topicBlurb(key as TopicKey, locale),
          count: cards.length,
          cards,
          more: [],
          topic: null,
        };
      });
  }

  const alsoList = (more: CardDTO[]) =>
    more
      .slice(0, 3)
      .map((p) => p.title)
      .join(', ') + (more.length > 3 ? ` ${t('and_more', { count: more.length - 3 })}` : '');

  const topicText = (p: CardDTO) =>
    p.track === 'government' ? tw('track_government') : p.topics[0] ? topicLabel(p.topics[0], locale) : '';

  const topicOptions = [
    { value: '', label: t('all') },
    ...TOPICS.map((tp) => {
      const count = topicCounts.get(tp.key) ?? 0;
      return {
        value: tp.key,
        label: `${topicLabel(tp.key, locale)} (${count})`,
        disabled: count === 0 && filters.topic !== tp.key,
      };
    }),
  ];
  const typeOptions = [
    { value: '', label: t('all') },
    ...PROBLEM_SHAPES.map((s) => {
      const count = typeCounts.get(s) ?? 0;
      return { value: s, label: `${tw(`type_${s}`)} (${count})`, disabled: count === 0 && filters.type !== s };
    }),
  ];
  const sortOptions = [
    { value: 'newest', label: t('sort_newest') },
    { value: 'az', label: t('sort_az') },
  ];
  const topicCurrent = filters.topic ? topicLabel(filters.topic, locale) : t('all');
  const typeCurrent = filters.type ? tw(`type_${filters.type}`) : t('all');
  const sortCurrent = filters.sort === 'az' ? t('sort_az') : t('sort_newest');
  const onTopic = (v: string) => update({ topic: isTopicKey(v) ? v : null });
  const onType = (v: string) => update({ type: isProblemShape(v) ? v : null });
  const onSort = (v: string) => update({ sort: v === 'az' ? 'az' : 'newest' });
  const activeCount = [filters.topic, filters.type, filters.sort !== 'newest' ? filters.sort : null].filter(Boolean).length;
  const viewLabels = { group: tw('view_label'), shelves: t('view_shelves'), list: tw('view_list') };

  return (
    <>
      <Suspense fallback={null}>
        <UrlWatch onChange={onUrl} />
      </Suspense>

      {startCards.length > 0 && (
        <section aria-labelledby="start-h">
          <div className="mt-[clamp(2rem,1.4rem+2.2vw,3rem)] flex items-baseline justify-between gap-4 border-b border-ink pb-3.5">
            <h2 id="start-h" className="font-sans text-body font-semibold text-ink">
              {t('start_here')}
            </h2>
            <p className="text-small text-muted">{t('start_note')}</p>
          </div>
          <ul className="mt-7 grid grid-cols-1 gap-x-(--col-gap) sm:gap-y-10 nav:grid-cols-3">
            {startCards.map((p) => (
              <li key={p.slug}>
                <LabCard project={p} statusLabel={statusLabelOf(p)} size="start" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div
        role="search"
        className="sticky top-(--header-h) z-20 mt-[clamp(2.5rem,1.8rem+2.4vw,3.5rem)] flex items-center gap-3 border-b border-t border-b-line border-t-ink bg-paper py-3.5"
      >
        <label className="flex min-h-touch min-w-0 flex-[1_1_18rem] items-center gap-2.5 rounded-control border border-control bg-sheet px-3.5 text-muted focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <SearchGlyph />
          <span className="sr-only">{tw('search_label')}</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t('search_placeholder', { count: labTotal })}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-ui text-ink outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQuery('')}
              aria-label={tw('search_clear')}
              className="-mr-2 inline-flex size-touch shrink-0 items-center justify-center text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <kbd className="rounded-control border border-line-strong bg-sunk px-1.5 text-label text-muted max-nav:hidden">/</kbd>
          )}
        </label>

        <div className="hidden items-center gap-3 nav:flex">
          <FilterSelect label={t('topic')} value={filters.topic ?? ''} current={topicCurrent} options={topicOptions} onChange={onTopic} />
          <FilterSelect label={t('type')} value={filters.type ?? ''} current={typeCurrent} options={typeOptions} onChange={onType} />
          <FilterSelect label={t('sort')} value={filters.sort} current={sortCurrent} options={sortOptions} onChange={onSort} />
          <ViewToggle view={filters.view} onChange={setView} labels={viewLabels} />
        </div>

        <button
          type="button"
          onClick={() => sheetRef.current?.showModal()}
          className="inline-flex min-h-touch shrink-0 items-center gap-2 rounded-control border border-control px-3.5 text-small text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink nav:hidden"
        >
          {t('filters')}
          {activeCount > 0 && <span className="text-muted">({activeCount})</span>}
        </button>

        <span aria-hidden="true" className="ml-auto hidden whitespace-nowrap text-small text-muted sm:inline">
          {countText}
        </span>
      </div>
      <p role="status" className="sr-only">
        {announced}
      </p>

      <dialog
        ref={sheetRef}
        aria-labelledby="lab-filters-h"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="lab-sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-dialog border border-line bg-sheet px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-ink backdrop:bg-paper/80 nav:hidden"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="lab-filters-h" className="font-heading text-h3">
            {t('filters')}
          </h2>
          <button
            type="button"
            onClick={() => sheetRef.current?.close()}
            className="inline-flex min-h-touch items-center px-2 text-small text-ink underline underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-ink"
          >
            {t('close')}
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <FilterSelect label={t('topic')} value={filters.topic ?? ''} current={topicCurrent} options={topicOptions} onChange={onTopic} className="w-full" />
          <FilterSelect label={t('type')} value={filters.type ?? ''} current={typeCurrent} options={typeOptions} onChange={onType} className="w-full" />
          <FilterSelect label={t('sort')} value={filters.sort} current={sortCurrent} options={sortOptions} onChange={onSort} className="w-full" />
          <ViewToggle view={filters.view} onChange={setView} labels={viewLabels} />
        </div>
        <Button variant="primary" className="mt-5 w-full" onClick={() => sheetRef.current?.close()}>
          {t('show_results', { count: visible.length })}
        </Button>
      </dialog>

      {filters.scope !== 'lab' && (
        <p className="mt-4 flex flex-wrap items-center gap-x-3 text-small text-muted">
          <TrackMark track="government" />
          {t('gov_included')}
          <button
            type="button"
            onClick={() => update({ scope: 'lab' })}
            className="inline-flex min-h-touch items-center text-ink underline underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-ink"
          >
            {t('gov_remove')}
          </button>
        </p>
      )}

      {visible.length === 0 ? (
        <div className="mt-8">
          <div aria-hidden="true" className="relative h-12 border-y border-line text-ink">
            <span className="pattern-folio inset-0 opacity-[0.06] [--tile:3rem]" />
          </div>
          <p className="mt-6 flex items-center gap-2 text-lead text-ink">
            <SearchGlyph className="size-5" />
            {tw('no_results')}
          </p>
          <p className="mt-1 text-body text-muted">{tw('no_results_hint')}</p>
          <Button variant="secondary" className="mt-5" onClick={clearAll}>
            {t('clear_filters')}
          </Button>
        </div>
      ) : filters.view === 'list' ? (
        <div className="mt-8 border-t border-ink">
          <div
            aria-hidden="true"
            className="hidden gap-x-4 border-b border-line py-2.5 text-label font-medium text-subtle md:grid md:grid-cols-[6rem_minmax(0,1fr)_11rem_10rem_8rem]"
          >
            <span className="col-span-2">{tw('col_project')}</span>
            <span>{t('col_topic')}</span>
            <span>{tw('col_type')}</span>
            <span>{tw('col_built')}</span>
          </div>
          <ol>
            {sortCards(visible, filters.sort, locale).map((p) => {
              const status = statusLabelOf(p);
              const typeText = tw(`type_${p.problemShape}`);
              return (
                <ViewTransition key={p.slug} {...REFLOW} default="none">
                  <li className="group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-4 border-b border-line py-3 hover:bg-sunk has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ink md:grid-cols-[6rem_minmax(0,1fr)_11rem_10rem_8rem] md:items-center">
                    <PlateFrame variant="thumb">
                      {p.thumbSm ? (
                        <Image src={p.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                      ) : (
                        <PrivateCover project={p} size="mono" fill instance="row" />
                      )}
                    </PlateFrame>
                    <div className="min-w-0">
                      <HoverPrefetchLink
                        href={`/work/${p.slug}`}
                        className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
                      >
                        {p.title}
                      </HoverPrefetchLink>
                      <p className="mt-0.5 line-clamp-1 text-small text-prose">{p.tagline}</p>
                      <p className="mt-1 text-label text-muted md:hidden">
                        {[topicText(p), typeText, p.timeframe].filter(Boolean).join(' · ')}
                      </p>
                      {status && <StatusMark status={p.status.key} label={status} className="mt-1 md:hidden" />}
                    </div>
                    <span className="hidden items-center gap-2 text-small text-muted md:flex">
                      {p.track === 'government' && <TrackMark track="government" />}
                      {topicText(p)}
                    </span>
                    <span className="hidden text-small text-muted md:block">{typeText}</span>
                    <span className="hidden flex-col gap-1 text-label text-muted md:flex">
                      {p.timeframe}
                      {status && <StatusMark status={p.status.key} label={status} />}
                    </span>
                  </li>
                </ViewTransition>
              );
            })}
          </ol>
        </div>
      ) : (
        <div>
          {shelves.map((s) => (
            <section
              key={s.key}
              id={s.key}
              aria-labelledby={`${s.key}-h`}
              className="mt-[clamp(3rem,2.4rem+2vw,4.5rem)] scroll-mt-[calc(var(--header-h)+5.5rem)] first:mt-10"
            >
              <header className="grid grid-cols-12 items-baseline gap-x-(--col-gap) gap-y-1 border-b border-line pb-3.5">
                <h2 id={`${s.key}-h`} className="col-span-12 font-heading text-h2 text-ink nav:col-span-5">
                  {s.title}
                  <span className="ml-2 font-sans text-small tracking-normal text-subtle">
                    {t('topic_count', { count: s.count })}
                  </span>
                </h2>
                {s.blurb && <p className="col-span-12 text-small text-muted nav:col-span-7">{s.blurb}</p>}
              </header>
              <ul className="mt-7 grid grid-cols-1 gap-x-(--col-gap) sm:grid-cols-2 sm:gap-y-10 nav:grid-cols-4">
                {s.cards.map((p) => (
                  <li key={p.slug}>
                    <LabCard project={p} statusLabel={statusLabelOf(p)} />
                  </li>
                ))}
              </ul>
              {s.topic && s.more.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-small text-subtle">
                  <Button variant="secondary" onClick={() => showAll(s.topic as TopicKey)}>
                    {t('show_all', { count: s.count })}
                  </Button>
                  <span>{t('also_in_topic', { list: alsoList(s.more) })}</span>
                </div>
              )}
              {filters.topic !== null && s.key === filters.topic && (
                <Button variant="secondary" className="mt-5" onClick={() => update({ topic: null })}>
                  {t('show_all_topics')}
                </Button>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
