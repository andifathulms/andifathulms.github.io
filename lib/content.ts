import fs from 'fs';
import path from 'path';

import { PROBLEM_SHAPES, type ProblemShape } from './shapes';
import {
  normalizeManifest,
  type LocalizedBlock,
  type ManifestV2,
  type Project,
  type ResolvedScreen,
  type Track,
} from './manifest';
import { byNewest, dateSortKey, formatTimeframe, metricOf, statusOf, trackOf, yearOf, type CardDTO } from './project';

export { PROBLEM_SHAPES, type ProblemShape, statusOf, trackOf, yearOf, type Track, type Project, type CardDTO };
/** Kept so existing component imports keep working; same as Project. */
export type ProjectMeta = Project;
/** Kept for ScreenshotGallery; same as ResolvedScreen. */
export type ProjectScreenshot = ResolvedScreen;

const ROOT = process.cwd();
const PROJECTS_DIR = path.join(ROOT, 'content', 'projects');
const IMAGES_DIR = path.join(ROOT, 'public', 'images', 'projects');

// Static export reads each file many times per build; cache in production
// only, so `next dev` still picks up edits.
const CACHE = process.env.NODE_ENV === 'production';
const cache = new Map<string, unknown>();
function cached<T>(key: string, load: () => T): T {
  if (!CACHE) return load();
  if (!cache.has(key)) cache.set(key, load());
  return cache.get(key) as T;
}

// ---------------------------------------------------------------------------
// Curation and canonical names

export interface Showcase {
  /** Government systems in /work and register order. */
  work: string[];
  /** The register row the home preview plate shows first. */
  homePreview: string | null;
  /** The best work, ranked, both tracks. */
  selected: string[];
}

export function getShowcase(): Showcase {
  return cached('showcase', () => {
    const file = path.join(ROOT, 'content', 'showcase.json');
    if (!fs.existsSync(file)) return { work: [], homePreview: null, selected: [] };
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8')) as Partial<Showcase>;
    return { work: raw.work ?? [], homePreview: raw.homePreview ?? null, selected: raw.selected ?? [] };
  });
}

function stackAliases(): Record<string, string> {
  return cached('stack', () => {
    const file = path.join(ROOT, 'content', 'stack.json');
    if (!fs.existsSync(file)) return {};
    return (JSON.parse(fs.readFileSync(file, 'utf-8')).aliases ?? {}) as Record<string, string>;
  });
}

export function canonicalTech(name: string): string {
  return stackAliases()[name] ?? name;
}

// ---------------------------------------------------------------------------
// Reading one project

export function getAllProjectSlugs(): string[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  // Folders starting with "_" are templates, never projects.
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter(
      (f) =>
        !f.startsWith('_') &&
        fs.statSync(path.join(PROJECTS_DIR, f)).isDirectory() &&
        fs.existsSync(path.join(PROJECTS_DIR, f, 'meta.json'))
    )
    .sort();
}

function readManifest(slug: string): { manifest: ManifestV2 } | null {
  return cached(`manifest:${slug}`, () => {
    const file = path.join(PROJECTS_DIR, slug, 'meta.json');
    if (!fs.existsSync(file)) return null;
    const { manifest } = normalizeManifest(JSON.parse(fs.readFileSync(file, 'utf-8')), slug);
    const seen = new Set<string>();
    manifest.techStack = manifest.techStack.map(canonicalTech).filter((t) => !seen.has(t) && seen.add(t));
    return { manifest };
  });
}

/** Look for an app icon at public/images/projects/<slug>/icon.{svg,png,webp,jpg,jpeg}. */
export function getProjectIcon(slug: string): string | null {
  const dir = path.join(IMAGES_DIR, slug);
  for (const ext of ['svg', 'png', 'webp', 'jpg', 'jpeg']) {
    if (fs.existsSync(path.join(dir, `icon.${ext}`))) return `/images/projects/${slug}/icon.${ext}`;
  }
  return null;
}

