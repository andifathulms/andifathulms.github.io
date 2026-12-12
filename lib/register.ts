/**
 * What the home register, the preview plate and the /work dossier read from a
 * project. Pure: takes Project objects the server already resolved (02).
 * Numbers come from metricOf(), statuses (label, glyph, bucket) from
 * statusOf(): nothing here re-derives either.
 */
import type { Project } from './manifest';
import { metricOf, statusOf, type MetricView, type ProjectStatus, type StatusBucket } from './project';

/** The number a user would feel, for the register row and the "On screen" line. */
export const headlineOf = (p: Project): MetricView | null => metricOf(p, p.headline);

/** The number the /work dossier shows as "In numbers" (phase 5). */
export const outcomeOf = (p: Project): MetricView | null => metricOf(p, p.outcome ?? p.headline);

/** "ekiosk.ikn.go.id"-style host of the status link, or null. */
export function hostOf(status: ProjectStatus): string | null {
  if (!status.url) return null;
  try {
    return new URL(status.url).host;
  } catch {
    return null;
  }
}

/** One sentence: "~2,000 OIKN employees served" or the glance.result text, no final full stop. */
export function headlineText(h: MetricView | null): string {
  if (!h) return '';
  const s = h.text ?? [h.value, h.label].filter(Boolean).join(' ');
  return s.replace(/\.$/, '');
}

/** A 16:9 crop in pixels of the screen file (02's `media.screens[].preview`). */
export type PixelCrop = { x: number; y: number; w: number };

export interface ExhibitImage {
  src: string;
  /** Pixel size of `src`. */
  width: number;
  height: number;
  alt: string;
  /** Pixel crop of the full screen, or null → object-cover at `focus`. */
  crop: PixelCrop | null;
  focus: string;
}

/** The picture for an exhibit plate (home preview, /work dossier), or null → PrivateCover. */
export function exhibitOf(p: Project): ExhibitImage | null {
  if (!p.hero) return null;
  const screen = p.gallery.find((s) => s.src === p.hero);
  const focus = p.media.focus ?? '50% 0%';
  if (screen?.preview) {
    return { src: screen.src, width: screen.W, height: screen.H, alt: screen.alt, crop: screen.preview, focus: '50% 0%' };
  }
  if (p.thumbLg) return { src: p.thumbLg, width: 960, height: 540, alt: screen?.alt ?? p.title, crop: null, focus };
  if (p.thumb) return { src: p.thumb, width: 800, height: 450, alt: screen?.alt ?? p.title, crop: null, focus };
  return { src: p.hero, width: screen?.W ?? 1600, height: screen?.H ?? 900, alt: screen?.alt ?? p.title, crop: null, focus };
}

/** Groups of the register summary, in sentence order (= statusOf().bucket). */
export const SUMMARY_BUCKETS: StatusBucket[] = ['live', 'registration', 'internal', 'staging', 'waiting'];

/**
 * "10 systems: 2 live, 1 with open registration, 3 behind the OIKN login,
 * 1 on staging, and 3 waiting to launch." Counts are statusOf(p).bucket over
 * the rows, so the sentence and the rows can never disagree. Zero groups are
 * dropped; Intl.ListFormat gives each language its own "and".
 */
export function registerSummary(
  projects: Project[],
  locale: string,
  words: { total: (count: number) => string; part: (bucket: StatusBucket, count: number) => string }
): string {
  const counts = new Map<StatusBucket, number>();
  for (const p of projects) {
    const { bucket } = statusOf(p, locale);
    counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  }
  const parts = SUMMARY_BUCKETS.filter((b) => counts.get(b)).map((b) => words.part(b, counts.get(b) ?? 0));
  const list = new Intl.ListFormat(locale === 'id' ? 'id' : 'en', { style: 'long', type: 'conjunction' }).format(parts);
  return `${words.total(projects.length)} ${list}.`;
}
