/**
 * Project manifest, schema v2 (docs/redesign/02-content-model.md, Reference A;
 * DESIGN-SPEC.md §9). Pure: no fs. Client components import its types;
 * lib/content.ts loads meta.json files through normalizeManifest().
 */
import { isProblemShape, type ProblemShape } from './shapes';
import { isTopicKey, type TopicKey } from './topics';

export type Track = 'government' | 'lab';
export type Release = 'live' | 'registration' | 'internal' | 'staging' | 'unreleased' | 'private';
export type Access = 'public' | 'internal' | 'registration';
export type ScreenDevice = 'desktop' | 'mobile';
export type ScreenData = 'real' | 'demo' | 'blurred';
/** An index into metrics, or "result" for glance.result as a sentence. */
export type MetricRef = number | 'result';

export interface Bilingual {
  en: string;
  id: string;
}
export interface Metric {
  value: string;
  label: string;
}
export interface Glance {
  for: string;
  result: string;
}
export interface Repo {
  url: string;
  /** Required when a project has two or more repos ("Backend", "Frontend"). */
  label?: Bilingual;
  /** false: private or unconfirmed, so the site never links it. */
  public: boolean;
}
export interface Screen {
  file: string;
  device: ScreenDevice;
  /** Pixel size of the file in screens/. */
  W: number;
  H: number;
  caption: Bilingual;
  alt?: Bilingual;
  /** 1-based index of the ### heading under "What I built" this screen proves. */
  decision?: number;
  /** CSS crop for the exhibit plate, in pixels of this screen (16:9 from x, y, width w). */
  preview?: { x: number; y: number; w: number };
  /** CSS crop for a detail plate, in pixels of this screen. */
  detail?: { x: number; y: number; w: number; h: number };
  /** English rendering of the Indonesian UI text visible in this screen. EN pages only. */
  translation?: string;
  data?: ScreenData;
}
export interface Media {
  hero: string | null;
  /** Crop point for generated thumbs, "x% y%". Default "50% 0%". */
  focus?: string;
  screens: Screen[];
  /** "preview.mp4" when a hover clip exists. */
  preview?: string | null;
  /** YYYY-MM-DD. Set by the owner only, after looking at every screen. */
  privacyReviewed?: string | null;
}
export interface ProjectDates {
  start: string;
  end: string;
  launched?: string | null;
}
export interface LocalizedBlock {
  tagline?: string;
  glance?: Glance;
  skills?: string[];
  metrics?: Metric[];
  role?: string;
}

export interface ManifestV2 {
  manifest: 2;
  slug: string;
  title: string;
  track: Track;
  problemShape: ProblemShape;
  topics: TopicKey[];
  tagline: string;
  glance: Glance;
  skills: string[];
  categoryTags: string[];
  techStack: string[];
  role: string;
  team?: number;
  dates: ProjectDates;
  release: Release;
  statusNote?: Bilingual | null;
  access: Access;
  liveUrl: string | null;
  stagingUrl: string | null;
  repos: Repo[];
  /** Government: what the system is, ≤ 4 words. */
  domain?: Bilingual;
  /** Government: the problem in one sentence, ≤ 24 words. */
  problem?: Bilingual;
  /** The number a user would feel (register rows, cards). Default 0. */
  headline?: MetricRef;
  /** The figure for "In numbers" (dossier, glance). Default = headline. */
  outcome?: MetricRef;
  /** true: the outcome metric is a real outcome, so the case study labels it "Outcome". Default false ("In numbers"). */
  outcomeIsReal?: boolean;
  /** Private systems: what is inside, described, never drawn. */
  surfaces?: { name: Bilingual; what: Bilingual }[];
  metrics: Metric[];
  media: Media;
  id: LocalizedBlock;
  source?: { schema: string; generated: string; repo?: string };
}

/** A screen resolved to URLs and the page's language. */
export interface ResolvedScreen {
  src: string;
  /** Gallery-grid size; null until `npm run media` has run (v1 data). */
  thumb: string | null;
  W: number;
  H: number;
  device: ScreenDevice;
  caption: string;
  alt: string;
  decision?: number;
  preview?: { x: number; y: number; w: number };
  detail?: { x: number; y: number; w: number; h: number };
  /** English translation of the visible UI text; set on EN pages only. */
  translation?: string;
  data: ScreenData;
}

/**
 * What components read: the manifest in the page's language, plus derived
 * URLs and strings. Never written to disk.
 */
export interface Project
  extends Omit<ManifestV2, 'manifest' | 'id' | 'statusNote' | 'domain' | 'problem' | 'surfaces'> {
  statusNote: string | null;
  domain: string | null;
  problem: string | null;
  surfaces: { name: string; what: string }[];
  icon: string | null;
  /** "May – Jul 2026" / "Mei – Jul 2026", from dates. */
  timeframe: string;
  /** Full-size hero screen URL, or null (→ PrivateCover). */
  hero: string | null;
  thumb: string | null;
  thumbSm: string | null;
  thumbLg: string | null;
  previewSrc: string | null;
  poster: string | null;
  gallery: ResolvedScreen[];
}

// ---------------------------------------------------------------------------
function fail(slug: string, message: string): never {
  throw new Error(`content/projects/${slug}/meta.json: ${message}`);
}

/**
 * Accept a parsed meta.json and return a complete v2 manifest with defaults
 * filled in. Throws on anything that isn't manifest v2, and on values no
 * component can render, so a broken manifest fails the build instead of a page.
 */
export function normalizeManifest(raw: unknown, slug: string): { manifest: ManifestV2 } {
  if (!raw || typeof raw !== 'object') fail(slug, 'not a JSON object');
  const r = raw as Record<string, unknown>;

  if (r.manifest === 2) {
    const m = r as unknown as ManifestV2;
    if (m.track !== 'government' && m.track !== 'lab') fail(slug, `track "${m.track}"`);
    if (!isProblemShape(m.problemShape)) fail(slug, `problemShape "${m.problemShape}"`);
    for (const t of m.topics ?? []) if (!isTopicKey(t)) fail(slug, `unknown topic "${t}" (see content/taxonomy.json)`);
    return {
      manifest: {
        ...m,
        slug,
        topics: m.topics ?? [],
        statusNote: m.statusNote ?? null,
        stagingUrl: m.stagingUrl ?? null,
        repos: m.repos ?? [],
        metrics: m.metrics ?? [],
        media: { focus: '50% 0%', preview: null, privacyReviewed: null, ...m.media, screens: m.media?.screens ?? [] },
        id: m.id ?? {},
      },
    };
  }

  fail(slug, 'not manifest v2 ("manifest": 2 is missing)');
}