function publicUrl(slug: string, rel: string): string | null {
  return fs.existsSync(path.join(IMAGES_DIR, slug, rel)) ? `/images/projects/${slug}/${rel}` : null;
}

/** Screens in display order, in the page's language. */
function resolveGallery(m: ManifestV2, l: 'en' | 'id'): ResolvedScreen[] {
  return m.media.screens.map((s) => ({
    src: `/images/projects/${m.slug}/screens/${s.file}`,
    thumb: publicUrl(m.slug, `screens/${s.file.replace(/\.(webp|png|jpe?g)$/i, '.thumb.webp')}`),
    W: s.W,
    H: s.H,
    device: s.device,
    caption: s.caption[l] || s.caption.en,
    alt: s.alt?.[l] || s.alt?.en || s.caption[l] || s.caption.en,
    decision: s.decision,
    preview: s.preview,
    detail: s.detail,
    translation: l === 'en' ? s.translation : undefined,
    data: s.data ?? 'real',
  }));
}

function resolveProject(slug: string, locale = 'en'): Project | null {
  const l = locale === 'id' ? 'id' : 'en';
  return cached(`project:${slug}:${l}`, () => {
    const read = readManifest(slug);
    if (!read) return null;
    const { manifest: m } = read;
    const { id, statusNote, domain, problem, surfaces, manifest: _schema, ...base } = m;
    void _schema;
    const copy: LocalizedBlock = l === 'id' ? id : {};
    const hero = m.media.hero ? `/images/projects/${slug}/screens/${m.media.hero}` : null;
    return {
      ...base,
      tagline: copy.tagline ?? base.tagline,
      glance: copy.glance ?? base.glance,
      skills: copy.skills ?? base.skills,
      metrics: copy.metrics ?? base.metrics,
      role: copy.role ?? base.role,
      statusNote: statusNote ? statusNote[l] || statusNote.en : null,
      domain: domain ? domain[l] || domain.en : null,
      problem: problem ? problem[l] || problem.en : null,
      surfaces: (surfaces ?? []).map((s) => ({ name: s.name[l] || s.name.en, what: s.what[l] || s.what.en })),
      icon: getProjectIcon(slug),
      timeframe: formatTimeframe(m.dates, l),
      hero,
      thumb: hero ? publicUrl(slug, 'thumb.webp') : null,
      thumbSm: hero ? publicUrl(slug, 'thumb-sm.webp') : null,
      thumbLg: hero ? publicUrl(slug, 'thumb-lg.webp') : null,
      previewSrc: m.media.preview ? publicUrl(slug, m.media.preview) : null,
      poster: m.media.preview ? publicUrl(slug, 'preview.poster.webp') : null,
      gallery: resolveGallery(m, l),
    } satisfies Project;
  });
}

/** One project in the page's language, or null. */
export function getProject(slug: string, locale?: string): Project | null {
  return resolveProject(slug, locale);
}

/** Old name, same thing. */
export const getProjectMeta = getProject;

// ---------------------------------------------------------------------------
// Lists and order

/** Every project, newest first. */
export function getAllProjects(locale?: string): Project[] {
  return getAllProjectSlugs()
    .map((slug) => resolveProject(slug, locale))
    .filter((p): p is Project => p !== null)
    .sort(byNewest);
}

/** 0-based rank in showcase.selected, or null. */
export function selectedRank(slug: string): number | null {
  const i = getShowcase().selected.indexOf(slug);
  return i === -1 ? null : i;
}

/**
 * One track in display order.
 * government: showcase.work order, then unlisted systems newest first.
 * lab: showcase.selected rank first, then the rest newest first.
 */
