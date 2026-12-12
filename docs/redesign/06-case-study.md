# Phase 6 — The case-study page as a report card

**Goal.** Rebuild `/[locale]/work/[slug]/` so a recruiter gets the whole story in the first screen and every claim sits next to its proof. The boxed At-a-glance panel becomes a masthead fact row; the cropped 16:10 hero becomes a full-width, uncropped plate; metrics become an "In numbers" band; the right-rail TOC and the gold reading bar become a decision index plus a slim running head; screenshots move to the decision they prove (with CSS detail crops and translated captions); the lightbox finally enlarges; "Under the hood" becomes an engineer's spec sheet; the page ends on a next card that keeps the `shot-<slug>` morph and moves left or right with the navigation. Private systems get an honest variant, and printing gives a dossier someone can forward.

- **Depends on:** `00-privacy-and-fixes`, `01-foundations` (tokens, fonts incl. `app/[locale]/work/[slug]/fonts.ts`, `components/ui/*` primitives incl. `PlateFrame`), `02-content-model` (manifest v2 with the `detail`, `decision`, `translation` and `outcomeIsReal` fields already typed, resolved and checked; `statusOf`, `metricOf`, `toCardDTO`, `PrivateCover`, `HoverPrefetchLink`, `/og/<slug>-<locale>.png`, `repos`, the `case_study.walkthrough*` keys), `03-chrome` (site header, back cover, `StatusMark`, `CONTACT.whatsappDisplay`), `04` and `05` (merged before this phase; `case_study.private_line` comes from 05). All merged.
- **Contracts:** `docs/redesign/CONTRACTS.md` is frozen and wins over this file and DESIGN-SPEC on every shared name, prop and key. Primitives are **named** imports; plates that wrap children are `PlateFrame`; `Arrow` takes `direction="forward" | "back"`; covers are `PrivateCover project={toCardDTO(p, locale)}`; a status shows `statusOf(p, locale).label` (or `.word` for the bare word); `StatusMark` is called `<StatusMark status={s.key} label={…} />`. There is no `ProjectCover`, no `labelKey`, no `work.status_*` / `work.cover_*` key, no `--text-prose` and no `--container`.
- **Branch:** `redesign/06-case-study`
- **Files touched:**
  - new: `lib/case-study.ts`, `components/case/FactRow.tsx`, `components/case/CaseHero.tsx`, `components/case/GlanceBand.tsx`, `components/case/DecisionIndex.tsx`, `components/case/DetailFigure.tsx`, `components/case/HoodSheet.tsx`, `components/case/HoodOpener.tsx`, `components/case/NextCard.tsx`, `components/case/RunningHead.tsx`, `components/case/Lightbox.tsx`
  - rewritten: `app/[locale]/work/[slug]/page.tsx`, `components/ScreenshotGallery.tsx`
  - edited: `app/globals.css`, `messages/en.json`, `messages/id.json`, `content/projects/daily-taqwa/meta.json` (values only, merged into the existing screens)
  - deleted: `components/AtAGlance.tsx`, `components/CaseStudyToc.tsx`, `components/ReadingProgress.tsx`, `components/MetricsStrip.tsx` (no image files: phase 00 already deleted every screen that had to go)
  - not touched (owned elsewhere, CONTRACTS §9): `lib/manifest.ts`, `lib/content.ts`, `lib/project.ts`, `lib/site.ts`, `scripts/check-content.mjs`, `components/StatusMark.tsx`, `components/PrivateCover.tsx`, `components/ui/*`, `app/[locale]/work/[slug]/fonts.ts`
- **Size:** L (2 days). Five commits.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (all of it), `docs/redesign/DESIGN-SPEC.md` §2.8, §5.11–5.12, §6.4–6.5, §7, and this file to the end. The visual reference is the mock `case.html` (Daily Taqwa) described in DESIGN-SPEC §6.4.
2. Read the files you will replace: `app/[locale]/work/[slug]/page.tsx`, `components/AtAGlance.tsx`, `components/ScreenshotGallery.tsx`. Read the files you build on: `lib/content.ts`, `lib/manifest.ts` (`Screen`, `ResolvedScreen`, `Project`), `lib/project.ts` (`statusOf`, `metricOf`, `CardDTO`), `components/PrivateCover.tsx`, `components/StatusMark.tsx`, `components/HoverPrefetchLink.tsx`, `components/ui/*`.
3. Read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` ("Add directional motion for navigation") and the `transitionTypes` section of `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`. `transitionTypes` exists since Next 16.2; next-intl's `Link` passes it through.
4. `git switch -c redesign/06-case-study` from an up-to-date `main`.
5. Baseline (all three must pass; save the output):

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

6. **Check what earlier phases built.** Each command must print what is listed. If one doesn't, stop and ask in the PR description; never create the missing piece here.

```bash
ls components/ui/Container.tsx components/ui/Button.tsx components/ui/Sheet.tsx components/ui/PlateFrame.tsx components/ui/Arrow.tsx components/PrivateCover.tsx components/StatusMark.tsx components/HoverPrefetchLink.tsx   # eight files
ls components/ProjectCover.tsx lib/status.ts 2>&1 | grep -c "No such file"                    # 2
grep -n "export const serifItalic" "app/[locale]/work/[slug]/fonts.ts"                       # one line (01)
grep -n "translation?: string\|outcomeIsReal?: boolean\|detail?: { x: number; y: number; w: number; h: number }" lib/manifest.ts   # Screen, ResolvedScreen, ManifestV2 (02)
grep -n "translation: l === 'en'" lib/content.ts                                              # one line (02)
grep -c "whatsappDisplay" lib/site.ts                                                         # 1 (03)
grep -n "export default function StatusMark" -A6 components/StatusMark.tsx                    # status: StatusKey; label: string; tone?; className? (03)
grep -c '"walkthrough_subject"\|"private_line"' messages/en.json messages/id.json            # 2 for each file (02, 05)
grep -n -- '--text-\(display\|standfirst\|result\|h2\|h3\|h4\|body\|small\|label\|ui\|lead\|reading\):' app/globals.css   # all twelve (01)
grep -c -- '--text-prose\|var(--container)' app/globals.css                                  # 0
```

The primitives this file calls, with the props CONTRACTS §2 gives them:

| Primitive (from phase 1) | Called here as | Renders |
| --- | --- | --- |
| `import { Container } from '@/components/ui/Container'` | `<Container className>` | `mx-auto max-w-page px-gutter` (the page width, 1200 px plus gutters) |
| `import { Button } from '@/components/ui/Button'` | `<Button href variant="primary"\|"secondary" className>` | an `<a>` for absolute, `mailto:` and file URLs; a locale `Link` for `/…` paths. Primary = ink fill, secondary = 1 px ink border; 44 px min height |
| `import { Sheet } from '@/components/ui/Sheet'` | `<Sheet interactive className>` | `bg-sheet border border-line`, with the hover/focus border when `interactive` |
| `import { PlateFrame } from '@/components/ui/PlateFrame'` | `<PlateFrame variant="hero" register className>`, `<PlateFrame variant="detail">`, `<PlateFrame variant="card">` | the frame `relative overflow-hidden bg-sheet outline outline-line` (square) plus `FolioMarks` per variant: `hero` native ratio, marks always (hidden below 640 px); `detail` native, no marks; `card` 16:9, marks on hover (parent needs `.group`) |
| `import { Arrow } from '@/components/ui/Arrow'` | `<Arrow direction="forward"\|"back" />` | the `.arrow` / `.arrow-back` span (DESIGN-SPEC §7.2) |

7. The prose size is the token `--text-reading` (`text-reading`, 19 → 20 px, line height 1.66). In Tailwind 4 the class `text-prose` is the **colour** `--color-prose`, never a size. The page width is `max-w-page` / `var(--container-page)`, which already includes the gutters.

Validate on the built site only: `python3 -m http.server 4173 -d out`, then `http://127.0.0.1:4173/en/work/daily-taqwa/`. Browser snippets use the repo's own Playwright devDependency (08 Part A, CONTRACTS §8): run them from the repo root with plain `node -e '…require("playwright")…'`. If `node -e "require('playwright')"` fails, run `npm install` then `npx playwright install chromium`. Never set `NODE_PATH`. Keep helper scripts outside the repo.

---

## Task 1 — Daily Taqwa's screen values (commit 1)

### 1.1 What

Phase 02 already typed, resolved and validated every field this page reads (`media.screens[].W/H`, `decision`, `detail`, `translation`, `outcomeIsReal`; CONTRACTS §3.1). This phase writes **values only**, and only for Daily Taqwa, the reference case study:

- real EN/ID `caption` and `alt` for its four screens,
- `decision` (the 1-based `###` under "What I built" that each screen proves),
- one `detail` crop, in **pixels of the file** `{x, y, w, h}`,
- `translation` (English only) of the Indonesian UI text in each screen. 02 resolves it on `/en/` pages only.

No `outcomeIsReal` is set anywhere in this phase: every case study keeps the "In numbers" label (see the hand-off notes).

Daily Taqwa's screens after 00 and 02 are exactly `beranda.webp` (1600 × 917), `catatan-rilis.webp` (1600 × 916), `dashboard-admin.webp` (1600 × 914) and `admin-pengaturan.webp` (1600 × 915). Phase 00 deleted the others (`2_Peringkat`, `3_Profil`, `4_Pengaturan`, `7_Admin Log Absensi`, `8_Admin Pengguna`) before 02 renamed anything, so there is no `pengaturan.webp` and nothing to `git rm` here. Don't touch any image file.

### 1.2 How

**a) Check the starting state.**

```bash
node -e "const m=require('./content/projects/daily-taqwa/meta.json');console.log(m.media.hero, m.media.screens.map(s=>s.file+':'+s.W+'x'+s.H).sort().join(' '))"
```

prints `beranda.webp admin-pengaturan.webp:1600x915 beranda.webp:1600x917 catatan-rilis.webp:1600x916 dashboard-admin.webp:1600x914`. If a file is missing or another one is listed, stop and ask.

**b) Merge the values into the existing screens.** Run from the repo root. The script changes only the keys named below, keeps every other key 02 wrote (`W`, `H`, `device`, `preview`, `data`, …) and the screens' order, writes the screen keys in 02's order (`file, device, W, H, caption, alt, decision, preview, detail, translation, data`), and never replaces the `media` object.

