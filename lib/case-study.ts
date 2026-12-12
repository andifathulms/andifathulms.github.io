/**
 * Pure helpers for the case-study page (app/[locale]/work/[slug]/page.tsx).
 * Server only: slugify comes from lib/content.ts, which imports fs.
 */
import type { CSSProperties } from 'react';
import { slugify } from './content';
import type { ResolvedScreen } from './manifest';

/** media.screens[].detail: a crop in pixels of the screen file (CONTRACTS §3.1). */
export type ScreenDetail = NonNullable<ResolvedScreen['detail']>;

/** The section that holds the decisions, per locale (VOICE.md). */
export const BUILT_HEADINGS: Record<string, string> = {
  en: 'What I built',
  id: 'Yang saya bangun',
};

export interface Decision {
  /** 1-based, the number media.screens[].decision points at. */
  index: number;
  title: string;
  slug: string;
  body: string;
}

export interface Chapter {
  title: string;
  slug: string;
  body: string;
  /** Only for "What I built": the text before the first ### and the decisions. */
  built: { intro: string; decisions: Decision[] } | null;
}

interface Heading {
  line: number;
  level: 2 | 3;
  text: string;
}

/** ## and ### headings outside fenced code, with their line numbers. */
function findHeadings(lines: string[]): Heading[] {
  const out: Heading[] = [];
  let fence = false;
  lines.forEach((raw, line) => {
    const text = raw.trim();
    if (text.startsWith('```')) {
      fence = !fence;
      return;
    }
    if (fence) return;
    const m = /^(#{2,3})\s+(.*)$/.exec(text);
    if (m) out.push({ line, level: m[1].length as 2 | 3, text: m[2].replace(/[*_`]/g, '').trim() });
  });
  return out;
}

/** One ### block per decision, plus the text before the first one. */
export function splitDecisions(section: string): { intro: string; decisions: Decision[] } {
  const lines = section.split('\n');
  const hs = findHeadings(lines).filter((h) => h.level === 3);
  if (hs.length === 0) return { intro: section.trim(), decisions: [] };
  return {
    intro: lines.slice(0, hs[0].line).join('\n').trim(),
    decisions: hs.map((h, k) => ({
      index: k + 1,
      title: h.text,
      slug: slugify(h.text),
      body: lines
        .slice(h.line + 1, k + 1 < hs.length ? hs[k + 1].line : lines.length)
        .join('\n')
        .trim(),
    })),
  };
}

/** The visible part of a case study (Under the hood already split off) as chapters. */
export function splitChapters(main: string): { lead: string; chapters: Chapter[] } {
  const lines = main.split('\n');
  const hs = findHeadings(lines).filter((h) => h.level === 2);
  const builtNames = new Set(Object.values(BUILT_HEADINGS));
  return {
    lead: (hs.length ? lines.slice(0, hs[0].line) : lines).join('\n').trim(),
    chapters: hs.map((h, k) => {
      const body = lines
        .slice(h.line + 1, k + 1 < hs.length ? hs[k + 1].line : lines.length)
        .join('\n')
        .trim();
      return { title: h.text, slug: slugify(h.text), body, built: builtNames.has(h.text) ? splitDecisions(body) : null };
    }),
  };
}

interface Placeable {
  src: string;
  decision?: number;
  detail?: ScreenDetail;
}

/**
 * Where each screen goes: the hero, the figures after the decision they
 * prove, and the rest ("More screens"). Also the lightbox order (each file
 * once) and each file's index in it.
 */
export function placeScreens<S extends Placeable>(gallery: S[], heroSrc: string | null, decisionCount: number) {
  const hero = heroSrc ? gallery.find((s) => s.src === heroSrc) ?? null : null;
  const figuresFor = new Map<number, S[]>();
  for (const s of gallery) {
    if (!s.decision || s.decision > decisionCount) continue;
    // The hero is already on screen; it comes back only as a detail crop.
    if (s === hero && !s.detail) continue;
    figuresFor.set(s.decision, [...(figuresFor.get(s.decision) ?? []), s]);
  }
  const placed = new Set([...figuresFor.values()].flat().map((s) => s.src));
  const more = gallery.filter((s) => s !== hero && !placed.has(s.src));
  const ordered = [
    ...(hero ? [hero] : []),
    ...[...figuresFor.keys()].sort((a, b) => a - b).flatMap((k) => figuresFor.get(k) ?? []),
    ...more,
  ];
  const lightbox: S[] = [];
  const indexOf = new Map<string, number>();
  for (const s of ordered) {
    if (indexOf.has(s.src)) continue;
    indexOf.set(s.src, lightbox.length);
    lightbox.push(s);
  }
  return { hero, figuresFor, more, lightbox, indexOf };
}

export type BuiltBlock<S> =
  | { kind: 'prose'; intro: string | null; withIndex: boolean; decisions: Decision[] }
  | { kind: 'figure'; decision: number; shot: S };

/**
 * "What I built" as a sequence of prose blocks and figures. Prose runs on
 * until a decision has figures; the figures follow that decision. The first
 * block holds the intro and the decision index, so the sticky chapter head
 * stays beside it.
 */
export function planBuiltChapter<S>(
  built: { intro: string; decisions: Decision[] },
  figuresFor: Map<number, S[]>
): BuiltBlock<S>[] {
  const out: BuiltBlock<S>[] = [];
  let block: Extract<BuiltBlock<S>, { kind: 'prose' }> = {
    kind: 'prose',
    intro: built.intro || null,
    withIndex: built.decisions.length > 1,
    decisions: [],
  };
  for (const d of built.decisions) {
    block.decisions.push(d);
    const figures = figuresFor.get(d.index) ?? [];
    if (figures.length === 0) continue;
    out.push(block);
    for (const shot of figures) out.push({ kind: 'figure', decision: d.index, shot });
    block = { kind: 'prose', intro: null, withIndex: false, decisions: [] };
  }
  if (block.intro || block.withIndex || block.decisions.length) out.push(block);
  return out;
}

/**
 * CSS crop of a full screen (no pre-cut files): the frame gets the crop's
 * aspect ratio, the image is scaled and shifted inside it. `box` draws the
 * same rectangle on the locator thumbnail. `d` is in pixels of the file;
 * W and H are the file's pixel size (ResolvedScreen.W / .H).
 */
export function detailCrop(
  d: ScreenDetail,
  W: number,
  H: number
): { aspectRatio: string; img: CSSProperties; box: CSSProperties } {
  const pct = (n: number) => `${+n.toFixed(4)}%`;
  return {
    aspectRatio: `${d.w} / ${d.h}`,
    img: { width: pct((W / d.w) * 100), left: pct((-d.x / d.w) * 100), top: pct((-d.y / d.h) * 100) },
    box: { left: pct((d.x / W) * 100), top: pct((d.y / H) * 100), width: pct((d.w / W) * 100), height: pct((d.h / H) * 100) },
  };
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/**
 * True when a caption is still the placeholder phase 02 seeded from the file
 * name ("sorotan-pengetahuan.webp" → "Sorotan Pengetahuan"). Such a caption
 * names the file, not what the screen proves, so the page doesn't print it as
 * if it were copy; the intake writes the real one.
 */
export function isSeedCaption(src: string, caption: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const stem = (src.split('/').pop() ?? '').replace(/\.[a-z0-9]+$/i, '').replace(/^\d+[_-]/, '');
  return norm(stem) === norm(caption);
}

/** Position in the track, with next/previous wrapping at the ends. */
export function trackPosition<T extends { slug: string }>(
  list: T[],
  slug: string
): { index: number; total: number; next: T | null; prev: T | null; nextIndex: number } {
  const index = list.findIndex((p) => p.slug === slug);
  const total = list.length;
  if (index === -1 || total < 2) return { index, total, next: null, prev: null, nextIndex: -1 };
  const nextIndex = (index + 1) % total;
  return { index, total, next: list[nextIndex], prev: list[(index - 1 + total) % total], nextIndex };
}