export function getTrackProjects(track: Track, locale?: string): Project[] {
  const all = getAllProjects(locale).filter((p) => p.track === track);
  const order = track === 'government' ? getShowcase().work : getShowcase().selected;
  const rank = (slug: string) => {
    const i = order.indexOf(slug);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  // Array.prototype.sort is stable, so unranked projects keep newest-first.
  return all.sort((a, b) => rank(a.slug) - rank(b.slug));
}

/** showcase.selected in rank order, optionally one track only. */
export function getSelectedProjects(locale?: string, track?: Track): Project[] {
  return getShowcase()
    .selected.map((slug) => resolveProject(slug, locale))
    .filter((p): p is Project => p !== null && (!track || p.track === track));
}

/** Slim, localised card data. The only shape client components receive. */
export function toCardDTO(p: Project, locale = 'en'): CardDTO {
  const status = statusOf(p, locale);
  const outcome = metricOf(p, p.outcome ?? p.headline);
  const coverFact = outcome?.value ? { value: outcome.value, label: outcome.label ?? '' } : p.metrics[0] ?? null;
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    problemShape: p.problemShape,
    topics: p.topics,
    release: p.release,
    status,
    statusLabel: status.label,
    statusNote: status.note,
    live: status.live,
    domain: p.domain,
    problem: p.problem,
    headline: metricOf(p, p.headline),
    coverFact,
    thumb: p.thumb ?? p.hero,
    thumbSm: p.thumbSm ?? p.thumb ?? p.hero,
    thumbLg: p.thumbLg ?? p.thumb ?? p.hero,
    isPrivate: p.release === 'private',
    timeframe: p.timeframe,
    year: yearOf(p),
    dateKey: dateSortKey(p.dates),
    icon: p.icon,
    selectedRank: selectedRank(p.slug),
    previewThumbs: p.gallery
      .filter((s) => s.device === 'desktop')
      .slice(0, 4)
      .map((s) => s.thumb ?? s.src),
    previewSrc: p.previewSrc,
    poster: p.poster,
    stackTop3: p.techStack.slice(0, 3),
    terms: [...p.techStack, ...p.skills, ...p.categoryTags].join(' ').toLowerCase(),
  };
}

/** Card DTOs for client components: government in /work order, then lab. */
export function getProjectSummaries(locale = 'en'): CardDTO[] {
  return [...getTrackProjects('government', locale), ...getTrackProjects('lab', locale)].map((p) =>
    toCardDTO(p, locale)
  );
}

/**
 * Previous / next within the same track, in that track's display order, so
 * reading through the government systems doesn't drop the reader into a game.
 */
export function getAdjacentProjects(
  currentSlug: string,
  locale?: string
): { prev: Project | null; next: Project | null } {
  const current = resolveProject(currentSlug, locale);
  if (!current) return { prev: null, next: null };
  const all = getTrackProjects(current.track, locale);
  const index = all.findIndex((p) => p.slug === currentSlug);
  return {
    prev: index > 0 ? all[index - 1] : null,
    next: index < all.length - 1 ? all[index + 1] : null,
  };
}

/** Screens of one project, resolved. */
export function getProjectScreenshots(slug: string, locale?: string): ResolvedScreen[] {
  return resolveProject(slug, locale)?.gallery ?? [];
}

/** Absolute path of the JPEG the share-image route draws from, or null. */
export function getOgHeroPath(slug: string): string | null {
  const file = path.join(PROJECTS_DIR, slug, 'og-hero.jpg');
  return fs.existsSync(file) ? file : null;
}

// ---------------------------------------------------------------------------
// Counts

export interface PortfolioStats {
  total: number;
  government: number;
  independent: number;
  /** statusOf().live: live sites, including open registration. */
  live: number;
  /** Per statusOf().bucket, for the register summary line. */
  buckets: Record<'live' | 'registration' | 'internal' | 'staging' | 'waiting', number>;
}

/** Countable claims, derived from the manifests so they never drift. */
export function getPortfolioStats(track?: Track): PortfolioStats {
  const all = getAllProjects();
  const projects = track ? all.filter((p) => p.track === track) : all;
  const buckets = { live: 0, registration: 0, internal: 0, staging: 0, waiting: 0 };
  for (const p of projects) buckets[statusOf(p).bucket]++;
  return {
    total: projects.length,
    government: projects.filter((p) => p.track === 'government').length,
    independent: projects.filter((p) => p.track === 'lab').length,
    live: projects.filter((p) => statusOf(p).live).length,
    buckets,
  };
}