```bash
node -e '
const fs = require("fs");
const file = "content/projects/daily-taqwa/meta.json";
const m = JSON.parse(fs.readFileSync(file, "utf8"));
const VALUES = {
  "beranda.webp": {
    caption: { en: "The employee home screen on the web portal", id: "Beranda pegawai di portal web" },
    alt: {
      en: "Web portal home: a greeting, today’s progress, a banner pointing to the mobile app, and the five prayer windows at Masjid Negara IKN in WITA",
      id: "Beranda portal web: sapaan, progres hari ini, banner yang mengarahkan ke aplikasi mobile, dan lima jendela waktu salat di Masjid Negara IKN dalam WITA",
    },
    decision: 1,
    detail: { x: 265, y: 330, w: 866, h: 360 },
    translation: "Attendance via the mobile app. Prayer attendance is done in the Daily Taqwa app on your phone.",
  },
  "admin-pengaturan.webp": {
    caption: {
      en: "Admin settings: GPS accuracy limit, prayer windows and the mosque geofence",
      id: "Pengaturan admin: batas akurasi GPS, jendela waktu salat, dan geofence masjid",
    },
    alt: {
      en: "Admin settings: prayer-time method, a 500 m GPS accuracy limit, attendance windows per prayer, and a map of the Masjid Negara geofence, radius 336 m",
      id: "Pengaturan admin: metode waktu salat, batas akurasi GPS 500 m, jendela absen per salat, dan peta geofence Masjid Negara dengan radius 336 m",
    },
    decision: 3,
    translation: "Settings. GPS accuracy limit (metres). Attendance time windows: minutes before and after each prayer. Mosque location (geofence).",
  },
  "catatan-rilis.webp": {
    caption: {
      en: "Release notes: a leaderboard by deputy office, added after launch",
      id: "Catatan rilis: peringkat per kedeputian, ditambahkan setelah peluncuran",
    },
    decision: 5,
    translation: "Release notes. v2.2.0, deputy-office leaderboard and brand identity. The new leaderboard shows every directorate with its top scorer.",
  },
  "dashboard-admin.webp": {
    caption: {
      en: "Admin dashboard: users, today’s check-ins and system settings",
      id: "Dashboard admin: pengguna, presensi hari ini, dan konfigurasi sistem",
    },
  },
};
const ORDER = ["file", "device", "W", "H", "caption", "alt", "decision", "preview", "detail", "translation", "data"];
const seen = new Set();
m.media.screens = m.media.screens.map((s) => {
  const v = VALUES[s.file];
  if (!v) throw new Error("unexpected screen " + s.file);
  seen.add(s.file);
  const merged = { ...s, ...v };
  const out = {};
  for (const k of ORDER) if (merged[k] !== undefined) out[k] = merged[k];
  for (const k of Object.keys(merged)) if (!(k in out)) out[k] = merged[k];
  return out;
});
for (const f of Object.keys(VALUES)) if (!seen.has(f)) throw new Error("missing screen " + f);
fs.writeFileSync(file, JSON.stringify(m, null, 2) + "\n");
console.log("merged", seen.size);
'
```

It prints `merged 4`. `media.hero` stays `beranda.webp`, `media.focus`, `media.privacyReviewed` (owner only) and beranda's `preview` `{x: 265, y: 330, w: 866}` (02's home exhibit crop) stay as they were. The detail crop is the same banner as the preview crop, cut shorter: `{x: 265, y: 330, w: 866, h: 360}` is 16.56 % / 35.99 % / 54.13 % / 39.26 % of the 1600 × 917 file.

**c)** If `npm run media -- daily-taqwa` exists (phase 2), run it once so the thumbs match, then commit what it writes. The screen list doesn't change, so it normally writes nothing.

### 1.3 Acceptance

- `git diff --stat` lists only `content/projects/daily-taqwa/meta.json` (plus thumbs, if 1.2c wrote any). `git status --short public/` shows no deleted file.
- `node -e "const m=require('./content/projects/daily-taqwa/meta.json');console.log(m.media.screens.map(s=>s.file+':'+(s.decision??'-')+':'+(s.detail?Object.values(s.detail).join(','):'-')).sort().join(' '))"` prints `admin-pengaturan.webp:3:- beranda.webp:1:265,330,866,360 catatan-rilis.webp:5:- dashboard-admin.webp:-:-`.
- `node -e "const m=require('./content/projects/daily-taqwa/meta.json');console.log(JSON.stringify(m.media.screens.find(s=>s.file==='beranda.webp').preview))"` prints `{"x":265,"y":330,"w":866}`.
- `npx tsc --noEmit --incremental false` passes; `node scripts/check-content.mjs` passes with no new warning for daily-taqwa.

**Commit 1:** `content(daily-taqwa): screen captions, decisions, a detail crop and translations`

---

## Task 2 — Pure helpers (`lib/case-study.ts`) (commit 2)

### 2.1 What

Splitting the MDX into chapters and decisions (`splitDecisions`), deciding which screen goes after which decision, the CSS crop maths, and the position in the track. Server only: it imports `slugify` from `lib/content.ts`, which imports `fs`.

### 2.2 How

Create `lib/case-study.ts`:

```ts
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
```

### 2.3 Acceptance

