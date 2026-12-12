/**
 * Pure helpers over a project. No fs: client components (the lab gallery,
 * cards, the search palette) import from here. lib/content.ts re-exports them.
 */
import type { ProblemShape } from './shapes';
import type { TopicKey } from './topics';
import type { Bilingual, Glance, Metric, MetricRef, ProjectDates, Release, Track } from './manifest';

export type { Release, Track } from './manifest';
/** The status keys: the same six values as Release (docs/redesign/CONTRACTS.md §3.2). */
export type StatusKey = Release;

export function trackOf(project: { track: Track }): Track {
  return project.track;
}

// ---------------------------------------------------------------------------
// Status: the one vocabulary for every label, glyph, count and link.

export type StatusBucket = 'live' | 'registration' | 'internal' | 'staging' | 'waiting';
export type StatusGlyph = 'dot' | 'lock' | 'half' | 'open';

/**
 * The status words. The same strings sit in messages/{en,id}.json under
 * "status" for components that translate with next-intl;
 * scripts/check-content.mjs fails the build if the two drift apart.
 */
export const STATUS_LABELS: Record<Release, Bilingual> = {
  live: { en: 'Live', id: 'Live' },
  registration: { en: 'Open registration', id: 'Pendaftaran terbuka' },
  internal: { en: 'Login required', id: 'Perlu login' },
  staging: { en: 'Staging', id: 'Staging' },
  unreleased: { en: 'Not released yet', id: 'Belum dirilis' },
  private: { en: 'Private', id: 'Privat' },
};

export interface ProjectStatus {
  key: StatusKey;
  /** unreleased and private share "waiting" (register summary line). */
  bucket: StatusBucket;
  glyph: StatusGlyph;
  /** statusNote in the page's language when there is one, else the status word. Render this. */
  label: string;
  /** The status word only (STATUS_LABELS), never the note. */
  word: string;
  /** The statusNote in the page's language, or null. */
  note: string | null;
  /** Counts as live in stats and the "Live only" filter: live and registration. */
  live: boolean;
  /** Where "Open" goes, or nowhere. */
  url: string | null;
  urlKind: 'live' | 'staging' | null;
}

export function statusOf(
  p: { release: Release; liveUrl: string | null; stagingUrl: string | null; statusNote?: Bilingual | string | null },
  locale = 'en'
): ProjectStatus {
  const l = locale === 'id' ? 'id' : 'en';
  const note = (typeof p.statusNote === 'string' ? p.statusNote : p.statusNote?.[l]) || null;
  const word = STATUS_LABELS[p.release][l];
  const words = { label: note || word, word, note };
  switch (p.release) {
    case 'live':
      return { key: 'live', bucket: 'live', glyph: 'dot', ...words, live: true, url: p.liveUrl, urlKind: p.liveUrl ? 'live' : null };
    case 'registration':
      return { key: 'registration', bucket: 'registration', glyph: 'dot', ...words, live: true, url: p.liveUrl, urlKind: p.liveUrl ? 'live' : null };
    case 'internal':
      return { key: 'internal', bucket: 'internal', glyph: 'lock', ...words, live: false, url: p.liveUrl, urlKind: p.liveUrl ? 'live' : null };
    case 'staging':
      return { key: 'staging', bucket: 'staging', glyph: 'half', ...words, live: false, url: p.stagingUrl, urlKind: p.stagingUrl ? 'staging' : null };
    case 'private':
      return { key: 'private', bucket: 'waiting', glyph: 'lock', ...words, live: false, url: null, urlKind: null };
    default:
      return { key: 'unreleased', bucket: 'waiting', glyph: 'open', ...words, live: false, url: null, urlKind: null };
  }
}

/** A metric resolved for display: a number with its label, or a sentence. */
export type MetricView = { value?: string; label?: string; text?: string };

/** A metric reference resolved: a number with its label, or glance.result as text. */
export function metricOf(p: { metrics: Metric[]; glance: Glance }, ref: MetricRef | undefined): MetricView | null {
  if (ref === 'result') return p.glance.result ? { text: p.glance.result } : null;
  const m = p.metrics[ref ?? 0];
  return m ? { value: m.value, label: m.label } : null;
}

