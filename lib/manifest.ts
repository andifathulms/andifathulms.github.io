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
// v1 → v2, in memory. Deleted in commit 7 of phase 2 (Task 17) once every
// meta.json on disk is v2.

interface ManifestV1 {
  title: string;
  tagline: string;
  categoryTags: string[];
  problemShape?: string;
  techStack: string[];
  status?: 'active' | 'private' | 'placeholder' | 'archived';
  role?: string;
  timeframe?: string;
  liveUrl: string | null;
  liveIsStaging?: boolean;
  access?: Access;
  githubUrl: string | string[] | null;
  heroImage?: string;
  metrics?: Metric[];
  glance?: Glance;
  skills?: string[];
  id?: LocalizedBlock;
  source?: { schema: string; generated: string; repo?: string };
}

/** v1 only: the loader still has to list screenshots/ itself. */
export interface LegacyMedia {
  heroImage: string | null;
}

const MONTHS: Record<string, string> = {
  Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
  Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
};

/** "May – Jul 2026", "Aug 2026", "Jul 2026 – present", "Dec 2025 – Feb 2026", "Aug–Sep 2026". */
export function parseTimeframe(timeframe: string): ProjectDates {
  const t = timeframe.replace(/\s*[–-]\s*/g, ' – ').trim();
  const m = /^([A-Z][a-z]{2})(?: (\d{4}))?(?: – ([A-Z][a-z]{2}|present)(?: (\d{4}))?)?$/.exec(t);
  if (!m || !MONTHS[m[1]]) throw new Error(`Unreadable timeframe "${timeframe}"`);
  const [, m1, y1, m2, y2] = m;
  if (!m2) return { start: `${y1}-${MONTHS[m1]}`, end: `${y1}-${MONTHS[m1]}`, launched: null };
  if (m2 === 'present') return { start: `${y1}-${MONTHS[m1]}`, end: 'ongoing', launched: null };
  return { start: `${y1 ?? y2}-${MONTHS[m1]}`, end: `${y2}-${MONTHS[m2]}`, launched: null };
}

export function releaseFromV1(raw: Pick<ManifestV1, 'status' | 'liveIsStaging' | 'liveUrl' | 'access'>): Release {
  if (raw.status === 'private') return 'private';
  if (raw.liveIsStaging) return 'staging';
  if (raw.liveUrl && raw.access === 'internal') return 'internal';
  if (raw.liveUrl && raw.access === 'registration') return 'registration';
  if (raw.liveUrl) return 'live';
  return 'unreleased';
}

export function reposFromV1(githubUrl: ManifestV1['githubUrl']): Repo[] {
  const urls = githubUrl == null ? [] : Array.isArray(githubUrl) ? githubUrl : [githubUrl];
  return urls.map((raw) => {
    const url = raw.replace(/\.git$/, '');
    const name = url.split('/').pop() ?? '';
    const repo: Repo = { url, public: !/github\.com\/thdoikn\//.test(url) };
    if (urls.length > 1) {
      repo.label = /front/i.test(name) ? { en: 'Frontend', id: 'Frontend' } : { en: 'Backend', id: 'Backend' };
    }
    return repo;
  });
}

function fail(slug: string, message: string): never {
  throw new Error(`content/projects/${slug}/meta.json: ${message}`);
}

/**
 * Accept a parsed meta.json of either schema and return a complete v2
 * manifest. v1 files also return `legacy`, which tells the loader to read
 * screenshots/ and heroImage the old way. Throws on values no component can
 * render, so a broken manifest fails the build instead of a page.
 */
export function normalizeManifest(raw: unknown, slug: string): { manifest: ManifestV2; legacy: LegacyMedia | null } {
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
      legacy: null,
    };
  }

  const v1 = r as unknown as ManifestV1;
  const release = releaseFromV1(v1);
  const manifest: ManifestV2 = {
    manifest: 2,
    slug,
    title: v1.title,
    track: v1.categoryTags.includes('Government') ? 'government' : 'lab',
    problemShape: v1.problemShape && isProblemShape(v1.problemShape) ? v1.problemShape : 'tool',
    topics: [],
    tagline: v1.tagline,
    glance: v1.glance ?? { for: '', result: '' },
    skills: v1.skills ?? [],
    categoryTags: v1.categoryTags,
    techStack: v1.techStack,
    role: v1.role ?? '',
    dates: v1.timeframe ? parseTimeframe(v1.timeframe) : fail(slug, 'v1 manifest without timeframe'),
    release,
    statusNote: null,
    access: v1.access ?? 'public',
    liveUrl: release === 'staging' ? null : v1.liveUrl,
    stagingUrl: release === 'staging' ? v1.liveUrl : null,
    repos: reposFromV1(v1.githubUrl),
    metrics: v1.metrics ?? [],
    media: { hero: null, focus: '50% 0%', screens: [], preview: null, privacyReviewed: null },
    id: v1.id ?? {},
    source: v1.source,
  };
  return { manifest, legacy: { heroImage: v1.heroImage || null } };
}