`npx tsc --noEmit --incremental false` passes. Quick check of the crop maths (Daily Taqwa's detail, expected numbers from the mock):

```bash
npx tsx -e "import('./lib/case-study.ts').then(m=>console.log(m.detailCrop({x:265,y:330,w:866,h:360},1600,917)))" 2>/dev/null || echo "tsx not installed: the build exercises it"
```

Expected: `aspectRatio: '866 / 360'` (2.406, the mock's 866 / 360), `img: { width: '184.7575%', left: '-30.6005%', top: '-91.6667%' }`, `box: { left: '16.5625%', top: '35.9869%', width: '54.125%', height: '39.2585%' }`.

---

## Task 3 — Components (commit 2, continued)

All server components unless marked client. Client components never import `lib/content.ts` or `lib/case-study.ts`; they get plain props.

### 3.1 `StatusMark` (exists from phase 03; don't create or change it)

Every status glyph on this page is 03's `components/StatusMark.tsx` (CONTRACTS §4): `import StatusMark from '@/components/StatusMark'`, called as `<StatusMark status={s.key} label={…} />` with `s = statusOf(p, locale)`. Never pass the status object as `status`. The glyph comes from the key inside StatusMark; this phase derives nothing.

### 3.2 `components/case/FactRow.tsx` (replaces `AtAGlance`)

The masthead `dl`: Status · Primary users · My role · Built, then the actions. Every action leads somewhere real: no button for a missing URL, no GitHub button for a private repo, no ↗ glyphs. At most one filled button (only for a public live site).

```tsx
import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import { CONTACT } from '@/lib/site';
import { hostOf } from '@/lib/case-study';
import { Button } from '@/components/ui/Button';
import StatusMark from '@/components/StatusMark';

interface Action {
  href: string;
  label: string;
  primary?: boolean;
  hint?: string;
}

export default async function FactRow({ project, locale }: { project: Project; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const l = locale === 'id' ? 'id' : 'en';
  const status = statusOf(project, locale);

  // The status line: the project's own note first, else the release state.
  // The mark under it shows the bare status word (status.word), so the note never appears twice.
  const release =
    status.note ??
    (status.key === 'staging'
      ? t('release_staging')
      : status.key === 'private' || status.key === 'unreleased'
        ? t('release_waiting')
        : t('release_production'));

  const actions: Action[] = [];
  if (status.key === 'live' && status.url) {
    actions.push({ href: status.url, label: t('view_live'), primary: true });
  } else if (status.key === 'registration' && status.url) {
    actions.push({ href: status.url, label: t('view_live'), hint: t('access_registration_hint') });
  } else if (status.key === 'internal' && status.url) {
    actions.push({
      href: status.url,
      label: t('staff_signin'),
      hint: project.track === 'government' ? t('login_hint', { host: hostOf(status.url) }) : t('access_internal_hint'),
    });
  } else if (status.key === 'staging' && status.url) {
    actions.push({ href: status.url, label: t('view_staging'), hint: t('staging_hint') });
  } else if (project.track === 'government' || status.key === 'private') {
    // Nothing to open: offer a walkthrough instead of a dead link.
    actions.push({
      href: `mailto:${CONTACT.email}?subject=${encodeURIComponent(t('walkthrough_subject', { title: project.title }))}`,
      label: t('walkthrough'),
    });
  }
  for (const repo of project.repos.filter((r) => r.public)) {
    actions.push({
      href: repo.url,
      label: repo.label ? t('view_repo', { label: repo.label[l] || repo.label.en }) : t('view_github'),
    });
  }

  const launched = project.dates.launched
    ? new Intl.DateTimeFormat(l === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
        new Date(`${project.dates.launched}T00:00:00`)
      )
    : null;

  return (
    <div className="cs-facts">
      <dl>
        <div>
          <dt>{t('status_note_label')}</dt>
          <dd>
            <span className="block">{release}</span>
            <StatusMark className="mt-1" status={status.key} label={status.word} />
          </dd>
        </div>
        <div>
          <dt>{t('primary_users')}</dt>
          <dd>{project.glance.for}</dd>
        </div>
        <div>
          <dt>{t('role')}</dt>
          <dd>{project.role}</dd>
        </div>
        <div>
          <dt>{t('timeframe')}</dt>
          <dd>
            <span className="tabular-nums">{project.timeframe}</span>
            {launched && <span className="block text-muted">{t('live_since', { date: launched })}</span>}
          </dd>
        </div>
      </dl>
      {actions.length > 0 && (
        <div className="cs-actions" data-print-hide>
          {actions.map((a) => (
            <div key={a.href + a.label} className="flex flex-col gap-1.5">
              <Button href={a.href} variant={a.primary ? 'primary' : 'secondary'} className="w-full justify-center text-small">
                {a.label}
              </Button>
              {a.hint && <span className="text-label leading-snug text-subtle">{a.hint}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### 3.3 `components/case/CaseHero.tsx`

Full container width, the file's own ratio (no `object-cover`, nothing cut), folio marks that register once, `shot-<slug>` on the image box, opens the lightbox at index 0. Caption plus the host on the right.

```tsx
import { ViewTransition } from 'react';
import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { PlateFrame } from '@/components/ui/PlateFrame';

export default function CaseHero({
  slug,
  shot,
  host,
  enlargeLabel,
}: {
  slug: string;
  shot: ResolvedScreen;
  host: string | null;
  enlargeLabel: string;
}) {
  return (
    <figure className="cs-hero" data-device={shot.device}>
      {/* hero: native ratio, folio marks always (hidden below 640 px), register once per tab */}
      <PlateFrame variant="hero" register className="cs-hero-plate">
        <ViewTransition name={`shot-${slug}`} share="morph" default="none">
          <a href={shot.src} data-lightbox={0} aria-label={enlargeLabel} className="block">
            <Image
              src={shot.src}
              width={shot.W}
              height={shot.H}
              alt=""
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1296px) 1200px, 100vw"
              className="cs-hero-img"
            />
          </a>
        </ViewTransition>
      </PlateFrame>
      <figcaption className="mt-[1.125rem] flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-muted">
        <span>
          <strong className="font-semibold text-ink">{shot.caption}</strong>
          {shot.translation && <span className="cs-tr">“{shot.translation}”</span>}
        </span>
        {host && <span className="ms-auto">{host}</span>}
      </figcaption>
    </figure>
  );
}
```

The link's accessible name is `enlargeLabel` (built from the screen's `alt` in the page), so the image itself has `alt=""`. `shot.translation` is `undefined` on `/id/` pages (02 resolves it for `en` only), so the italic line appears in English only.

### 3.4 `components/case/GlanceBand.tsx` (replaces `MetricsStrip` and half of `AtAGlance`)

```tsx
import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';

export default async function GlanceBand({ project, locale }: { project: Project; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  // outcomeIsReal (CONTRACTS §3.1): the `outcome` metric is a real outcome, so the
  // band says "Outcome" and that metric leads. Otherwise "In numbers", metrics in
  // manifest order. `outcome` may be "result" (a sentence): then nothing is reordered.
  const real = project.outcomeIsReal === true;
  const first = real && typeof project.outcome === 'number' && project.metrics[project.outcome] ? project.outcome : null;
  const metrics =
    first === null ? project.metrics : [project.metrics[first], ...project.metrics.filter((_, i) => i !== first)];

  return (
    <section aria-labelledby="at-a-glance" className="cs-glance grid grid-cols-12 items-start gap-x-(--col-gap) pt-(--section)">
      <h2 id="at-a-glance" className="col-span-12 font-heading text-h2 font-normal text-ink lg:col-span-3">
        {t('at_a_glance')}
      </h2>
      <div className="col-span-12 mt-4 lg:col-span-9 lg:mt-0">
        {project.glance.result && (
          <p className="max-w-[34ch] text-balance font-heading text-result text-ink">{project.glance.result}</p>
        )}
        {metrics.length > 0 && (
          <>
            <p className="mt-7 text-label font-semibold text-ink">
              {real ? t('outcome_label') : t('in_numbers')}
            </p>
            <ul className="mt-2 grid border-t border-ink sm:grid-cols-2 sm:gap-x-(--col-gap)">
              {metrics.map((m) => (
                <li
                  key={`${m.value}|${m.label}`}
                  className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-line py-4 sm:grid-cols-[7rem_minmax(0,1fr)]"
                >
                  {/* Long values ("57 OLL, 21 PLL") drop a size so they never wrap. */}
                  <span
                    className={`font-heading leading-none tracking-[-0.015em] text-ink tabular-nums ${
                      [...m.value].length > 6 ? 'text-h4' : 'text-[1.875rem]'
                    }`}
                  >
                    {m.value}
                  </span>
                  <span className="text-small text-muted">{m.label}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {project.skills.length > 0 && (
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="text-label font-medium text-subtle">{t('skills')}</span>
            <ul className="flex flex-wrap gap-2">
              {project.skills.map((s) => (
                <li key={s} className="rounded-control bg-sunk px-2.5 py-1 text-small text-ink">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        {project.techStack.length > 0 && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-2" data-print-hide>
            <span className="text-label font-medium text-subtle">{t('built_with')}</span>
            <ul className="flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <li key={tech}>
                  <HoverPrefetchLink
                    href={`/lab?q=${encodeURIComponent(tech)}`}
                    className="inline-flex items-center rounded-control border border-line-strong px-2.5 py-1 text-small text-ink no-underline transition-colors duration-(--dur-hover) hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:min-h-touch"
                  >
                    {tech}
                  </HoverPrefetchLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
```

### 3.5 `components/case/DecisionIndex.tsx`

```tsx
import type { Decision } from '@/lib/case-study';

/** "Key decisions": the ### headings of What I built as anchor rows. No numbers, no arrows. */
export default function DecisionIndex({ decisions, label }: { decisions: Decision[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-10 font-sans">
      <p className="text-label font-semibold text-ink">{label}</p>
      <ol className="mt-2 border-t border-ink">
        {decisions.map((d) => (
          <li key={d.slug}>
            <a
              href={`#${d.slug}`}
              className="flex min-h-12 items-center border-b border-line px-2 py-2 text-body font-medium leading-snug text-ink no-underline transition-colors duration-(--dur-hover) hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              {d.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

### 3.6 `components/case/DetailFigure.tsx` (`DetailFigure` and `PlateFigure`)

`DetailFigure`: a CSS crop of the full screen (same file as elsewhere, so no extra download), a locator thumbnail with an ink box showing where the crop sits, caption, and the italic English translation. `PlateFigure`: the whole screen at its own ratio. Both open the lightbox.

```tsx
import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { detailCrop, type ScreenDetail } from '@/lib/case-study';
import { PlateFrame } from '@/components/ui/PlateFrame';

interface FigureProps {
  shot: ResolvedScreen;
  id: string;
  lightboxIndex: number;
  /** Accessible name of the enlarge link, built from the screen's alt. */
  enlargeLabel: string;
  /** The bold line of the caption. */
  lead: string;
  /** "Demo data" / "Names and IDs blurred", or null. */
  dataNote: string | null;
}

function AsideText({ lead, shot, dataNote }: Pick<FigureProps, 'lead' | 'shot' | 'dataNote'>) {
  return (
    <>
      <b>{lead}</b>
      {shot.translation && <span className="cs-tr">“{shot.translation}”</span>}
      {dataNote && <span className="mt-2 block text-label text-subtle">{dataNote}</span>}
    </>
  );
}

export function DetailFigure({ detail, ...props }: FigureProps & { detail: ScreenDetail }) {
  const { shot, id, lightboxIndex, enlargeLabel } = props;
  const crop = detailCrop(detail, shot.W, shot.H);
  return (
    <figure className="cs-fig" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="cs-fig-aside">
        <span aria-hidden="true" className="cs-locator">
          <Image src={shot.src} width={shot.W} height={shot.H} alt="" loading="lazy" sizes="18rem" />
          <i style={crop.box} />
        </span>
        <AsideText {...props} />
      </figcaption>
      <div className="cs-fig-main">
        <a
          href={shot.src}
          data-lightbox={lightboxIndex}
          aria-label={enlargeLabel}
          className="cs-detail"
          style={{ aspectRatio: crop.aspectRatio }}
        >
          <Image
            src={shot.src}
            width={shot.W}
            height={shot.H}
            alt=""
            loading="lazy"
            sizes="(min-width: 1024px) 56rem, 100vw"
            className="cs-crop-img"
            style={crop.img}
          />
        </a>
      </div>
    </figure>
  );
}

export function PlateFigure(props: FigureProps) {
  const { shot, id, lightboxIndex, enlargeLabel } = props;
  return (
    <figure className="cs-fig" aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="cs-fig-aside">
        <AsideText {...props} />
      </figcaption>
      <div className="cs-fig-main" data-device={shot.device}>
        <PlateFrame variant="detail">
          <a href={shot.src} data-lightbox={lightboxIndex} aria-label={enlargeLabel} className="block">
            <Image
              src={shot.src}
              width={shot.W}
              height={shot.H}
              alt=""
              loading="lazy"
              sizes="(min-width: 1024px) 56rem, 100vw"
              className="block h-auto w-full"
            />
          </a>
        </PlateFrame>
      </div>
    </figure>
  );
}
```

The locator uses the full screen file (`shot.src`), never `thumb`: thumbs are cropped to 16:9 at `media.focus`, so the box would land in the wrong place. The crop's frame (`.cs-detail`) is drawn by this phase's CSS, not by `PlateFrame`, because its aspect ratio comes from the crop.

### 3.7 `components/case/HoodSheet.tsx` and `HoodOpener.tsx` (client)

"Under the hood" stays closed by default. The summary row names it; open, it starts with a four-row spec (stack, code, built, team) and then the MDX notes in two columns.

`components/case/HoodSheet.tsx`:

```tsx
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Project } from '@/lib/manifest';

export default async function HoodSheet({
  id,
  project,
  locale,
  children,
}: {
  id: string;
  project: Project;
  locale: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const l = locale === 'id' ? 'id' : 'en';
  const repos = project.repos.filter((r) => r.public);
  const team = project.team === 1 ? t('team_solo') : project.team ? t('team_n', { n: project.team }) : null;
  const dt = 'font-medium text-subtle';

  return (
    <section aria-labelledby={`${id}-h`} data-chapter={t('under_the_hood')} className="cs-chapter cs-hood-section">
      <div className="cs-hood-wrap">
        <details id={id} data-print-open className="cs-hood group border-y border-t-ink border-b-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <h2 id={`${id}-h`} className="font-heading text-h3 font-normal text-ink">
                {t('under_the_hood')}
              </h2>
              <span className="mt-1 block text-label text-subtle">{t('under_the_hood_hint')}</span>
            </span>
            <span
              aria-hidden="true"
              className="font-heading text-h3 leading-none text-ink transition-transform duration-(--dur-state) group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <div className="cs-hood-body pb-6">
            <dl className="grid gap-x-(--col-gap) gap-y-3 border-t border-line py-4 text-small sm:grid-cols-[8rem_minmax(0,1fr)]">
              <dt className={dt}>{t('stack')}</dt>
              <dd className="text-ink">{project.techStack.join(', ')}</dd>
              <dt className={dt}>{t('code_label')}</dt>
              <dd className="text-ink">
                {repos.length === 0
                  ? t('code_private')
                  : repos.map((repo, i) => (
                      <span key={repo.url}>
                        {i > 0 && ', '}
                        <a href={repo.url} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                          {repo.label?.[l] || repo.url.replace(/^https:\/\/github\.com\//, '')}
                        </a>
                      </span>
                    ))}
              </dd>
              <dt className={dt}>{t('timeframe')}</dt>
              <dd className="text-ink">
                {project.timeframe} · {project.role}
              </dd>
              {team && (
                <>
                  <dt className={dt}>{t('team_label')}</dt>
                  <dd className="text-ink">{team}</dd>
                </>
              )}
            </dl>
            <div className="cs-hood-notes">{children}</div>
          </div>
        </details>
      </div>
    </section>
  );
}
```

`components/case/HoodOpener.tsx`:

```tsx
'use client';

import { useEffect } from 'react';

/**
 * Opens "Under the hood" when the URL points at it (or at anything inside
 * it), and expands every details[data-print-open] while printing so the
 * engineer's notes reach paper. Renders nothing.
 */
export default function HoodOpener({ id }: { id: string }) {
  useEffect(() => {
    const details = document.getElementById(id) as HTMLDetailsElement | null;
    if (!details) return;

    const openForHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      const target = document.getElementById(hash);
      if (target && (target === details || details.contains(target)) && !details.open) {
        details.open = true;
        target.scrollIntoView();
      }
    };
    openForHash();
    window.addEventListener('hashchange', openForHash);

    let reopened: HTMLDetailsElement[] = [];
    const beforePrint = () => {
      reopened = Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-print-open]:not([open])'));
      for (const d of reopened) d.open = true;
    };
    const afterPrint = () => {
      for (const d of reopened) d.open = false;
      reopened = [];
    };
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('hashchange', openForHash);
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, [id]);

  return null;
}
```

### 3.8 `components/case/NextCard.tsx`

The card's plate carries `shot-<next>` so it morphs into the next hero; its link is tagged `nav-forward`. "Previous" is a text link (no plate, so no second morph) tagged `nav-back`, as is "All n …". At the end of a track, next wraps to the first item. Print and the lab/work index link live in the row under the card.

```tsx
import { ViewTransition } from 'react';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import type { Project, Track } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import { toCardDTO } from '@/lib/content';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import PrivateCover from '@/components/PrivateCover';
import PrintButton from '@/components/PrintButton';
import StatusMark from '@/components/StatusMark';
import { Arrow } from '@/components/ui/Arrow';
import { PlateFrame } from '@/components/ui/PlateFrame';
import { Sheet } from '@/components/ui/Sheet';

export default async function NextCard({
  next,
  prev,
  nextPosition,
  total,
  track,
  locale,
}: {
  next: Project;
  prev: Project | null;
  /** 1-based position of `next` in its track. */
  nextPosition: number;
  total: number;
  track: Track;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: 'case_study' });
  const ta = await getTranslations({ locale, namespace: 'a11y' });
  const isGov = track === 'government';
  const status = statusOf(next, locale);
  const thumb = next.thumb ?? next.hero;
  const quietLink =
    'inline-flex min-h-touch items-center gap-1.5 text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

  return (
    <nav aria-label={t('more_in_track')} className="cs-next pt-(--section)">
      <Sheet
        interactive
        className="group relative grid grid-cols-12 items-center gap-x-(--col-gap) p-[clamp(1.25rem,0.6rem+2.6vw,2.5rem)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-[3px] has-[a:focus-visible]:outline-ink"
      >
        <div className="col-span-12 md:col-span-5">
          {/* card: 16:9 frame, folio marks on hover of the Sheet (.group) */}
          <PlateFrame variant="card">
            <ViewTransition name={`shot-${next.slug}`} share="morph" default="none">
              <div className="absolute inset-0">
                {thumb ? (
                  <Image src={thumb} alt="" fill sizes="(min-width: 768px) 30rem, 100vw" className="object-cover object-left-top" />
                ) : (
                  <PrivateCover project={toCardDTO(next, locale)} size="md" fill instance="next" />
                )}
              </div>
            </ViewTransition>
          </PlateFrame>
        </div>
        <div className="col-span-12 mt-5 md:col-span-6 md:col-start-7 md:mt-0">
          <p className="text-label font-medium text-subtle">
            {t(isGov ? 'next_in_gov' : 'next_in_lab', { i: nextPosition, n: total })}
          </p>
          <h3 className="mt-2 font-heading text-h3 font-normal text-ink">
            <HoverPrefetchLink
              href={`/work/${next.slug}`}
              transitionTypes={['nav-forward']}
              className="no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
            >
              {next.title} <Arrow direction="forward" />
            </HoverPrefetchLink>
          </h3>
          <p className="mt-3 max-w-[34rem] text-body text-prose">{next.tagline}</p>
          <p className="mt-4">
            <StatusMark status={status.key} label={status.label} />
          </p>
        </div>
      </Sheet>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-small">
        {prev && prev.slug !== next.slug ? (
          <HoverPrefetchLink href={`/work/${prev.slug}`} transitionTypes={['nav-back']} className={`group ${quietLink}`}>
            <Arrow direction="back" />
            {t('previous', { title: prev.title })}
          </HoverPrefetchLink>
        ) : (
          <span />
        )}
        <span className="flex flex-wrap items-center gap-x-6">
          <HoverPrefetchLink href={isGov ? '/work' : '/lab'} transitionTypes={['nav-back']} className={quietLink}>
            {t(isGov ? 'all_gov' : 'all_lab', { n: total })}
          </HoverPrefetchLink>
          <PrintButton label={ta('print')} variant="quiet" />
        </span>
      </div>
    </nav>
  );
}
```

### 3.9 `components/case/RunningHead.tsx` (client; replaces `CaseStudyToc` and `ReadingProgress`)

Appears once the masthead has scrolled away: title · current chapter · reading time · "Contents ▾" (a native popover with 44 px rows). The progress rule is CSS (`animation-timeline: scroll()`, Task 4). The chapter comes from `[data-chapter]` sections and is recomputed every frame while scrolling, so it stays right when scrolling up.

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';

export interface ContentsItem {
  slug: string;
  text: string;
  level: 2 | 3;
}

interface Props {
  title: string;
  /** "5 min read", already localised. */
  readingTime: string;
  contentsLabel: string;
  items: ContentsItem[];
}

export default function RunningHead({ title, readingTime, contentsLabel, items }: Props) {
  const [on, setOn] = useState(false);
  const [chapter, setChapter] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Show the bar once the masthead has scrolled up and out of view.
  useEffect(() => {
    const masthead = document.querySelector('[data-masthead]');
    if (!masthead) return;
    const io = new IntersectionObserver(([entry]) => {
      setOn(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(masthead);
    return () => io.disconnect();
  }, []);

  // The chapter being read: the last [data-chapter] section whose top has
  // passed under the bar.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
    if (sections.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = document.getElementById('site-header');
      const line = (header ? header.getBoundingClientRect().bottom : 64) + 44 + 8;
      let current = '';
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= line) current = s.dataset.chapter ?? '';
      }
      setChapter(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Place the popover under its button (popovers live in the top layer).
  useEffect(() => {
    const pop = popRef.current;
    const button = buttonRef.current;
    if (!pop || !button) return;
    const place = (e: Event) => {
      if ((e as ToggleEvent).newState !== 'open') return;
      const r = button.getBoundingClientRect();
      pop.style.top = `${Math.round(r.bottom + 4)}px`;
      pop.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
    };
    pop.addEventListener('beforetoggle', place);
    return () => pop.removeEventListener('beforetoggle', place);
  }, []);

  // Close the popover when the bar hides.
  useEffect(() => {
    if (!on && popRef.current?.matches(':popover-open')) popRef.current.hidePopover();
  }, [on]);

  return (
    <nav aria-label={contentsLabel} inert={!on} data-on={on ? '' : undefined} className="cs-running">
      <div className="cs-running-row">
        <b className="min-w-0 truncate font-heading text-base font-normal text-ink">{title}</b>
        <span data-running-chapter className="hidden min-w-0 truncate text-label text-muted sm:inline">
          {chapter}
        </span>
        <span className="ms-auto flex shrink-0 items-center gap-4 text-label text-muted">
          <span className="hidden sm:inline">{readingTime}</span>
          <button
            ref={buttonRef}
            type="button"
            popoverTarget="cs-contents"
            className="inline-flex min-h-touch items-center gap-1 font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {contentsLabel}
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>
        </span>
      </div>
      <span aria-hidden="true" className="cs-progress" />
      <div id="cs-contents" ref={popRef} popover="auto" className="cs-contents">
        <ul>
          {items.map((item) => (
            <li key={item.slug}>
              <a
                href={`#${item.slug}`}
                onClick={() => popRef.current?.hidePopover()}
                className={`flex min-h-touch items-center px-4 py-2 text-ink no-underline hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
                  item.level === 3 ? 'ps-8 text-small' : 'text-body font-medium'
                }`}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
```

(This file was lint-checked against the repo's ESLint config while the plan was written: the setState calls sit in observer and scroll callbacks, which `react-hooks/set-state-in-effect` allows.)

### 3.10 `components/case/Lightbox.tsx` (client) and `components/ScreenshotGallery.tsx` (rewritten, server)

One lightbox per page. Any element with `data-lightbox="<index>"` opens it (event delegation), so the hero and every figure stay server components and work as plain links to the image file without JavaScript. It keeps the native `<dialog>.showModal()` (focus trap, Esc, inert page, focus return). It enlarges for real: on pointer screens, one image at its own pixel size, capped at `min(96vw, 1600px)` wide and the viewport height minus the controls; on touch screens, every screen in a swipeable scroll-snap track, pinch zoom left on.

`components/case/Lightbox.tsx`:

```tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export interface LightboxShot {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

export interface LightboxLabels {
  dialog: string;
  close: string;
  prev: string;
  next: string;
  /** Raw "{current} of {total}"; filled in here. */
  counter: string;
  hintKeys: string;
  hintTouch: string;
}

export default function Lightbox({ shots, labels }: { shots: LightboxShot[]; labels: LightboxLabels }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const total = shots.length;

  const close = useCallback(() => setIndex(null), []);
  const go = useCallback(
    (step: number) => setIndex((i) => (i === null ? null : (i + step + total) % total)),
    [total]
  );

  // Delegated opener: [data-lightbox="<index>"] anywhere on the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const opener = (e.target as Element | null)?.closest<HTMLElement>('[data-lightbox]');
      if (!opener) return;
      const i = Number(opener.dataset.lightbox);
      if (!Number.isInteger(i) || !shots[i]) return;
      e.preventDefault();
      setIndex(i);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [shots]);

  // Open and close the native dialog.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index === null) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    const item = trackRef.current?.children[index] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
  }, [index]);

  // Arrow keys move between screens.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    dialog.addEventListener('keydown', onKey);
    return () => dialog.removeEventListener('keydown', onKey);
  }, [index, go]);

  // Touch track: keep the counter in step with swiping.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || index === null) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setIndex(Number((entry.target as HTMLElement).dataset.i));
        }
      },
      { root: track, threshold: 0.6 }
    );
    for (const child of Array.from(track.children)) io.observe(child);
    return () => io.disconnect();
  }, [index === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const shot = index === null ? null : shots[index];
  const counter =
    index === null ? '' : labels.counter.replace('{current}', String(index + 1)).replace('{total}', String(total));

  return (
    <dialog
      ref={dialogRef}
      aria-label={labels.dialog}
      onClose={close}
      className="cs-lightbox m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0 text-ink"
    >
      {shot && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-(--gutter) py-2">
            <span className="text-label text-muted tabular-nums">{counter}</span>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="inline-flex min-h-touch items-center rounded-control border border-ink px-4 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink"
            >
              {labels.close}
            </button>
          </div>

          <div className="hidden min-h-0 flex-1 items-center justify-center px-(--gutter) pointer-fine:flex">
            <Image
              key={shot.src}
              src={shot.src}
              width={shot.width}
              height={shot.height}
              alt={shot.alt}
              className="block h-auto max-h-[calc(100dvh-9.5rem)] w-auto max-w-[min(96vw,1600px)] object-contain outline outline-1 outline-line"
            />
          </div>

          <ul
            ref={trackRef}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain pointer-fine:hidden"
          >
            {shots.map((s, i) => (
              <li key={s.src} data-i={i} className="flex w-full shrink-0 snap-center items-center justify-center px-3">
                <Image
                  src={s.src}
                  width={s.width}
                  height={s.height}
                  alt={s.alt}
                  loading={Math.abs(i - (index ?? 0)) <= 1 ? 'eager' : 'lazy'}
                  className="block h-auto max-h-full w-full object-contain"
                />
              </li>
            ))}
          </ul>

          <div className="px-(--gutter) pb-3 pt-2">
            <p className="text-center text-small text-prose">{shot.caption}</p>
            <div className="mt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => go(-1)}
                className="inline-flex min-h-touch items-center gap-1.5 px-2 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span aria-hidden="true">←</span> {labels.prev}
              </button>
              <span className="hidden text-label text-subtle pointer-fine:inline">{labels.hintKeys}</span>
              <span className="text-label text-subtle pointer-fine:hidden">{labels.hintTouch}</span>
              <button
                type="button"
                onClick={() => go(1)}
                className="inline-flex min-h-touch items-center gap-1.5 px-2 text-ui font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {labels.next} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
```

Replace the whole of `components/ScreenshotGallery.tsx` with this server component (the "More screens" strip; no "View all" button, no lowercase mono labels):

```tsx
import Image from 'next/image';
import type { ResolvedScreen } from '@/lib/manifest';
import { PlateFrame } from '@/components/ui/PlateFrame';

/**
 * Screens no decision claims, after the story. Each tile is a link to the
 * file that the page's Lightbox intercepts (data-lightbox).
 */
export default function ScreenshotGallery({
  shots,
  title,
  indexOf,
  enlarge,
  dataNote,
}: {
  shots: ResolvedScreen[];
  title: string;
  indexOf: Map<string, number>;
  enlarge: (alt: string) => string;
  dataNote: (shot: ResolvedScreen) => string | null;
}) {
  return (
    <section aria-labelledby="more-screens" data-chapter={title} className="cs-chapter">
      <h2 id="more-screens" className="cs-chapter-h">
        {title}
      </h2>
      <ul className="cs-more grid gap-x-(--col-gap) gap-y-8 sm:grid-cols-2">
        {shots.map((s) => {
          const note = dataNote(s);
          const mobile = s.device === 'mobile';
          return (
            <li key={s.src}>
              <figure className="group">
                {/* detail: native frame (the tile's own aspect class sets the height); marks on hover of the figure (.group) */}
                <PlateFrame variant="detail" marks="hover">
                  <a href={s.src} data-lightbox={indexOf.get(s.src)} aria-label={enlarge(s.alt)} className="block">
                    <Image
                      src={s.thumb ?? s.src}
                      width={mobile ? 360 : 800}
                      height={mobile ? 780 : 450}
                      alt=""
                      loading="lazy"
                      sizes="(min-width: 1024px) 28rem, (min-width: 640px) 50vw, 100vw"
                      className={`block w-full object-cover object-top ${mobile ? 'aspect-[360/780]' : 'aspect-video'}`}
                    />
                  </a>
                </PlateFrame>
                <figcaption className="mt-3 text-small text-muted">
                  {s.caption}
                  {note && <span className="block text-label text-subtle">{note}</span>}
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
```

### 3.11 Acceptance (components)

`npx tsc --noEmit --incremental false` and `npm run lint` pass with all files above in place (the page still uses the old components until Task 5; that's fine).

---

## Task 4 — CSS (commit 3)

### 4.1 What

The case-study layout, reading typography, figures, running head, lightbox, directional page moves and the print sheet. It goes in `app/globals.css` (one Tailwind compile, so the theme variables it reads are always emitted). Layout rules sit in `@layer components`, so any Tailwind utility on the same element still wins.

### 4.2 How

**a)** Append to the end of `app/globals.css`:

```css
/* ------------------------------------------------------------------------
   Case study (phase 06). Classes are prefixed cs-. Tokens only.
   ------------------------------------------------------------------------ */
@layer components {
  /* Masthead fact row: 4 facts + actions at ≥1100; 4 + an actions row below;
     2 × 2 + full-width actions under 640. */
  .cs-facts {
    margin-top: clamp(1.5rem, 1rem + 1.6vw, 2.25rem);
    display: grid;
    grid-template-columns: minmax(0, 8.4fr) minmax(0, 2.2fr);
    column-gap: var(--col-gap);
    row-gap: 1rem;
    align-items: start;
    border-top: 1px solid var(--color-ink);
    border-bottom: 1px solid var(--color-line);
    padding-block: 1rem 1.125rem;
  }
  .cs-facts dl {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) minmax(0, 1.8fr) minmax(0, 1.6fr);
    column-gap: var(--col-gap);
    row-gap: 1rem;
  }
  .cs-facts dt { font-size: var(--text-label); font-weight: 500; color: var(--color-subtle); }
  .cs-facts dd { margin-top: 0.3rem; font-size: var(--text-small); line-height: 1.45; color: var(--color-ink); }
  .cs-actions { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (max-width: 1099px) {
    .cs-facts { grid-template-columns: minmax(0, 1fr); }
    .cs-actions { flex-direction: row; flex-wrap: wrap; }
  }
  @media (max-width: 639px) {
    .cs-facts dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .cs-actions > * { flex: 1 1 100%; }
  }

  /* Hero plate: full width, the file's own ratio. */
  .cs-hero { margin-top: clamp(2.25rem, 1.6rem + 2.2vw, 3.25rem); }
  .cs-hero-img { display: block; width: 100%; height: auto; }
  .cs-hero[data-device='mobile'] .cs-hero-plate { max-width: 24rem; margin-inline: auto; }
  @media (max-width: 639px) {
    .cs-hero { margin-inline: calc(var(--gutter) * -1); }
    .cs-hero .fm { display: none; }
    .cs-hero figcaption { padding-inline: var(--gutter); }
  }

  /* Reading: chapter heads hang in cols 1–3, prose in cols 4–10 at the measure. */
  .cs-reading { padding-top: var(--section); }
  .cs-chapter {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--col-gap);
    align-items: start;
  }
  .cs-chapter + .cs-chapter { margin-top: clamp(3rem, 2.4rem + 2.4vw, 4.5rem); }
  /* Sticky inside its own grid area (row 1): it stays beside the first prose
     block and lets go before the first figure, whose caption uses cols 1–3. */
  .cs-chapter-h {
    grid-column: 1 / span 3;
    position: sticky;
    top: calc(var(--header-h) + 3.75rem);
    scroll-margin-top: calc(var(--header-h) + 3.75rem);
    font-family: var(--font-heading);
    font-size: var(--text-h2);
    font-weight: 400;
    line-height: 1.12;
    letter-spacing: -0.012em;
    color: var(--color-ink);
    text-wrap: balance;
  }
  .cs-block { grid-column: 4 / span 7; }
  .cs-more { grid-column: 4 / span 9; }
  .cs-hood-wrap { grid-column: 4 / span 9; }

  .cs-prose {
    max-width: var(--measure);
    font-family: var(--font-heading);
    font-size: var(--text-reading);
    line-height: var(--text-reading--line-height, 1.66);
    color: var(--color-prose);
    text-wrap: pretty;
  }
  .cs-prose > * + * { margin-top: 1.05em; }
  .cs-prose h3 {
    margin-top: 2.75rem;
    margin-bottom: 0.75rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--color-line);
    font-family: var(--font-sans);
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.35;
    color: var(--color-ink);
    text-wrap: balance;
    scroll-margin-top: calc(var(--header-h) + 3.75rem);
  }
  .cs-prose h3 + * { margin-top: 0; }
  .cs-prose a:not([class]) {
    color: var(--color-ink);
    text-decoration-line: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }
  .cs-prose a:not([class]):hover { text-decoration-thickness: 2px; }
  .cs-prose :where(ul, ol):not([class]) { padding-left: 1.25em; }
  .cs-prose ul:not([class]) { list-style: disc; }
  .cs-prose ol:not([class]) { list-style: decimal; }
  .cs-prose :where(ul, ol):not([class]) > li + li { margin-top: 0.4em; }
  .cs-prose li::marker { color: var(--color-subtle); }
  .cs-prose strong { font-weight: 600; color: var(--color-ink); }
  .cs-prose :where(em, i), .cs-tr {
    font-family: var(--nf-serif-italic), var(--nf-serif-fallback), Georgia, serif;
    font-style: italic;
  }
  .cs-prose code {
    font-family: var(--font-mono);
    font-size: 0.85em;
    padding: 0.05em 0.3em;
    border-radius: var(--radius-control);
    background: var(--color-sunk);
  }
  .cs-prose blockquote { padding-left: 1em; border-left: 2px solid var(--color-ink); color: var(--color-ink); }

  /* Figures after the decision they prove: caption aside cols 1–3, image cols 4–12. */
  .cs-fig {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: var(--col-gap);
    align-items: start;
    margin-block: 2.5rem 1rem;
  }
  .cs-fig-aside { grid-column: 1 / span 3; font-size: var(--text-small); line-height: 1.5; color: var(--color-muted); }
  .cs-fig-aside b { font-weight: 600; color: var(--color-ink); }
  .cs-fig-main { grid-column: 4 / span 9; }
  .cs-fig-main[data-device='mobile'] { grid-column: 4 / span 4; }
  .cs-locator { position: relative; display: block; margin-bottom: 1rem; outline: 1px solid var(--color-line); background: var(--color-sheet); }
  .cs-locator img { display: block; width: 100%; height: auto; }
  .cs-locator i { position: absolute; border: 1.5px solid var(--color-ink); }
  .cs-detail { position: relative; display: block; overflow: hidden; outline: 1px solid var(--color-line); background: var(--color-sheet); }
  .cs-crop-img { position: absolute; max-width: none; height: auto !important; }
  .cs-tr { display: block; margin-top: 0.5rem; font-size: 1rem; line-height: 1.45; color: var(--color-prose); }

  @media (max-width: 899px) {
    .cs-chapter-h { grid-column: 1 / -1; position: static; margin-bottom: 1rem; }
    .cs-block, .cs-more, .cs-hood-wrap, .cs-fig-aside, .cs-fig-main { grid-column: 1 / -1; }
    .cs-fig-aside { order: 2; margin-top: 0.875rem; }
    .cs-locator { display: none; }
    .cs-fig-main[data-device='mobile'] { grid-column: 1 / -1; max-width: 22rem; }
  }

  /* Under the hood: an engineer's spec sheet. */
  .cs-hood-notes { font-family: var(--font-sans); font-size: 1rem; line-height: 1.6; color: var(--color-prose); }
  .cs-hood-notes ul { list-style: none; padding: 0; }
  .cs-hood-notes li { position: relative; margin-bottom: 0.75rem; padding-left: 1rem; break-inside: avoid; }
  .cs-hood-notes li::before { content: ''; position: absolute; left: 0; top: 0.8em; width: 0.375rem; height: 1px; background: var(--color-ink); }
  .cs-hood-notes :where(p, ul, ol) + :where(p, ul, ol) { margin-top: 0.75rem; }
  .cs-hood-notes h3 { margin: 1rem 0 0.5rem; font-weight: 600; color: var(--color-ink); break-after: avoid; }
  .cs-hood-notes code {
    font-family: var(--font-mono);
    font-size: 0.875em;
    padding: 0.05em 0.3em;
    border-radius: var(--radius-control);
    background: var(--color-sunk);
  }
  @media (min-width: 1024px) { .cs-hood-notes { columns: 2; column-gap: 2.5rem; } }
  @media (prefers-reduced-motion: no-preference) {
    details.cs-hood[open] > .cs-hood-body { animation: cs-settle var(--dur-state, 220ms) var(--ease-enter) both; }
  }

  /* Running head (fixed under the site header) and its progress rule. */
  .cs-running {
    position: fixed;
    inset-inline: 0;
    top: var(--header-h);
    z-index: 40;
    background: var(--color-paper);
    border-bottom: 1px solid var(--color-line);
    translate: 0 -110%;
    visibility: hidden;
    transition: translate 240ms var(--ease-standard), visibility 0s linear 240ms;
  }
  .cs-running[data-on] { translate: 0 0; visibility: visible; transition: translate 240ms var(--ease-standard), visibility 0s; }
  .cs-running-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-height: 2.75rem;
    max-width: var(--container-page); /* = max-w-page: 1200 px of content plus the gutters */
    margin-inline: auto;
    padding-inline: var(--gutter);
  }
  .cs-progress {
    position: absolute;
    inset-inline: 0;
    bottom: -1px;
    height: 2px;
    background: var(--color-ink);
    transform-origin: 0 50%;
    transform: scaleX(0);
  }
  @supports (animation-timeline: scroll()) {
    .cs-progress { animation: cs-grow linear both; animation-timeline: scroll(root block); }
  }
  @supports not (animation-timeline: scroll()) {
    .cs-progress { display: none; }
  }
  .cs-contents {
    position: fixed;
    inset: auto;
    margin: 0;
    width: min(24rem, calc(100vw - 1rem));
    max-height: min(70vh, 32rem);
    overflow: auto;
    padding-block: 0.25rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-dialog);
    background: var(--color-sheet);
    color: var(--color-ink);
  }

  /* Lightbox */
  .cs-lightbox::backdrop { background: color-mix(in srgb, var(--color-paper) 80%, transparent); }
  @media (prefers-reduced-motion: no-preference) {
    .cs-lightbox[open] { animation: cs-fade var(--dur-state, 220ms) var(--ease-enter) both; }
  }

  .cs-print-only { display: none; }
}

@keyframes cs-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes cs-fade { from { opacity: 0; } }
@keyframes cs-settle { from { opacity: 0; translate: 0 4px; } }

/* Directional page moves (case-study next / previous / back to the index).
   Only the article moves; the header and the screenshot morph do not. */
@keyframes vt-fade-in { from { opacity: 0; } }
@keyframes vt-fade-out { to { opacity: 0; } }
@keyframes vt-slide-from { from { translate: var(--vt-from) 0; } }
@keyframes vt-slide-to { to { translate: var(--vt-to) 0; } }
::view-transition-old(.nav-forward) {
  --vt-to: -40px;
  animation: var(--dur-exit, 160ms) var(--ease-exit) both vt-fade-out, var(--dur-move, 320ms) var(--ease-standard) both vt-slide-to;
}
::view-transition-new(.nav-forward) {
  --vt-from: 40px;
  animation: var(--dur-state, 220ms) var(--ease-enter) var(--dur-exit, 160ms) both vt-fade-in, var(--dur-move, 320ms) var(--ease-standard) both vt-slide-from;
}
::view-transition-old(.nav-back) {
  --vt-to: 40px;
  animation: var(--dur-exit, 160ms) var(--ease-exit) both vt-fade-out, var(--dur-move, 320ms) var(--ease-standard) both vt-slide-to;
}
::view-transition-new(.nav-back) {
  --vt-from: -40px;
  animation: var(--dur-state, 220ms) var(--ease-enter) var(--dur-exit, 160ms) both vt-fade-in, var(--dur-move, 320ms) var(--ease-standard) both vt-slide-from;
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(.nav-forward), ::view-transition-new(.nav-forward),
  ::view-transition-old(.nav-back), ::view-transition-new(.nav-back) { animation: none !important; }
}

/* Case study on paper: a dossier someone can forward. Title and standfirst
   stay on page 1, body ink is black, Under the hood is expanded, captions
   print, and the last block says how to reach Fathul. */
@media print {
  @layer components {
    .cs-running, .cs-next, .cs-lightbox, [data-print-hide], .cs-locator, .cs-article .fm { display: none !important; }
    .cs-print-only { display: block !important; }
    .cs-article,
    .cs-article :where(h1, h2, h3, p, li, dt, dd, span, b, strong, a, figcaption) { color: #111 !important; }
    .cs-article :where(.cs-fig-aside, .cs-hero figcaption, .cs-facts dt) { color: #333 !important; }
    .cs-article .bg-band { background: #fff !important; border: 1px solid #999; }
    .cs-facts, .cs-hero, .cs-fig, .cs-glance li { break-inside: avoid; }
    .cs-hero { margin-top: 6mm; }
    .cs-hero .cs-hero-img { width: auto !important; max-height: 11cm; margin-inline: auto; }
    .cs-glance, .cs-reading { padding-top: 6mm !important; }
    .cs-chapter { display: block; }
    .cs-chapter + .cs-chapter { margin-top: 6mm; }
    .cs-chapter-h { position: static; margin: 0 0 2mm; font-size: 15pt; }
    .cs-prose { max-width: none; font-size: 10.5pt; line-height: 1.5; }
    .cs-prose h3 { margin-top: 5mm; padding-top: 3mm; font-size: 11pt; }
    .cs-fig { display: block; margin: 4mm 0; }
    .cs-fig-aside { margin-top: 2mm; font-size: 9pt; }
    .cs-fig-main img:not(.cs-crop-img) { width: auto !important; max-height: 9cm; }
    .cs-detail { max-height: 9cm; }
    details.cs-hood::details-content { content-visibility: visible; display: block; }
    details.cs-hood summary > span[aria-hidden] { display: none; }
    .cs-hood-notes { columns: 2; column-gap: 8mm; font-size: 9pt; }
  }
}
```

**b)** Remove the old prose block: delete the whole `.prose-case-study { … }` family of rules (every rule whose selector starts with `.prose-case-study`) from `app/globals.css`. After Task 5 nothing uses that class (`grep -rn prose-case-study app components` must print nothing before you delete it).

### 4.3 Acceptance

`npm run build` passes and `grep -c "cs-chapter-h" out/_next/static/chunks/*.css | grep -v ":0"` finds the rule.

---

## Task 5 — The page (commit 4)

### 5.1 What

`app/[locale]/work/[slug]/page.tsx` rewritten. Order: crumb + position · h1 · standfirst · fact row · hero plate (or private cover + line) · glance band · reading (chapters, decision index, figures) · Under the hood · more screens · next card · print-only contact block. The running head and the lightbox sit outside the article. The site back cover (phase 3) closes the page; the old CTA box is gone.

### 5.2 How

**a)** `app/[locale]/work/[slug]/fonts.ts` exists from phase 1 and exports `serifItalic` (Newsreader italic 400, lazy, variable `--nf-serif-italic`); the check in "Before you start" step 6 confirmed it. Don't create or change it. The page below imports it and puts `serifItalic.variable` on the `<article>`, as 01 did.

**b)** Replace the whole of `app/[locale]/work/[slug]/page.tsx`:

```tsx
import { Fragment, ViewTransition, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import {
  getAllProjectSlugs,
  getProject,
  getProjectContent,
  getTrackProjects,
  readingTimeMinutes,
  slugify,
  splitUnderTheHood,
  toCardDTO,
} from '@/lib/content';
import type { ResolvedScreen } from '@/lib/manifest';
import { statusOf } from '@/lib/project';
import { hostOf, placeScreens, planBuiltChapter, splitChapters, trackPosition, type Decision } from '@/lib/case-study';
import { CONTACT, SITE_URL, routeMetadata } from '@/lib/site';
import { Container } from '@/components/ui/Container';
import { Arrow } from '@/components/ui/Arrow';
import TrackMark from '@/components/TrackMark';
import PrivateCover from '@/components/PrivateCover';
import ScreenshotGallery from '@/components/ScreenshotGallery';
import FactRow from '@/components/case/FactRow';
import CaseHero from '@/components/case/CaseHero';
import GlanceBand from '@/components/case/GlanceBand';
import DecisionIndex from '@/components/case/DecisionIndex';
import { DetailFigure, PlateFigure } from '@/components/case/DetailFigure';
import HoodSheet from '@/components/case/HoodSheet';
import HoodOpener from '@/components/case/HoodOpener';
import NextCard from '@/components/case/NextCard';
import RunningHead from '@/components/case/RunningHead';
import Lightbox from '@/components/case/Lightbox';
import { serifItalic } from './fonts';

const HOOD_ID = 'under-the-hood';

// Flatten heading children to a string so the anchor id matches the contents list.
function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

const mdxComponents = {
  h2: ({ children }: { children?: ReactNode }) => <h2 id={slugify(nodeText(children))}>{children}</h2>,
  h3: ({ children }: { children?: ReactNode }) => <h3 id={slugify(nodeText(children))}>{children}</h3>,
};

function Prose({ source }: { source: string }) {
  return source ? <MDXRemote source={source} components={mdxComponents} /> : null;
}

export function generateStaticParams() {
  const slugs = getAllProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  const project = getProject(slug, locale);
  if (!project) return {};
  // Every project has its own share image per locale from app/og/[file]/route.tsx (phase 2, CONTRACTS §3.9).
  return routeMetadata({
    locale,
    path: `/work/${slug}`,
    title: project.title,
    description: project.tagline,
    image: `/og/${slug}-${locale}.png`,
    type: 'article',
  });
}

interface FigureLabels {
  enlarge: (alt: string) => string;
  detail: (caption: string) => string;
  dataNote: (shot: ResolvedScreen) => string | null;
}

/** "What I built": prose blocks with the figures each decision earns. */
function BuiltChapter({
  built,
  figuresFor,
  indexOf,
  indexLabel,
  labels,
}: {
  built: { intro: string; decisions: Decision[] };
  figuresFor: Map<number, ResolvedScreen[]>;
  indexOf: Map<string, number>;
  indexLabel: string;
  labels: FigureLabels;
}) {
  return planBuiltChapter(built, figuresFor).map((block, i) => {
    if (block.kind === 'prose') {
      return (
        <div key={`p${i}`} className="cs-block cs-prose">
          {block.intro && <Prose source={block.intro} />}
          {block.withIndex && <DecisionIndex decisions={built.decisions} label={indexLabel} />}
          {block.decisions.map((d) => (
            <Fragment key={d.slug}>
              <h3 id={d.slug}>{d.title}</h3>
              <Prose source={d.body} />
            </Fragment>
          ))}
        </div>
      );
    }
    const s = block.shot;
    const common = {
      shot: s,
      id: `fig-${block.decision}-${i}`,
      lightboxIndex: indexOf.get(s.src) ?? 0,
      enlargeLabel: labels.enlarge(s.alt),
      dataNote: labels.dataNote(s),
    };
    return s.detail ? (
      <DetailFigure key={common.id} {...common} detail={s.detail} lead={labels.detail(s.caption)} />
    ) : (
      <PlateFigure key={common.id} {...common} lead={s.caption} />
    );
  });
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  const project = getProject(slug, locale);
  if (!project) notFound();
  const content = getProjectContent(slug, locale) ?? getProjectContent(slug, 'en');
  if (!content) notFound();
  const { main, hood } = splitUnderTheHood(content);
  const { lead, chapters } = splitChapters(main);

  const t = await getTranslations({ locale, namespace: 'case_study' });

  const isGov = project.track === 'government';
  const list = getTrackProjects(project.track, locale);
  const pos = trackPosition(list, slug);
  const status = statusOf(project, locale);

  const built = chapters.find((c) => c.built)?.built ?? null;
  const screens = placeScreens(project.gallery, project.hero, built?.decisions.length ?? 0);

  const labels: FigureLabels = {
    enlarge: (alt) => t('gallery_enlarge', { caption: alt }),
    detail: (caption) => t('detail_caption', { caption }),
    dataNote: (s) => (s.data === 'demo' ? t('screen_demo') : s.data === 'blurred' ? t('screen_blurred') : null),
  };

  const contents = [
    ...chapters.flatMap((c) => [
      { slug: c.slug, text: c.title, level: 2 as const },
      ...(c.built?.decisions ?? []).map((d) => ({ slug: d.slug, text: d.title, level: 3 as const })),
    ]),
    ...(hood ? [{ slug: HOOD_ID, text: t('under_the_hood'), level: 2 as const }] : []),
    ...(screens.more.length ? [{ slug: 'more-screens', text: t('more_screens'), level: 2 as const }] : []),
  ];

  const canonical = `${SITE_URL}/${locale}/work/${slug}/`;

  return (
    <>
      <RunningHead
        title={project.title}
        readingTime={t('min_read', { min: readingTimeMinutes(main) })}
        contentsLabel={t('contents')}
        items={contents}
      />

      <ViewTransition
        key={slug}
        enter={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
        exit={{ 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }}
        default="none"
      >
        <article className={`cs-article ${serifItalic.variable}`}>
          <Container>
            <header data-masthead className="pt-[clamp(1rem,0.6rem+1.4vw,1.75rem)]">
              <div className="flex items-center justify-between gap-4 text-small text-muted" data-print-hide>
                <Link
                  href={isGov ? '/work' : '/lab'}
                  transitionTypes={['nav-back']}
                  className="group inline-flex min-h-touch items-center gap-2 font-medium text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Arrow direction="back" />
                  <TrackMark track={project.track} />
                  <span className="underline-offset-4 group-hover:underline">{t(isGov ? 'crumb_gov' : 'crumb_lab')}</span>
                </Link>
                {pos.index >= 0 && (
                  <span className="tabular-nums">
                    {t(isGov ? 'position_gov' : 'position_lab', { i: pos.index + 1, n: pos.total })}
                  </span>
                )}
              </div>
              <p className="cs-print-only text-small">{t('print_byline')}</p>
              <h1 className="mt-4 text-balance font-heading text-display text-ink">{project.title}</h1>
              <p className="mt-4 max-w-[44rem] text-pretty font-heading text-standfirst text-prose">{project.tagline}</p>
              <FactRow project={project} locale={locale} />
            </header>

            {screens.hero ? (
              <CaseHero
                slug={project.slug}
                shot={screens.hero}
                host={status.url ? hostOf(status.url) : null}
                enlargeLabel={labels.enlarge(screens.hero.alt)}
              />
            ) : (
              <figure className="cs-hero">
                <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
                  <div>
                    <PrivateCover project={toCardDTO(project, locale)} size="lg" instance="hero" />
                  </div>
                </ViewTransition>
                <figcaption className="mt-4 max-w-(--measure) text-body text-prose">{t('private_line')}</figcaption>
              </figure>
            )}

            <GlanceBand project={project} locale={locale} />

            <div className="cs-reading">
              {lead && (
                <div className="cs-chapter">
                  <div className="cs-block cs-prose">
                    <Prose source={lead} />
                  </div>
                </div>
              )}
              {chapters.map((ch) => (
                <section key={ch.slug} aria-labelledby={ch.slug} data-chapter={ch.title} className="cs-chapter">
                  <h2 id={ch.slug} className="cs-chapter-h">
                    {ch.title}
                  </h2>
                  {ch.built ? (
                    <BuiltChapter
                      built={ch.built}
                      figuresFor={screens.figuresFor}
                      indexOf={screens.indexOf}
                      indexLabel={t('key_decisions')}
                      labels={labels}
                    />
                  ) : (
                    <div className="cs-block cs-prose">
                      <Prose source={ch.body} />
                    </div>
                  )}
                </section>
              ))}

              {hood && (
                <HoodSheet id={HOOD_ID} project={project} locale={locale}>
                  <MDXRemote source={hood} components={mdxComponents} />
                </HoodSheet>
              )}

              {screens.more.length > 0 && (
                <ScreenshotGallery
                  shots={screens.more}
                  title={t('more_screens')}
                  indexOf={screens.indexOf}
                  enlarge={labels.enlarge}
                  dataNote={labels.dataNote}
                />
              )}
            </div>

            {pos.next && (
              <NextCard
                next={pos.next}
                prev={pos.prev}
                nextPosition={pos.nextIndex + 1}
                total={pos.total}
                track={project.track}
                locale={locale}
              />
            )}

            {/* Paper only: who wrote this and how to reach him. */}
            <div className="cs-print-only print-no-href mt-8 border-t border-ink pt-4 text-small">
              <p className="font-semibold">{t('print_contact')}</p>
              <p>
                {CONTACT.email} · WhatsApp {CONTACT.whatsappDisplay}
              </p>
              <p>{t('print_online', { url: canonical })}</p>
            </div>
          </Container>
        </article>
      </ViewTransition>

      {hood && <HoodOpener id={HOOD_ID} />}
      {screens.lightbox.length > 0 && (
        <Lightbox
          shots={screens.lightbox.map((s) => ({ src: s.src, width: s.W, height: s.H, alt: s.alt, caption: s.caption }))}
          labels={{
            dialog: t('screenshots'),
            close: t('gallery_close'),
            prev: t('gallery_prev'),
            next: t('gallery_next'),
            counter: t.raw('gallery_counter') as string,
            hintKeys: t('gallery_hint'),
            hintTouch: t('gallery_hint_touch'),
          }}
        />
      )}
    </>
  );
}
```

Notes for the executor:

- `PrivateCover` (size `lg`, the case hero) gets no `walkthrough` here: the fact row already holds "Ask for a walkthrough", and the page keeps one action per job. It reads `cover.label` and `cover.note` itself; pass no label.
- `CONTACT.whatsappDisplay` in the print block is 03's field (CONTRACTS §6). Don't add it to `lib/site.ts` again.
- `screens.hero` is `null` exactly when `project.hero` is `null` (Montara, Edutara, WA Daily Scrum Bot): that is the private variant. It has no figures and no "More screens", because those projects have no screens.
- The `key={slug}` on the outer `ViewTransition` makes a next/previous navigation an exit + enter (so the `nav-forward`/`nav-back` classes apply) instead of an update. Navigations without a type (browser back, the header nav, a first load) animate nothing here; the `shot-<slug>` morph still runs whenever both pages carry the same name.
- `NextCard` is omitted when a track has one project (never today).

**c)** Delete the replaced components and check nothing else imports them:

```bash
git rm components/AtAGlance.tsx components/CaseStudyToc.tsx components/ReadingProgress.tsx components/MetricsStrip.tsx
grep -rn "AtAGlance\|CaseStudyToc\|ReadingProgress\|MetricsStrip" app components lib   # must print nothing
grep -rn "TechStackChips" app components | grep -v "components/TechStackChips.tsx"      # if nothing: git rm components/TechStackChips.tsx
```

### 5.3 Acceptance

Built site, 1440×900, `/en/work/daily-taqwa/`:

- The first screen holds: "← ■ Government systems" and "System n of 10", the h1, the standfirst, the fact row (Status "In production" + lock "Login required" · Primary users · My role · Built "Apr – Jun 2026" · "Staff sign-in" with "dailytaqwa.kotacerdas.id, OIKN login" under it), and the top of the hero. No filled button on this page (an internal system has no public live site).
- The hero is 1200 px wide at the file's own ratio (1600 × 917); nothing is cropped (compare the sidebar's "Beranda" label: fully visible). Four ink folio marks sit outside its corners.
- "At a glance" shows the result sentence, "In numbers" with four values in two ruled columns, Skills chips and "Built with" chips.
- "What I built" opens with "Key decisions" (5 rows). The banner detail figure sits directly after "Only the mobile app can check in", with a locator thumbnail and the italic English translation; the admin settings plate sits after "One check-in, one step, no duplicates"; the release notes after "Rankings, history and tools HR asked for". "More screens" has one tile (admin dashboard). No screen appears twice except the hero's detail crop.
- After scrolling past the masthead, a 44 px bar shows "Daily Taqwa · <current chapter> · 5 min read · Contents ▾", with a 2 px ink line growing along its bottom edge; scrolling back up updates the chapter. Contents opens a list of 44 px rows; Esc closes it.
- Clicking any screen opens a full-viewport lightbox where the image is at least 1,250 px wide; ← → move; Esc closes and returns focus.
- The page ends with the next card (plate, "Next in government systems, n of 10", title →, tagline, status), then "← Previous: …", "All 10 government systems" and Print, then the back cover.
- `/en/work/montara/`: the generated cover in the hero slot, the private line under it, Status "Private, awaiting launch" + "Private", one action "Ask for a walkthrough" (`mailto:` with subject "Walkthrough: Montara"), no GitHub, no live link, no figures.
- `/en/work/lantara/`: "Open staging" (secondary) with the staging hint. `/en/work/aksara/`: "Open the live site" is the page's only filled button.
- `/id/work/daily-taqwa/`: "Sistem pemerintahan", "Pengguna utama", "Masuk staf", "Keputusan utama", no italic translation line.
- The last system in `showcase.work` shows a next card for the first one ("… 1 of 10").
- Keyboard: Tab from the top reaches the crumb, the fact-row action, the hero link, the chips, the decision rows, each figure, Under the hood (Enter opens it), the next card, Previous, All, Print. Every focus ring is a visible 2 px ink outline.
- 390×844: facts in 2 × 2 with the action full width directly below, still inside the first screen; the hero runs edge to edge without marks; chapter heads sit above their prose; the detail figure's caption is under the crop and the locator is hidden.

### 5.4 Verify

```bash
npm run lint && npx tsc --noEmit --incremental false && npm run build
(python3 -m http.server 4173 -d out >/dev/null 2>&1 &) && sleep 1
# From the repo root: require("playwright") resolves to the repo devDependency (08 Part A). No NODE_PATH.
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4173/en/work/daily-taqwa/");
  const out = {};
  out.facts = await p.$$eval("[data-masthead] dl dt", (e) => e.map((x) => x.textContent));
  out.actions = await p.$$eval("[data-masthead] .cs-actions a", (e) => e.map((x) => x.textContent.trim() + " -> " + x.getAttribute("href")));
  out.hero = await p.$eval(".cs-hero img", (i) => { const r = i.getBoundingClientRect(); return { w: Math.round(r.width), cropped: Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) > 0.01 }; });
  out.detailAfterDecision1 = await p.$eval("#only-the-mobile-app-can-check-in", (h) => !!h.closest(".cs-block").nextElementSibling?.querySelector(".cs-detail"));
  out.runningAtTop = await p.$eval(".cs-running", (e) => getComputedStyle(e).visibility);
  await p.evaluate(() => scrollTo(0, 2600)); await p.waitForTimeout(500);
  out.runningScrolled = await p.$eval(".cs-running", (e) => [getComputedStyle(e).visibility, e.querySelector("[data-running-chapter]").textContent]);
  await p.click(".cs-detail"); await p.waitForTimeout(400);
  out.lightboxWidth = await p.$eval("dialog.cs-lightbox[open] img", (i) => Math.round(i.getBoundingClientRect().width));
  await p.keyboard.press("Escape");
  out.oldTemplate = await p.$$eval("[class*=\"aspect-[16/10]\"], .prose-case-study", (e) => e.length);
  await p.emulateMedia({ media: "print" });
  out.print = await p.evaluate(() => ({
    h1: getComputedStyle(document.querySelector("h1")).display,
    siteHeader: getComputedStyle(document.getElementById("site-header")).display,
    proseColor: getComputedStyle(document.querySelector(".cs-prose p")).color,
    hoodOpen: document.querySelector(".cs-hood-notes").getBoundingClientRect().height > 0,
    contact: getComputedStyle(document.querySelector(".cs-print-only.print-no-href")).display,
  }));
  console.log(JSON.stringify(out, null, 1));
  await p.goto("http://127.0.0.1:4173/en/work/montara/");
  console.log("montara", await p.$$eval("[data-masthead] .cs-actions a", (e) => e.map((x) => x.getAttribute("href"))), "imgs in hero:", await p.$$eval(".cs-hero img", (e) => e.length));
  await b.close();
})();'
```

Expected: `facts` = `["Status","Primary users","My role","Built"]`; one action `Staff sign-in -> https://dailytaqwa.kotacerdas.id/login`; `hero.w` 1200 and `cropped: false`; `detailAfterDecision1: true`; `runningAtTop: "hidden"`, `runningScrolled[0]: "visible"` with a non-empty chapter; `lightboxWidth` ≥ 1250; `oldTemplate: 0`; print: `h1` not `none`, `siteHeader: "none"`, `proseColor: "rgb(17, 17, 17)"`, `hoodOpen: true`, `contact: "block"`; montara: one `mailto:officialandifathul@gmail.com?subject=Walkthrough%3A%20Montara` and `imgs in hero: 0`.

Motion, by hand on the built site (motion on, then with "Reduce motion" on in the OS):

1. On `/en/work/daily-taqwa/` click the next card: the card's screenshot morphs into the next hero; the rest of the article slides 40 px left and fades; the header stays still.
2. Click "← Previous": the article moves right. Click "All 10 government systems": the article leaves to the right.
3. From `/en/lab/`, click a card: the card morph still lands in the hero (the lab card carries `shot-<slug>`, phase 5).
4. With reduced motion: no slide, no morph, no fade; the page is complete at first paint.

Print by hand: Chrome → Print → Save as PDF on `/en/work/daily-taqwa/` and `/en/work/montara/`. Page 1 starts with the byline, the title and the standfirst; text is black; Under the hood is open in two columns; the last block shows the email, WhatsApp number and `https://andifathulms.github.io/en/work/daily-taqwa/`; no running head, lightbox, buttons or back cover.

**Commit 4:** `feat(case-study): report-card masthead, uncropped hero, decisions with their screens`

---

## Task 6 — Messages (commit 4, with the page)

Every key in both files. Client components receive strings as props, so no change to `CLIENT_NAMESPACES`. Don't add `private_line`, `walkthrough` or `walkthrough_subject`: 05 and 02 already did (step 6 of "Before you start" checked), and a second copy is a duplicate JSON key. Before adding each key below, `grep -c '"<key>"' messages/en.json` must print `0`; if it prints `1`, change its value in place instead of adding it.

**a)** In `messages/en.json`, inside `"case_study"`, change these existing values:

```json
    "gallery_close": "Close",
    "gallery_prev": "Previous",
    "gallery_next": "Next",
    "gallery_hint": "Esc closes. Arrow keys move between screens.",
```

and add, directly after `"staging_badge": "Staging"` (add a comma after it):

```json
    "crumb_gov": "Government systems",
    "crumb_lab": "Lab",
    "position_gov": "System {i} of {n}",
    "position_lab": "Project {i} of {n}",
    "primary_users": "Primary users",
    "release_production": "In production",
    "release_staging": "On staging",
    "release_waiting": "Not launched yet",
    "staff_signin": "Staff sign-in",
    "login_hint": "{host}, OIKN login",
    "live_since": "Live since {date}",
    "in_numbers": "In numbers",
    "outcome_label": "Outcome",
    "built_with": "Built with",
    "key_decisions": "Key decisions",
    "contents": "Contents",
    "more_screens": "More screens",
    "detail_caption": "{caption}, in detail",
    "next_in_gov": "Next in government systems, {i} of {n}",
    "next_in_lab": "Next in the lab, {i} of {n}",
    "previous": "Previous: {title}",
    "all_gov": "All {n} government systems",
    "all_lab": "All {n} lab projects",
    "more_in_track": "More case studies",
    "code_label": "Code",
    "code_private": "Not public",
    "team_label": "Team",
    "team_solo": "Solo",
    "team_n": "{n} people",
    "gallery_hint_touch": "Swipe between screens. Pinch to zoom.",
    "print_byline": "A case study by Andi Fathul Mukminin, fullstack developer at Otorita IKN",
    "print_contact": "Contact",
    "print_online": "Read it online: {url}"
```

**b)** In `messages/id.json`, inside `"case_study"`, change:

```json
    "gallery_close": "Tutup",
    "gallery_prev": "Sebelumnya",
    "gallery_next": "Berikutnya",
    "gallery_hint": "Esc untuk menutup. Tombol panah untuk berpindah layar.",
```

and add after `"staging_badge": "Staging"`:

```json
    "crumb_gov": "Sistem pemerintahan",
    "crumb_lab": "Lab",
    "position_gov": "Sistem {i} dari {n}",
    "position_lab": "Proyek {i} dari {n}",
    "primary_users": "Pengguna utama",
    "release_production": "Berjalan di produksi",
    "release_staging": "Di staging",
    "release_waiting": "Belum diluncurkan",
    "staff_signin": "Masuk staf",
    "login_hint": "{host}, login OIKN",
    "live_since": "Live sejak {date}",
    "in_numbers": "Dalam angka",
    "outcome_label": "Capaian",
    "built_with": "Dibangun dengan",
    "key_decisions": "Keputusan utama",
    "contents": "Isi",
    "more_screens": "Layar lainnya",
    "detail_caption": "{caption}, diperbesar",
    "next_in_gov": "Berikutnya di sistem pemerintahan, {i} dari {n}",
    "next_in_lab": "Berikutnya di lab, {i} dari {n}",
    "previous": "Sebelumnya: {title}",
    "all_gov": "Semua {n} sistem pemerintahan",
    "all_lab": "Semua {n} proyek lab",
    "more_in_track": "Studi kasus lainnya",
    "code_label": "Kode",
    "code_private": "Tidak publik",
    "team_label": "Tim",
    "team_solo": "Sendiri",
    "team_n": "{n} orang",
    "gallery_hint_touch": "Geser untuk berpindah layar. Cubit untuk memperbesar.",
    "print_byline": "Studi kasus oleh Andi Fathul Mukminin, fullstack developer di Otorita IKN",
    "print_contact": "Kontak",
    "print_online": "Baca versi online: {url}"
```

Existing keys this page still uses: `role`, `timeframe`, `skills`, `at_a_glance`, `stack`, `view_live`, `view_staging`, `view_github`, `view_repo`, `status_note_label`, `screen_demo`, `screen_blurred`, `screenshots`, `under_the_hood`, `under_the_hood_hint`, `access_internal_hint`, `access_registration_hint`, `staging_hint`, `min_read`, `gallery_enlarge`, `gallery_counter`, `walkthrough`, `walkthrough_subject` (02), `private_line` (05); `a11y.print`. Status words come from `statusOf(p, locale).label` / `.word`, and the cover's label from `PrivateCover` itself, so this page reads no `status.*`, `cover.*` or `work.*` key (and there is no `work.status_*` or `work.cover_*` key). Keys it no longer uses (`on_this_page`, `results_label`, `private_badge`, `gallery_enlarge_hint`, `gallery_show_all`, `gallery_show_less`, `next_project`, `prev_project`, `cta_button`, `cta_cv`) stay until the cleanup phase; `cta_title` and `cta_body` are read by the compact back cover (phase 3).

**Acceptance.**

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?f(v,p+k+'.'):[p+k]);const e=new Set(f(require('./messages/en.json'))),i=new Set(f(require('./messages/id.json')));console.log([...e].filter(k=>!i.has(k)),[...i].filter(k=>!e.has(k)))"
npm run lint:voice
```

prints `[] []`; voice-lint reports no new warning for `messages/*.json`.

---

## Task 7 — Final pass (commit 5)

1. `grep -rn "↗" app/\[locale\]/work components/case` prints nothing.
2. `grep -rn "font-mono\|uppercase\|tracking-widest" components/case app/\[locale\]/work/\[slug\]` prints nothing (no mono kickers; mono is for code only).
3. `grep -rn "#[0-9A-Fa-f]\{6\}" components/case` prints nothing (tokens only; the print block in `globals.css` is the one place with literal ink).
4. Lighthouse (mobile, built site): `npm run qa:lighthouse -- /en/work/daily-taqwa/` (08 Part A; never a global Chrome or `NODE_PATH`). Accessibility ≥ 95; no new "image elements do not have explicit width and height"; CLS < 0.05.
5. Run the 5.4 script for `/en/work/aksara/` and `/id/work/jdih/` (filename captions are fine there until their intake runs; the layout must hold).

**Commit 5:** `chore(case-study): remove the old case-study components and prose styles`

---

## Done when

- [ ] Daily Taqwa's four screens (`beranda`, `catatan-rilis`, `dashboard-admin`, `admin-pengaturan`) have EN/ID captions, alts, decision links, one pixel detail crop and translations, merged into 02's screens (W/H, `preview` and the screen order unchanged); no image file added or deleted.
- [ ] Masthead: crumb with track and position, h1, standfirst, fact row with gated actions; no AtAGlance box; at most one filled button.
- [ ] Hero: full width, native ratio, folio marks, `shot-<slug>`; private systems show `PrivateCover` (size `lg`) + the private line; no dead links anywhere.
- [ ] Glance band: result sentence, "In numbers" (or "Outcome" when `outcomeIsReal` is `true`), ruled ledger, skills, built-with chips linking to `/lab?q=`.
- [ ] Reading: Newsreader prose at `--text-reading` (19 → 20 px) on a 40 rem measure, chapter heads in cols 1–3, decision index, decision heads in Hanken 600 20 px with a hairline.
- [ ] Figures follow their decision; detail crops are CSS crops with a locator and an italic English translation (EN only); the rest is "More screens".
- [ ] Running head with chapter, reading time, Contents popover and CSS progress line; no right-rail TOC, no gold bar.
- [ ] Lightbox enlarges to ≥ 1,250 px at 1440×900, swipes on touch, keeps the native dialog.
- [ ] Under the hood: spec rows + two-column notes; opens for `#under-the-hood` and in print.
- [ ] Next card with the `shot-<next>` morph and `nav-forward`; Previous/All with `nav-back`; wraps at the track end; nothing moves under reduced motion.
- [ ] Print: title and standfirst on page 1, black body text, open hood, captions, contact block with canonical URL; no chrome.
- [ ] EN/ID message parity; `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass.

## Commits

On `redesign/06-case-study`, in this order:

```
content(daily-taqwa): screen captions, decisions, a detail crop and translations
feat(case-study): helpers and components for the report-card case study
style(case-study): reading, figure, running-head and print styles
feat(case-study): report-card masthead, uncropped hero, decisions with their screens
chore(case-study): remove the old case-study components and prose styles
```

End each message with the attribution lines your session requires. Open one PR; the owner merges. In the PR description, tell the owner: (1) the Daily Taqwa screens got real captions, alts, decisions, a detail crop and translations (values only; no image changed); (2) the hero and its detail crop show his own "Tidak hadir" (absent) at Subuh on that day — keep or replace with a fresh screenshot; (3) `catatan-rilis.webp` quotes an SSO name fragment ("I GUSTI NGURAH") as an example — confirm it's acceptable.

## Hand-off notes

- **Captions for the other 52 projects with screens** are still the phase-2 filename seeds. The template handles them (no decision → "More screens"), but the proof only moves next to its claim once each manifest gets `caption`, `alt`, `decision` and, where useful, `detail` and `translation`. The intake skill (`/portfolio-intake <slug>`) should fill them from PORTFOLIO_CONTEXT §10 "Screens"; do the government systems first.
- `outcomeIsReal` is unset everywhere, so every case study says "In numbers" with its metrics in manifest order. Set it to `true` per project (02's `outcome` stays as it is) only when the `outcome` metric counts people, time or money a user feels; the band then says "Outcome" and that metric leads.
- `components/case/Lightbox.tsx` is generic: any page can render it and mark openers with `data-lightbox`.
- `lib/case-study.ts` exports `splitChapters`, `splitDecisions`, `placeScreens`, `planBuiltChapter`, `detailCrop` (pixel crops), `hostOf`, `trackPosition` and the type `ScreenDetail`. `getAdjacentProjects` in `lib/content.ts` is no longer used by the page (it doesn't wrap); leave it for now.
- The print block reads 03's `CONTACT.email` and `CONTACT.whatsappDisplay`; phase 7 moves `CONTACT` onto `PROFILE` with the same field names (07 §7.2a).
- Motion `develop` on figures (DESIGN-SPEC §7) is not wired: if phase 1 shipped `components/Reveal.tsx`, a later polish pass can wrap `.cs-fig-main` children in it.
- `surfaces[]` ("Inside the system" for private case studies, DESIGN-SPEC §6.5) is resolved by 02 as `project.surfaces`, but this page doesn't render it yet; the private variant ships without it.