export interface StackUsage {
  /** Canonical technology name (content/stack.json). */
  name: string;
  /** How many shipped systems use it. */
  count: number;
}

export function getStackUsage(): StackUsage[] {
  const counts = new Map<string, number>();
  for (const p of getAllProjects()) {
    for (const tech of p.techStack) counts.set(tech, (counts.get(tech) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface StackGroup {
  key: string;
  label: string;
  /** Used in two or more projects, most used first. */
  tools: StackUsage[];
  /** Used in one project. */
  once: StackUsage[];
}

/**
 * The stack grouped by job (content/stack.json `groups`). Counts are
 * getStackUsage()'s. A tool no group lists goes to "Other"; names in
 * `notTools` are returned separately so the page can say they weren't counted.
 */
export function getStackGroups(locale: string): { groups: StackGroup[]; excluded: string[] } {
  const l = locale === 'id' ? 'id' : 'en';
  const raw = cached('stack-groups', () => {
    const file = path.join(ROOT, 'content', 'stack.json');
    return (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : {}) as {
      groups?: { key: string; en: string; id: string; tools: string[] }[];
      other?: { en: string; id: string };
      notTools?: string[];
    };
  });
  const notTools = new Set(raw.notTools ?? []);
  const groupOf = new Map<string, string>();
  for (const g of raw.groups ?? []) for (const tool of g.tools) groupOf.set(tool, g.key);
  const defs = [...(raw.groups ?? []), { key: 'other', en: raw.other?.en ?? 'Other', id: raw.other?.id ?? 'Lainnya', tools: [] }];
  const usage = getStackUsage();
  const groups = defs
    .map((g) => {
      const items = usage.filter((u) => !notTools.has(u.name) && (groupOf.get(u.name) ?? 'other') === g.key);
      return { key: g.key, label: g[l], tools: items.filter((u) => u.count > 1), once: items.filter((u) => u.count === 1) };
    })
    .filter((g) => g.tools.length + g.once.length > 0);
  return { groups, excluded: usage.filter((u) => notTools.has(u.name)).map((u) => u.name) };
}

// ---------------------------------------------------------------------------
// Case-study text (unchanged from v1)

export function getProjectContent(slug: string, locale: string): string | null {
  const filePath = path.join(PROJECTS_DIR, slug, `${locale}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf-8');
  // Case study MDX opens with "# Title", which the page header already shows.
  return raw.replace(/^#\s+.+\n+/, '');
}

/** The heading that opens a case study's collapsible technical section, per locale (VOICE.md). */
export const HOOD_HEADINGS: Record<string, string> = {
  en: 'Under the hood',
  id: 'Di balik layar',
};

export function splitUnderTheHood(mdx: string): { main: string; hood: string | null } {
  const headings = Object.values(HOOD_HEADINGS).join('|');
  const match = new RegExp(`^##\\s+(?:${headings})\\s*$`, 'm').exec(mdx);
  if (!match) return { main: mdx, hood: null };
  const hood = mdx.slice(match.index + match[0].length).trim();
  return { main: mdx.slice(0, match.index).trimEnd(), hood: hood || null };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface TocItem {
  level: 2 | 3;
  text: string;
  slug: string;
}

export function extractHeadings(mdx: string): TocItem[] {
  const items: TocItem[] = [];
  let inFence = false;
  for (const raw of mdx.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = /^(#{2,3})\s+(.*)$/.exec(line);
    if (m) {
      const level = m[1].length as 2 | 3;
      const text = m[2].replace(/[*_`]/g, '').trim();
      items.push({ level, text, slug: slugify(text) });
    }
  }
  return items;
}

export function readingTimeMinutes(mdx: string): number {
  const words = mdx.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