// ---------------------------------------------------------------------------
// Dates. A fixed formatter, not Intl: en-GB prints "Sept" and id-ID drops the
// spaces around the dash.

const MONTHS: Record<'en' | 'id', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
};
const PRESENT = { en: 'present', id: 'sekarang' };

/** "Aug 2026" · "May – Jul 2026" · "Dec 2025 – Feb 2026" · "Jul 2026 – present". */
export function formatTimeframe(dates: ProjectDates, locale: string): string {
  const l = locale === 'id' ? 'id' : 'en';
  const [sy, sm] = dates.start.split('-');
  const start = MONTHS[l][Number(sm) - 1];
  if (dates.end === 'ongoing') return `${start} ${sy} – ${PRESENT[l]}`;
  const [ey, em] = dates.end.split('-');
  const end = MONTHS[l][Number(em) - 1];
  if (sy === ey && sm === em) return `${start} ${sy}`;
  if (sy === ey) return `${start} – ${end} ${ey}`;
  return `${start} ${sy} – ${end} ${ey}`;
}

/** The year a card shows: the end year, or the current year while ongoing. */
export function yearOf(project: { dates: ProjectDates }): string {
  return project.dates.end === 'ongoing' ? String(new Date().getFullYear()) : project.dates.end.slice(0, 4);
}

/**
 * Sortable string for newest-first: end date (ongoing = latest), then start
 * date. Month-only dates sort as the end (ends) or start (starts) of the month.
 */
export function dateSortKey(dates: ProjectDates): string {
  const end = dates.end === 'ongoing' ? '9999-12-31' : dates.end.length === 7 ? `${dates.end}-31` : dates.end;
  const start = dates.start.length === 7 ? `${dates.start}-01` : dates.start;
  return `${end}|${start}`;
}

/** Newest first; ties by title. Use with Array.prototype.sort. */
export function byNewest(a: { dates: ProjectDates; title: string }, b: { dates: ProjectDates; title: string }): number {
  const ka = dateSortKey(a.dates);
  const kb = dateSortKey(b.dates);
  return ka < kb ? 1 : ka > kb ? -1 : a.title.localeCompare(b.title);
}

// ---------------------------------------------------------------------------
// Card DTO (DESIGN-SPEC §5.1, plus what today's cards still read). Built by
// toCardDTO() in lib/content.ts; client components receive only this.
// Frozen in docs/redesign/CONTRACTS.md §3.3: later phases read these names.

export type CardDTO = {
  slug: string;
  title: string;
  tagline: string;
  track: Track;
  problemShape: ProblemShape;
  topics: TopicKey[];
  release: Release;
  /** statusOf(p, locale): key, bucket, glyph, label (note-aware), word, note, live, url. */
  status: ProjectStatus;
  /** = status.label. Kept for the consumers Task 9 switches. */
  statusLabel: string;
  /** = status.note: the statusNote in the page's language, or null. */
  statusNote: string | null;
  /** live or registration (= status.live). */
  live: boolean;
  domain: string | null;
  problem: string | null;
  /** metricOf(p, p.headline): the register number. */
  headline: MetricView | null;
  /** The countable fact a PrivateCover shows: the outcome (else headline) metric if it has a value, else metrics[0]. */
  coverFact: Metric | null;
  /** 800×450 card image, or the full hero before thumbs exist; null → PrivateCover. */
  thumb: string | null;
  /** 240×135, falling back to thumb. */
  thumbSm: string | null;
  /** 960×540 (preview pane, dossier), falling back to thumb. */
  thumbLg: string | null;
  isPrivate: boolean;
  /** Formatted timeframe in the page's language ("May – Jul 2026"). */
  timeframe: string;
  year: string;
  /** dateSortKey(dates): compare as strings, larger = newer. */
  dateKey: string;
  icon: string | null;
  /** Position in showcase.selected, or null. */
  selectedRank: number | null;
  /** Up to 4 desktop gallery thumbs (today's hover preview). */
  previewThumbs: string[];
  previewSrc: string | null;
  poster: string | null;
  stackTop3: string[];
  /** Lower-cased stack, skills and tags, for matching (title and tagline are matched separately). */
  terms: string;
};
