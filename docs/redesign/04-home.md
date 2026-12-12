# Phase 4 — Home: name first, the government register, the career record and the lab map

**Goal.** Rebuild `/[locale]/` as DESIGN-SPEC §6.1 describes it: his name as the H1, one positioning line, View CV and Contact, then on the same screen all ten government systems as a ruled register with a sticky preview plate, followed by a dated career record, the folio binding strip and the lab as five typographic rows. Every number on the page is read from a manifest or a message, and every status comes from `statusOf()`. The back cover below the lab map is phase 3's footer; this phase adds nothing after the lab map.

- **Depends on:** `00-privacy-and-fixes`, `01-foundations` (Kertas tokens, fonts, the named-export primitives in `components/ui/*` including `PlateFrame`, `lib/intro.ts`, `IntroGate`, the `pattern-folio` utility, the `.preview__layer` / `.is-entering` / `.row-tick` rules), `02-content-model` (manifest v2 with `domain`, `problem`, `headline`, `outcome` and Daily Taqwa's pixel `preview` crop; `statusOf`, `metricOf`, `CardDTO`, `toCardDTO`, `getProjectSummaries`, `getPortfolioStats`, `content/showcase.json` with `homePreview`, `lib/topics.ts` with `SHAPE_DESC`, `PrivateCover`, `HoverPrefetchLink`), `03-chrome` (header, back-cover footer, `StatusMark`, `LocalTime`), `08-qa` Part A (Playwright devDependency, `qa:*` scripts). All merged into `main`.
- **Contract:** `docs/redesign/CONTRACTS.md` is frozen and wins over this file and DESIGN-SPEC. Every import, prop and field below is written as it defines them. If something here still disagrees with it, follow CONTRACTS and say so in the PR description.
- **Branch:** `redesign/04-home`
- **Files touched:**
  - new: `lib/register.ts`, `lib/career.ts`, `lib/use-swap.ts`, `components/MorphName.tsx`, `components/SwapScope.tsx`, `components/ExhibitPicture.tsx`, `components/FirstScreen.tsx`, `components/GovRegister.tsx`, `components/PreviewPane.tsx`, `components/CareerRecord.tsx`, `components/BindingStrip.tsx`, `components/LabMap.tsx`
  - rewritten: `app/[locale]/page.tsx`
  - edited: `messages/en.json`, `messages/id.json`, `app/globals.css` (two small rules)
  - deleted: `components/Hero.tsx`, `components/LabShelf.tsx`, `components/ProcessSection.tsx`, `components/SectionHeading.tsx`
  - **not touched** (owned by 02; CONTRACTS §3.1, §3.5, §9): `lib/manifest.ts`, `lib/project.ts`, `lib/content.ts`, `scripts/check-content.mjs`, `content/showcase.json` and every `content/projects/*/meta.json`. **Not created** (CONTRACTS §9): `lib/status.ts`, `lib/crop.ts`, `lib/intro.ts`, `components/IntroGate.tsx`, `components/StatusMark.tsx`, `components/LocalTime.tsx`, `components/ProjectCover.tsx`.
- **Size:** M (1–1.5 days). Three commits.

Which old home components survive:

| Component | After this phase | Why |
| --- | --- | --- |
| `Hero` | **deleted** | Replaced by `FirstScreen` + `GovRegister`. The stats row and collage are gone (DESIGN-SPEC §6.1, "Removed from home") |
| `LabShelf` | **deleted** | Replaced by `LabMap` (five typographic rows, no thumbnails) |
| `ProcessSection` | **deleted** | Its one sentence (`home.process.note`) lives in phase 3's colophon |
| `SectionHeading` | **deleted** | Only `ProcessSection` used it; kickers are banned |
| `StackUsageList` | kept, **not on home** | About still uses it (`app/[locale]/about/page.tsx`) |
| `FlagshipRow`, `ProjectCard`, `CardPreview`, `StatusPill`, `WorkGallery` | kept until phase 5 | `/work` and `/lab` still import them; `05-work-and-lab.md` deletes them |
| `TrackMark`, `HoverPrefetchLink`, `PrivateCover`, `StatusMark`, `LocalTime` | kept, used here | owned by 02 and 03 |

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` and this file to the end. Then read `docs/redesign/DESIGN-SPEC.md` §1.2 (principles), §2.5.3 (type scale), §2.8 (plates), §5.5–5.7, §6.1, §7.1–7.4, §11.
2. Read the code you will build on: `lib/manifest.ts`, `lib/project.ts`, `lib/content.ts`, `lib/topics.ts`, `components/PrivateCover.tsx`, `components/HoverPrefetchLink.tsx`, `components/StatusMark.tsx`, `components/LocalTime.tsx`, `components/ui/*` (phase 1, especially `Plate.tsx` and `PlateFrame.tsx`), `components/BackCover.tsx` (phase 3), `app/[locale]/layout.tsx`, `app/globals.css`.
3. Read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` (the `share="morph"` and `default="none"` props).
4. Optional visual reference (outside the repo, may not exist on your machine): `/private/tmp/claude-501/s/529416387435/scratchpad/wf2/final/mock/home.html` with `kertas.css`, and `…/final/shots/home-desktop-fold.png`. DESIGN-SPEC wins if they disagree.
5. `git switch main && git pull && git switch -c redesign/04-home`. Never commit to `main`, never push to `main`.
6. Baseline (all must pass; save the output):

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
QA_PHASE=03 npm run qa          # must end with "Gate passed." on main
```

7. Look at the built site with `python3 -m http.server 4173 -d out` and `http://127.0.0.1:4173/en/`. Never validate with `next dev` alone.

**Rules that bite here** (stack research): every `app/[locale]` page calls `setRequestLocale(locale)` before any next-intl call; client components (`'use client'`) import only **types** from `lib/content.ts`; client components read only the namespaces in `CLIENT_NAMESPACES` (this phase passes strings as props instead, so it adds none); never import `simple-icons`, `StackIcon` or `SocialLinks` into a client file; `next/image` has no `srcset` under `images.unoptimized`, so the file you name is the file that ships; no `{n, spellout}` ICU. Primitives are **named** imports (`import { Button } from '@/components/ui/Button'`). Never write `font-light` by hand: `text-name` switches to 300 by itself. Browser snippets run from the repo root with the repo's Playwright (`node -e '…require("playwright")…'`); never with `NODE_PATH=/opt/homebrew/lib/node_modules`.

---

## Task 0 — Check the contract with phases 1–3

**What.** This phase uses names other phases created. Confirm they exist before writing code, so a mismatch stops you here and not halfway. This task creates nothing: if a check fails, the phase that owns the file isn't merged. Stop and report it in the PR description.

**0.1 Primitives (phase 1, CONTRACTS §2).** The code in this file uses these named exports and only these props:

| Import | Props used here | Renders |
| --- | --- | --- |
| `import { Container } from '@/components/ui/Container'` | `as?` (`'div' \| 'section'`), `className?`, `children`, `id`/`aria-*` passed through | `mx-auto w-full max-w-page px-gutter` |
| `import { Button } from '@/components/ui/Button'` | `href`, `variant: 'primary' \| 'secondary'`, `size: 'lg'`, `children` | Primary = ink fill; secondary = 1 px ink border. App path `href` → locale `Link` |
| `import { TextLink } from '@/components/ui/TextLink'` | `href`, `className?`, `children` | Underlined ink text link, ≥ 44 px tall |
| `import { PlateFrame } from '@/components/ui/PlateFrame'` | `variant: 'exhibit' \| 'thumb'`, `register?: boolean`, `children` (an absolute or `fill` image, or `PrivateCover fill`) | `exhibit`: 16:9 frame, always-on folio marks (`register` = the once-per-tab settle); `thumb`: 16:9 frame, no marks |

Run `grep -n "^export function \(Container\|Button\|TextLink\|PlateFrame\)(" components/ui/*.tsx` (four lines) and `grep -c "export default" components/ui/*.tsx | grep -v ':0'` (prints nothing). Don't restyle a primitive in this phase and don't add a prop.

**0.2 Tokens (phase 1).** Run:

```bash
node -e "const css=require('fs').readFileSync('app/globals.css','utf8');const need=['--color-paper','--color-sheet','--color-sunk','--color-ink','--color-prose','--color-muted','--color-subtle','--color-line','--color-line-strong','--color-control','--color-live','--color-gov','--color-lab','--text-name','--text-display','--text-claim','--text-h2','--text-h3','--text-h4','--text-lead','--text-body','--text-ui','--text-small','--text-label','--section','--col-gap','--header-h','--spacing-touch','--font-heading','@utility pattern-folio','.preview__layer','.row-tick'];const miss=need.filter(n=>!css.includes(n));console.log(miss.length?'MISSING '+miss.join(' '):'tokens ok')"
```

Expected `tokens ok`. If anything is missing, phase 1 isn't merged: stop.

**0.3 Content API (phase 2, CONTRACTS §3).**

| Command | Prints |
| --- | --- |
| `grep -c "export function statusOf\|export function metricOf\|export function formatTimeframe\|export type CardDTO\|export type StatusKey" lib/project.ts` | `5` |
| `grep -c "export function getShowcase\|export function getTrackProjects\|export function getProjectSummaries\|export function toCardDTO\|export function getPortfolioStats" lib/content.ts` | `5` (`toCardDTO` lives in `lib/content.ts`, not `lib/project.ts`) |
| `grep -c "SHAPE_DESC" lib/topics.ts` | `1` or more |
| `ls components/PrivateCover.tsx components/HoverPrefetchLink.tsx lib/topics.ts public/images/patterns/folio.svg` | four paths |
| `grep -c '"manifest": 2' content/projects/*/meta.json \| grep -c ':1'` | `57` |

**0.4 Phase 1 and 3 files this phase reuses.**

| Command | Prints | Then |
| --- | --- | --- |
| `ls components/StatusMark.tsx components/LocalTime.tsx` | two paths (phase 3) | Use them as CONTRACTS §4 writes them: `<StatusMark status={s.key} label={s.label} />`, `<LocalTime locale={locale} />` |
| `ls lib/intro.ts components/IntroGate.tsx` | two paths (phase 1) | Nothing: the layout already renders the intro gate, so `register` plays once per tab |
| `grep -c "afm-intro\|INTRO_SCRIPT" app/[locale]/layout.tsx` | `1` or more | Nothing |

**Acceptance.** Every command prints what the tables say. Nothing is created or edited in this task.

---

## Task 1 — Content: read what phase 2 wrote (no edits)

**What.** The register and the preview plate need, per government system, a ≤ 4-word `domain`, a `problem` sentence, the `headline` metric a user would feel, the `outcome` metric (for `/work` in phase 5), and for Daily Taqwa a public-safe crop of its hero screen. `showcase.json` needs `homePreview` and Daily Taqwa first in `work`. **Phase 2 already wrote all of it** (02 Task 10 `GOV` and `SCREEN_EXTRA` tables, 02's `lib/manifest.ts`, `lib/content.ts`, `lib/project.ts` and `scripts/check-content.mjs`), and CONTRACTS §3.5 and §9 say no later phase rewrites those files or values. So this task only reads and checks them. It writes nothing.

What phase 2 provides, and how this phase reads it:

| Need | Where it is (02) | Read it as |
| --- | --- | --- |
| domain, problem | `meta.json` `domain`/`problem` `{en,id}` → `Project.domain`/`problem` `string \| null` | `p.domain`, `p.problem` |
| register number | `headline: MetricRef` (`number \| 'result'`, default 0) | `metricOf(p, p.headline)` → `MetricView \| null` (`{ value, label }` or `{ text }`) |
| dossier number (phase 5) | `outcome: MetricRef` (default = `headline`) | `metricOf(p, p.outcome ?? p.headline)` |
| status word, note, glyph, bucket | `release`, `statusNote` | `statusOf(p, locale)` → `.key`, `.label`, `.glyph`, `.bucket`, `.url` |
| Daily Taqwa crop | `media.screens[]` → `beranda.webp` `preview: { x: 265, y: 330, w: 866 }`, **pixels** of the 1600-wide file (h = w × 9/16) | `p.gallery.find((s) => s.src === p.hero)?.preview` with `.W`/`.H` |
| hero alt | `beranda.webp` `alt {en,id}` (02 `SCREEN_EXTRA`) | `ResolvedScreen.alt` |
| exhibit fallback | `thumb-lg.webp` 960 × 540 at `media.focus` | `p.thumbLg`, `p.media.focus` |
| preview default, order | `showcase.json` `homePreview: "daily-taqwa"`, `work` with Daily Taqwa first | `getShowcase().homePreview`, `getTrackProjects('government', locale)` |
| private-cover fact | `CardDTO.coverFact` | `toCardDTO(p, locale)` passed to `PrivateCover` |
| lab-map descriptions | `content/taxonomy.json` `shapeDesc` | `SHAPE_DESC[shape][locale]` from `lib/topics.ts` |

What this phase adds on top of phase 2: nothing in content. The only new data code is `lib/register.ts` (Task 3), which reads the fields above and never writes them.

**Acceptance.** From the repo root:

```bash
node -e "const m=require('./content/projects/daily-taqwa/meta.json');const s=m.media.screens.find(x=>x.file===m.media.hero);console.log(m.domain.en,'|',m.headline,'|',s.file,JSON.stringify(s.preview),s.W+'x'+s.H)"
node -e "const sc=require('./content/showcase.json');console.log(sc.homePreview, sc.work[0], sc.work.length, 'hero' in sc)"
node -e "const sc=require('./content/showcase.json');const o={};for(const s of sc.work){const r=require('./content/projects/'+s+'/meta.json').release;const b=r==='unreleased'||r==='private'?'waiting':r;o[b]=(o[b]||0)+1}console.log(JSON.stringify(o))"
node scripts/check-content.mjs
```

print `Attendance at Masjid Negara | 0 | beranda.webp {"x":265,"y":330,"w":866} 1600x917`, then `daily-taqwa daily-taqwa 10 false`, then `{"internal":3,"live":2,"staging":1,"registration":1,"waiting":3}` (the key order may differ; the counts are CONTRACTS §3.2's: live 2, registration 1, internal 3, staging 1, waiting 3), and `check-content` exits 0. If any line differs, phase 2 isn't merged as written: stop and report it. Don't edit a manifest. `git status --short content lib/manifest.ts lib/project.ts lib/content.ts scripts` prints nothing at the end of this phase.

---

## Task 2 — Message keys

**What.** Every string the new home shows, EN and ID together. All keys sit under `home` (server-only; CONTRACTS §5 gives `home.*` to this phase). Client components on this page receive their strings as props, so `CLIENT_NAMESPACES` doesn't change. Status words are not keys here: the rows render `statusOf(p, locale).label`, and private covers read `cover.label` themselves (CONTRACTS §3.2, §3.7). There is no `work.status_*` or `work.cover_*` key.

**Where.** `messages/en.json`, `messages/id.json`.

**How.**

2.1 Curly quotes in the two hero strings the page now sets large (the source is the truth; there is no build-time transform). In `messages/en.json` replace

```json
    "headline": "I build government systems for Indonesia's <em>new capital</em>.",
    "subheadline": "I'm Fathul, a fullstack developer at Otorita IKN. I take projects from a written spec to production. After hours I build explainers and tools about Indonesia.",
```

with

```json
    "headline": "I build government systems for Indonesia’s <em>new capital</em>.",
    "subheadline": "I’m Fathul, a fullstack developer at Otorita IKN. I take projects from a written spec to production. After hours I build explainers and tools about Indonesia.",
```

(The Indonesian strings have no apostrophes.)

2.2 In `"home"` → `"hero"`, after the `"availability"` line, add — EN:

```json
    "location": "Nusantara, East Kalimantan",
    "local_time": "WITA, UTC+8, <clock></clock> local time",
    "cta_cv_view": "View CV",
```

ID:

```json
    "location": "Nusantara, Kalimantan Timur",
    "local_time": "WITA, UTC+8, <clock></clock> waktu setempat",
    "cta_cv_view": "Lihat CV",
```

2.3 In `"home"`, as the first key (before `"hero"`), add — EN: `"meta_title": "Andi Fathul Mukminin — Fullstack developer at Otorita IKN",` · ID: `"meta_title": "Andi Fathul Mukminin — Fullstack developer di Otorita IKN",`

2.4 In `"home"`, after the `"flagship"` object, add — EN:

```json
  "register": {
    "title": "Government systems for Otorita IKN",
    "col_system": "System",
    "col_number": "What users notice",
    "col_status": "Status",
    "total": "{count} systems:",
    "part_live": "{count} live",
    "part_registration": "{count} with open registration",
    "part_internal": "{count} behind the OIKN login",
    "part_staging": "{count} on staging",
    "part_waiting": "{count} waiting to launch",
    "note": "Every number comes from the system’s own case study.",
    "on_screen": "On screen"
  },
  "career": {
    "title": "Shipping software to production since {year}",
    "link": "The full CV",
    "col_org": "Organisation",
    "col_role": "Role",
    "col_years": "Years"
  },
```

ID:

```json
  "register": {
    "title": "Sistem pemerintahan untuk Otorita IKN",
    "col_system": "Sistem",
    "col_number": "Yang dirasakan pengguna",
    "col_status": "Status",
    "total": "{count} sistem:",
    "part_live": "{count} live",
    "part_registration": "{count} dengan pendaftaran terbuka",
    "part_internal": "{count} di balik login OIKN",
    "part_staging": "{count} di staging",
    "part_waiting": "{count} menunggu peluncuran",
    "note": "Setiap angka berasal dari studi kasus sistemnya sendiri.",
    "on_screen": "Di layar"
  },
  "career": {
    "title": "Merilis perangkat lunak ke produksi sejak {year}",
    "link": "CV lengkap",
    "col_org": "Organisasi",
    "col_role": "Peran",
    "col_years": "Tahun"
  },
```

2.5 In `"home"` → `"lab"`, replace the `"kicker"` and `"tabs_label"` lines with — EN:

```json
    "map_title": "{count} lab projects, by the problem they solve",
    "map_also": "Plus {count} of the government systems above",
    "map_all": "All {count}",
    "map_foot": "Search all of them by name, topic or stack in the lab.",
```

ID:

```json
    "map_title": "{count} proyek lab, menurut masalah yang diselesaikan",
    "map_also": "Ditambah {count} sistem pemerintahan di atas",
    "map_all": "Semua {count}",
    "map_foot": "Cari semuanya berdasarkan nama, topik, atau stack di lab.",
```

Keep `"title"`, `"subtitle"` and `"view_all"` in `home.lab` (phase 5's `/lab` h1 uses `home.lab.title`). The one-line description of each problem shape is **not** a message: phase 2 keeps it in `content/taxonomy.json` (`shapeDesc`) and exports it as `SHAPE_DESC` from `lib/topics.ts`. The page reads `SHAPE_DESC[shape][locale]` (Task 9); don't add `shape_desc_*` keys.

2.6 Remove keys only the deleted components read, in both files: `home.hero.fact_government`, `home.hero.fact_lab`, `home.hero.fact_live`, `home.hero.collage_label`, the whole `home.stack` object, and `home.process.subtitle` and `home.process.steps`. Keep `home.process.title` and `home.process.note` (About and the colophon), `home.stats` (About), `home.cta` (back cover), `home.flagship` (`/work` until phase 5, and `view_all`/`read` here), `home.hero.cta_work` and `cta_cv`.

**Acceptance.** Key parity prints `[] []`:

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?f(v,p+k+'.'):[p+k]);const e=new Set(f(require('./messages/en.json'))),i=new Set(f(require('./messages/id.json')));console.log([...e].filter(k=>!i.has(k)),[...i].filter(k=>!e.has(k)))"
```

and `grep -rn "fact_government\|collage_label\|tabs_label\|stack.subtitle\|process.steps" app components` prints only lines in files Task 10 deletes.

---

## Task 3 — Shared helpers (`lib/register.ts`, `lib/career.ts`)

Both are pure (no `fs`, no next-intl), so phase 5's client components can import them. There is **no** `lib/status.ts` and **no** `lib/crop.ts` (CONTRACTS §3.2, §9): glyphs and summary buckets come from `statusOf()`, and the exhibit crop is a pixel crop computed inside `ExhibitPicture` (Task 4.4).

### 3.1 `lib/register.ts`

```ts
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
```

If `tsc` reports that `StatusBucket` or `ProjectStatus` isn't exported from `lib/project.ts`, phase 2 isn't merged as CONTRACTS §3.2 writes it: stop, don't add the export here.

With phase 2's data (CONTRACTS §3.2: Aksara and JDIH live; Jejak Penanaman registration; Daily Taqwa, eKiosk and E-Monev internal; Lantara staging; Dashboard SAKTI unreleased with its note, Montara and Edutara private, so 3 waiting) the EN sentence is "10 systems: 2 live, 1 with open registration, 3 behind the OIKN login, 1 on staging, and 3 waiting to launch." and the ID one "10 sistem: 2 live, 1 dengan pendaftaran terbuka, 3 di balik login OIKN, 1 di staging, dan 3 menunggu peluncuran." The rule that matters: **the counts equal `statusOf(p).bucket` over `showcase.work`**, the same numbers as `getPortfolioStats('government').buckets`. If the owner later changes a `release`, the sentence follows; never edit the sentence or a manifest to make it match.

### 3.2 `lib/career.ts`

The record is built from `cv.experience` in `messages/*.json`, the same entries the CV page prints, so the two never disagree. Dates are parsed from the English `meta` line ("Jun 2025 – present · …"); role, organisation and place come from the page's language.

This is the pre-07 input (CONTRACTS §5.1). Phase 07 replaces `cv.experience[]` with structured `start`/`end`/`place`/`mode` fields and, **in the same commit**, rewrites the inside of `careerRoles()` and `CvEntry` as CONTRACTS §5.1 shows. The exported names (`CvEntry`, `CareerRole`, `careerRoles(en, local, locale, now?)`, `monthIndex`, `careerAxis`) and the `CareerRole` shape stay, so `app/[locale]/page.tsx` never changes for it. Keep those names and that shape exactly.

```ts
/**
 * Career record for the home page (DESIGN-SPEC §5.6), read from
 * messages/<locale>.json → cv.experience. Each entry's `meta` starts with its
 * dates ("Dec 2021 – May 2025 · South Jakarta · hybrid"); the English entry is
 * the one parsed, because its month names are fixed.
 */
import { formatTimeframe } from './project';

export interface CvEntry {
  role: string;
  org: string;
  meta: string;
}

export interface CareerRole {
  org: string;
  role: string;
  place: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, or "ongoing" */
  end: string;
  /** First month after the bar ends (YYYY-MM): end + 1, or next month while ongoing. */
  barTo: string;
  current: boolean;
  /** "Jun 2025 – present" / "Jun 2025 – sekarang" */
  when: string;
}

const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};
/** Segments of `meta` that describe the job, not the place. */
const NOT_PLACE = /directorate|direktorat|civil service|jabatan/i;

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

export function monthIndex(value: string): number {
  const [y, m] = value.split('-').map(Number);
  return y * 12 + (m - 1);
}

function nextMonth(value: string): string {
  const i = monthIndex(value) + 1;
  return ym(Math.floor(i / 12), (i % 12) + 1);
}

function parseRange(meta: string): { start: string; end: string } {
  const first = meta.split(' · ')[0].trim();
  const m = /^([A-Z][a-z]{2}) (\d{4}) – (?:(present)|([A-Z][a-z]{2}) (\d{4}))$/.exec(first);
  if (!m || !MONTHS[m[1]] || (m[4] && !MONTHS[m[4]])) {
    throw new Error(`cv.experience meta "${meta}": expected "Mon YYYY – Mon YYYY" or "Mon YYYY – present" before the first " · "`);
  }
  const start = ym(Number(m[2]), MONTHS[m[1]]);
  return { start, end: m[3] ? 'ongoing' : ym(Number(m[5]), MONTHS[m[4]]) };
}

export function careerRoles(en: CvEntry[], local: CvEntry[], locale: string, now = new Date()): CareerRole[] {
  const thisMonth = ym(now.getFullYear(), now.getMonth() + 1);
  return en.map((entry, i) => {
    const { start, end } = parseRange(entry.meta);
    const l = local[i] ?? entry;
    const place = l.meta
      .split(' · ')
      .slice(1)
      .filter((s) => !NOT_PLACE.test(s))
      .join(', ');
    return {
      org: l.org.replace(/\s*\(.*\)\s*$/, ''),
      role: l.role,
      place,
      start,
      end,
      barTo: nextMonth(end === 'ongoing' ? thisMonth : end),
      current: end === 'ongoing',
      when: formatTimeframe({ start, end }, locale),
    };
  });
}

/** January of the first year to January after the last month shown. */
export function careerAxis(roles: CareerRole[]): { from: string; to: string } {
  const firstYear = Math.min(...roles.map((r) => Number(r.start.slice(0, 4))));
  const lastYear = Math.max(...roles.map((r) => Number(r.barTo.slice(0, 4)) - (r.barTo.endsWith('-01') ? 1 : 0)));
  return { from: ym(firstYear, 1), to: ym(lastYear + 1, 1) };
}
```

Expected from today's messages (built in Dec 2026): Otorita IKN Jun 2025 – present (bar to 2027-01), Kubikasi Dec 2021 – May 2025, Platon Feb 2022 – Feb 2023, PT PLN UIP Sulawesi Jun – Nov 2021; axis 2021-01 → 2027-01; places "Nusantara, on-site", "South Jakarta, hybrid", "Yogyakarta, remote", "Makassar, on-site" (ID "Nusantara, di kantor", "Jakarta Selatan, hybrid", …).

**Acceptance.** `npx tsc --noEmit --incremental false` passes; `npm run lint` passes.

---

## Task 4 — Small shared components and the swap behaviour

### 4.1 `StatusMark` and `LocalTime` (exist from phase 3; don't recreate)

Phase 3 owns both (CONTRACTS §4). This phase only calls them:

- `import StatusMark from './StatusMark'` → `<StatusMark status={s.key} label={s.label} />`, where `s` is `statusOf(p, locale)` (server) or `dto.status` (client). `status` is the `StatusKey`, never the whole object; `label` is already localised (the statusNote when there is one, else the status word). The glyph comes from `statusOf()` inside `StatusMark`.
- `import LocalTime from './LocalTime'` → `<LocalTime locale={locale} />` inside a `t.rich` tag. Don't add a prop.

### 4.2 `components/MorphName.tsx`

The case-study hero carries `shot-<slug>`. On home the same system appears twice (row thumbnail below 1024 px, preview layer from 1024 px), and only one of them may hold the name at a time (DESIGN-SPEC §7.4). This wrapper gives its child the name only while a media query matches; otherwise the `<ViewTransition>` gets React's auto name and `default="none"`, so it never animates. The element type never changes, so the child is never remounted.

```tsx
'use client';

import { useCallback, useSyncExternalStore, ViewTransition, type ReactNode } from 'react';

export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** Gives the child `view-transition-name: <name>` (the card → case-study morph) only while `media` matches. */
export default function MorphName({ name, media, children }: { name: string; media: string; children: ReactNode }) {
  const on = useMedia(media);
  return (
    <ViewTransition name={on ? name : undefined} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
```

### 4.3 `lib/use-swap.ts` and `components/SwapScope.tsx`

DESIGN-SPEC §7.3, exactly: active only at ≥ 1024 px; `pointerenter` on a row starts an 80 ms timer and `pointerleave` cancels it; `focusin` swaps at once; the new layer is unhidden at opacity 0, its image is decoded first, then it fades in over 120 ms on top of the old layer, which stays opaque underneath and is hidden 140 ms later; rows get `data-active`; no scale, nothing loops. Touch pointers are ignored (below 1024 px rows are plain links, and a tap on a wide tablet just navigates).

The hook works on the DOM, not on React state, so the server-rendered rows and layers are never re-rendered. It is shared by the home register and the `/work` dossier (phase 5).

`lib/use-swap.ts`:

```ts
import { useEffect, type RefObject } from 'react';

/** Hover intent before a row swaps the plate (DESIGN-SPEC §2.9 --swap-intent). */
export const SWAP_INTENT_MS = 80;
/** The old layer stays under the new one while it fades in (--dur-swap 120 ms + 20 ms). */
const OVERLAP_MS = 140;
const WIDE = '(min-width: 1024px)';

/**
 * Rows: [data-preview="<slug>"]. Layers: [data-layer="<slug>"], exactly one
 * without `hidden`. Both live inside the element `scopeRef` points at.
 */
export function useSwap(scopeRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    const wide = window.matchMedia(WIDE);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let detach: (() => void) | null = null;

    const attach = () => {
      const rows = Array.from(scope.querySelectorAll<HTMLElement>('[data-preview]'));
      const layers = Array.from(scope.querySelectorAll<HTMLElement>('[data-layer]'));
      const layerOf = (slug: string) => layers.find((l) => l.dataset.layer === slug) ?? null;
      let current = layers.find((l) => !l.hidden) ?? null;
      let pending: string | null = null;
      let token = 0;
      let timer = 0;
      let hideTimer = 0;

      const show = async (slug: string, row: HTMLElement) => {
        const next = layerOf(slug);
        if (!next || next === current) return;
        const mine = ++token;
        pending = slug;
        for (const r of rows) r.toggleAttribute('data-active', r === row);
        next.classList.add('is-entering');
        next.setAttribute('data-top', '');
        next.hidden = false;
        const img = next.querySelector('img');
        if (img) {
          img.loading = 'eager';
          try {
            await img.decode();
          } catch {
            // A broken or slow image: show the layer anyway rather than stick.
          }
        }
        if (mine !== token) {
          // A newer swap started while this image decoded. Put this layer away
          // unless the newer swap wants the very same layer.
          if (pending !== slug && next !== current) {
            next.hidden = true;
            next.classList.remove('is-entering');
            next.removeAttribute('data-top');
          }
          return;
        }
        pending = null;
        const prev = current;
        current = next;
        prev?.removeAttribute('data-top');
        requestAnimationFrame(() => next.classList.remove('is-entering'));
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(
          () => {
            for (const l of layers) if (l !== current) l.hidden = true;
          },
          reduce.matches ? 0 : OVERLAP_MS
        );
      };

      const offs = rows.map((row) => {
        const slug = row.dataset.preview ?? '';
        const onEnter = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return;
          window.clearTimeout(timer);
          timer = window.setTimeout(() => void show(slug, row), SWAP_INTENT_MS);
        };
        const onLeave = () => window.clearTimeout(timer);
        const onFocus = () => {
          window.clearTimeout(timer);
          void show(slug, row);
        };
        row.addEventListener('pointerenter', onEnter);
        row.addEventListener('pointerleave', onLeave);
        row.addEventListener('focusin', onFocus);
        return () => {
          row.removeEventListener('pointerenter', onEnter);
          row.removeEventListener('pointerleave', onLeave);
          row.removeEventListener('focusin', onFocus);
        };
      });

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(hideTimer);
        token++;
        offs.forEach((off) => off());
      };
    };

    const sync = () => {
      detach?.();
      detach = wide.matches ? attach() : null;
    };
    sync();
    wide.addEventListener('change', sync);
    return () => {
      wide.removeEventListener('change', sync);
      detach?.();
    };
  }, [scopeRef]);
}
```

`components/SwapScope.tsx`:

```tsx
'use client';

import { useRef, type ReactNode } from 'react';
import { useSwap } from '@/lib/use-swap';

/** Wraps server-rendered rows and layers and gives them the swap behaviour (lib/use-swap.ts). */
export default function SwapScope({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwap(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
```

### 4.4 `components/ExhibitPicture.tsx`

The image inside an `exhibit` `PlateFrame`: a CSS crop of the full screen when the screen has phase 2's pixel `preview` crop, else the 960 × 540 `thumb-lg.webp` with `object-position: media.focus`. Never a filter, zoom or tint. The crop maths lives in this file (there is no `lib/crop.ts`). All values are pixels of the screen file, as CONTRACTS §3.1 requires: `x`, `y` = the crop's top-left corner, `w` = its width, height = `w × 9/16`.

```tsx
import Image from 'next/image';
import type { CSSProperties } from 'react';
import type { ExhibitImage, PixelCrop } from '@/lib/register';

/**
 * Place a full screen (width × height px) inside a 16:9 frame so that only
 * the pixel crop shows (DESIGN-SPEC §2.8): no pre-cut files, no sharp at
 * build. The frame is PlateFrame's `relative overflow-hidden aspect-video`.
 * Percentages: width and left are relative to the frame width (= crop.w px),
 * top to the frame height (= crop.w × 9/16 px).
 */
function cropStyle(crop: PixelCrop, width: number): CSSProperties {
  const cropH = (crop.w * 9) / 16;
  return {
    position: 'absolute',
    maxWidth: 'none',
    height: 'auto',
    width: `${(width / crop.w) * 100}%`,
    left: `${(-crop.x / crop.w) * 100}%`,
    top: `${(-crop.y / cropH) * 100}%`,
  };
}

export default function ExhibitPicture({
  image,
  alt,
  priority = false,
}: {
  image: ExhibitImage;
  /** "" inside an aria-hidden pane. */
  alt: string;
  /** The default layer: fetchPriority high. Every layer stays loading="lazy" so a display:none pane loads nothing on phones. */
  priority?: boolean;
}) {
  if (image.crop) {
    return (
      <Image
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        fetchPriority={priority ? 'high' : 'auto'}
        style={cropStyle(image.crop, image.width)}
      />
    );
  }
  return (
    <Image
      src={image.src}
      alt={alt}
      fill
      sizes="(min-width: 1024px) 40vw, 100vw"
      loading="lazy"
      fetchPriority={priority ? 'high' : 'auto'}
      className="object-cover"
      style={{ objectPosition: image.focus }}
    />
  );
}
```

For Daily Taqwa (`beranda.webp`, 1600 × 917, `preview { x: 265, y: 330, w: 866 }`, so the crop is 866 × 487 px) this gives width ≈ 184.8 %, left ≈ −30.6 %, top ≈ −67.7 %, the same as the mock.

### 4.5 CSS for the swap and the active row

Phase 1 already ships the swap fade and the row tick (CONTRACTS §1: `.preview__layer` with its opacity transition, `.preview__layer.is-entering { opacity: 0 }`, `.row-tick::before`, `.row-tick[data-active]::before`). The layers in Task 6.2 carry the class `preview__layer`, and `lib/use-swap.ts` toggles `is-entering`, so those rules apply as they are. Don't copy them.

Append to the end of `@layer components` in `app/globals.css` only the two rules phase 1 doesn't have:

```css
  /* Phase 4: the incoming swap layer sits on top of the outgoing one (lib/use-swap.ts sets data-top). */
  .preview__layer[data-top] { z-index: 1; }
  /* Below 1024px the register rows are plain links: no tick. */
  @media (max-width: 1023.98px) {
    .row-tick::before { display: none; }
  }
```

The reduced-motion block from phase 1 already makes the fade instant.

**Acceptance.** `npx tsc --noEmit --incremental false` and `npm run lint` pass (the hooks use `useSyncExternalStore` and DOM effects, so `react-hooks/set-state-in-effect` has nothing to flag). `grep -c "preview__layer" app/globals.css` prints `3`.

---

## Task 5 — `components/FirstScreen.tsx`

**What.** DESIGN-SPEC §6.1 H1: name as the `h1` (Newsreader, `text-name`, weight 400 below 30 rem and 300 above, because 300 is only allowed at ≥ 48 px; `text-name` switches the weight and sets the letter-spacing by itself, so the h1 carries no `font-*` weight class and no tracking), location and WITA time top right, the claim as a `<p>` (the `<em>` in `home.hero.headline` is stripped: headlines are one colour), the sub, **View CV** (the page's one filled button) and **Contact**, and the availability line with an 8 px live dot. Nothing animates.

Layout: 1440 → name left, meta right-aligned; claim on one line from 1200 px (`max-w-[34ch]` below); sub in cols 1–6 and actions + availability in cols 8–12, bottom-aligned, from 1024 px. Below 1024 they stack. Below 640 the meta goes under the name, left-aligned, and the two buttons share the row equally.

```tsx
import type { ReactNode } from 'react';
import { Button } from './ui/Button';
import { Container } from './ui/Container';

export default function FirstScreen({
  name,
  location,
  localTime,
  claim,
  sub,
  cv,
  contact,
  availability,
}: {
  name: string;
  location: string;
  /** home.hero.local_time rendered with t.rich, the clock already inside. */
  localTime: ReactNode;
  claim: string;
  sub: string;
  cv: string;
  contact: string;
  availability: string;
}) {
  return (
    <Container as="section" aria-labelledby="name-h" className="pt-[clamp(1.75rem,1rem+2.6vw,3rem)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <h1 id="name-h" className="text-balance font-heading text-name text-ink">
          {name}
        </h1>
        <p className="text-small text-muted sm:whitespace-nowrap sm:pt-3 sm:text-right">
          <b className="font-medium text-ink">{location}</b>
          <br />
          {localTime}
        </p>
      </div>
      <p className="mt-[clamp(0.75rem,0.5rem+1vw,1.25rem)] max-w-[34ch] text-balance font-heading text-claim text-ink min-[75rem]:max-w-none">
        {claim}
      </p>
      <div className="mt-[clamp(1.25rem,0.9rem+1.2vw,1.75rem)] grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-6">
        <p className="col-span-12 max-w-[34rem] text-pretty text-lead text-prose lg:col-span-6">{sub}</p>
        <div className="col-span-12 lg:col-span-5 lg:col-start-8">
          <div className="flex flex-wrap gap-3 max-sm:[&>*]:flex-1">
            <Button href="/cv" variant="primary" size="lg">
              {cv}
            </Button>
            <Button href="/contact" variant="secondary" size="lg">
              {contact}
            </Button>
          </div>
          <p className="mt-3.5 flex items-baseline gap-2.5 text-small text-muted">
            <span aria-hidden="true" className="size-2 shrink-0 -translate-y-px rounded-full bg-live" />
            {availability}
          </p>
        </div>
      </div>
    </Container>
  );
}
```

`FirstScreen` has no `'use client'` and doesn't import `LocalTime`: the page renders the clock inside `t.rich` and passes the result as `localTime` (Task 9). `LocalTime` is the only client island in it. The "View CV" button is the first `a[href="/<locale>/cv/"]` inside `<main>`, the selector the QA kit measures (CONTRACTS §7): keep it first.

**Acceptance (after Task 9).** At 1440 × 900 the "View CV" button's top edge is ≤ 300 px from the top of the page; at 390 × 844 ≤ 470 px (EN) and ≤ 530 px (ID). The h1's computed `font-weight` is `300` at 1440 and `400` at 390 (from `text-name`; if the built `.text-name` rule has a literal weight, 01 Task 1's fallback rule wasn't applied: report it, don't add `font-light`). The time shows `HH:MM` within a second of load and the server HTML has an empty `<time>`.

---

## Task 6 — `components/GovRegister.tsx` and `components/PreviewPane.tsx`

**What.** DESIGN-SPEC §5.5 and §6.1 H2. The register is a server-rendered `<ol>` of the ten systems in `showcase.work` order. Each row: title (a `HoverPrefetchLink` whose `::after` covers the row), domain under it, the headline number with its label (or Aksara's result sentence across both columns), and `StatusMark` + built dates. From 1024 px a sticky preview plate sits in cols 8–12 and shows the hovered or focused row's screen; the active row gets a sunk ground and a 2 px ink rule on the left. Below 1024 px the pane is `display:none`, never attaches listeners (Task 4.3), and each row shows a 96 px 16:9 thumbnail. No arrows. The pane is `aria-hidden`: every fact it shows is also in the row.

### 6.1 `components/GovRegister.tsx`

```tsx
import Image from 'next/image';
import HoverPrefetchLink from './HoverPrefetchLink';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import { TextLink } from './ui/TextLink';
import type { MetricView, StatusKey } from '@/lib/project';

export interface RegisterRow {
  slug: string;
  title: string;
  domain: string;
  /** metricOf(p, p.headline): { value, label } or { text } (Aksara's result sentence). */
  headline: MetricView | null;
  /** From statusOf(p, locale): the key for the glyph, the label already localised. */
  status: { key: StatusKey; label: string };
  timeframe: string;
  thumbSm: string | null;
  /** toCardDTO(p, locale): what PrivateCover draws when there is no screen. */
  cover: PrivateCoverProps['project'];
}

/** Below 1024 px a row is a link with a thumbnail; from 1024 px a three-column ruled row. */
export const NARROW = '(max-width: 1023.98px)';

export default function GovRegister({
  rows,
  activeSlug,
  columns,
  listLabel,
  foot,
}: {
  rows: RegisterRow[];
  activeSlug: string;
  columns: { system: string; number: string; status: string };
  listLabel: string;
  foot: { href: string; label: string; note: string };
}) {
  return (
    <div className="col-span-12 border-t border-ink lg:col-span-7">
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] gap-x-4 border-b border-line px-3 py-2.5 text-label font-medium text-subtle lg:grid"
      >
        <span>{columns.system}</span>
        <span>{columns.number}</span>
        <span>{columns.status}</span>
      </div>
      <ol aria-label={listLabel}>
        {rows.map((row) => (
          <li
            key={row.slug}
            data-preview={row.slug}
            data-active={row.slug === activeSlug ? '' : undefined}
            className="row-tick group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 border-b border-line py-4 [grid-template-areas:'thumb_sys'_'thumb_num'_'thumb_stat'] hover:bg-sunk focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink lg:min-h-19 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] lg:items-baseline lg:gap-x-4 lg:px-3 lg:py-3.5 lg:[grid-template-areas:'sys_num_stat'] lg:focus-within:bg-sunk lg:data-[active]:bg-sunk"
          >
            <div aria-hidden="true" className="[grid-area:thumb] lg:hidden">
              <MorphName name={`shot-${row.slug}`} media={NARROW}>
                <PlateFrame variant="thumb">
                  {row.thumbSm ? (
                    <Image src={row.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                  ) : (
                    <PrivateCover project={row.cover} size="mono" fill instance="row" />
                  )}
                </PlateFrame>
              </MorphName>
            </div>

            <div className="[grid-area:sys]">
              <HoverPrefetchLink
                href={`/work/${row.slug}`}
                className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
              >
                {row.title}
              </HoverPrefetchLink>
              <small className="mt-0.5 block text-label text-muted">{row.domain}</small>
            </div>

            {row.headline?.text ? (
              <p className="text-small text-prose [grid-area:num]">{row.headline.text}</p>
            ) : row.headline?.value ? (
              <p className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 [grid-area:num] lg:grid-cols-[6.5rem_minmax(0,1fr)] lg:max-[75rem]:grid-cols-1 lg:max-[75rem]:gap-y-0.5">
                <span className="whitespace-nowrap font-heading text-[1.125rem] leading-[1.2] tracking-[-0.01em] text-ink lg:text-right lg:text-[1.375rem] lg:max-[75rem]:text-left">
                  {row.headline.value}
                </span>
                <span className="text-small text-muted">{row.headline.label}</span>
              </p>
            ) : (
              <span className="[grid-area:num]" />
            )}

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 [grid-area:stat] lg:flex-col lg:gap-1">
              <StatusMark status={row.status.key} label={row.status.label} />
              <span className="text-label text-subtle">{row.timeframe}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 text-small text-subtle">
        <TextLink href={foot.href}>{foot.label}</TextLink>
        <span>{foot.note}</span>
      </div>
    </div>
  );
}
```

Notes:

- **Focus.** The row's focus ring is the inset 2 px ink outline on the `<li>`'s `focus-within`. The title link sets `focus-visible:outline-none` **only because** that row outline replaces it (DESIGN-SPEC §10: never remove an outline without a visible replacement). If you change the row's `focus-within` classes, delete `focus-visible:outline-none` from the link too.
- The hidden thumbnail at ≥ 1024 px is `display:none`, so `loading="lazy"` never fetches it on desktop.
- `PrivateCover` reads `cover.label` and `cover.note` itself. The page passes no cover label (there is no `work.cover_internal`). `size="mono"` is the thumbnail monogram (CONTRACTS §3.7).
- The thumbnail frame is `PlateFrame variant="thumb"`, not `Plate`: the page renders the inside itself (`<Image fill>` or `PrivateCover fill`).

### 6.2 `components/PreviewPane.tsx`

One layer per system; only the default layer is visible. Layers stack in one grid cell, so the pane is as tall as the visible layer and the incoming layer can sit on top of the outgoing one (`data-top`). The default layer's plate plays the folio-mark `register` once per tab (`PlateFrame register` + phase 1's intro gate). Each layer has the class `preview__layer` so phase 1's swap fade applies (Task 4.5).

```tsx
import ExhibitPicture from './ExhibitPicture';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import type { ExhibitImage } from '@/lib/register';
import type { StatusKey } from '@/lib/project';

export interface PreviewItem {
  slug: string;
  title: string;
  domain: string;
  /** headlineText(): "~2,000 OIKN employees served" */
  headline: string;
  status: { key: StatusKey; label: string };
  host: string | null;
  image: ExhibitImage | null;
  /** toCardDTO(p, locale), for PrivateCover when image is null. */
  cover: PrivateCoverProps['project'];
}

export const WIDE = '(min-width: 1024px)';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export default function PreviewPane({
  items,
  defaultSlug,
  onScreen,
}: {
  items: PreviewItem[];
  defaultSlug: string;
  onScreen: string;
}) {
  return (
    <aside
      aria-hidden="true"
      className="sticky top-[calc(var(--header-h)+1.75rem)] col-span-5 col-start-8 hidden px-3.5 pt-3.5 lg:block"
    >
      <div className="grid">
        {items.map((item) => {
          const isDefault = item.slug === defaultSlug;
          return (
            <div
              key={item.slug}
              data-layer={item.slug}
              hidden={!isDefault}
              className="preview__layer bg-paper [grid-area:1/1]"
            >
              <MorphName name={`shot-${item.slug}`} media={WIDE}>
                <PlateFrame variant="exhibit" register={isDefault}>
                  {item.image ? (
                    <ExhibitPicture image={item.image} alt="" priority={isDefault} />
                  ) : (
                    <PrivateCover project={item.cover} size="md" fill instance="pane" />
                  )}
                </PlateFrame>
              </MorphName>
              <div className="mt-5.5 border-t border-line pt-3.5">
                <p className="text-label font-semibold text-ink">{onScreen}</p>
                <p className="mt-1 text-small text-prose">
                  <b className="font-semibold text-ink">{item.title}</b>, {lowerFirst(item.domain)}. {item.headline}.
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <StatusMark status={item.status.key} label={item.status.label} />
                  {item.host && <span className="text-label text-subtle">{item.host}</span>}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
```

The layer's `bg-paper` keeps the outgoing layer from showing through the incoming caption while it fades. The register row's thumbnail cover uses `instance="row"` and the pane's `instance="pane"`, so a private system's cover can appear twice on the page without duplicate ids.

**Acceptance (after Task 9).**

- `/en/` at 1440 × 900: the register's first row is Daily Taqwa ("~2,000 OIKN employees served", "Login required", "Apr – Jun 2026"); the pane shows the cropped Daily Taqwa portal (banner and prayer windows, no zero counters) inside four folio marks, and under it "On screen" / "**Daily Taqwa**, attendance at Masjid Negara. ~2,000 OIKN employees served." / "Login required · dailytaqwa.kotacerdas.id".
- Aksara's number cell reads its `glance.result` sentence ("Live at aksara.ikn.go.id, built solo since July 2026") across both columns.
- Dashboard SAKTI's row reads "Awaiting Ministry credentials" with the open-circle glyph (`unreleased`, its `statusNote` as the label).
- Montara's and Edutara's layers show `PrivateCover`, never a screenshot; their rows read their `statusNote` ("Private, awaiting launch", "Private, switch-over pending") with the lock glyph.
- From 1024 to 1199 px each number sits above its label; at 1200+ they sit side by side.
- At 390 px there is no pane; each row is thumb + title/domain + number + status/built, and tapping anywhere on a row opens its case study.

---

## Task 7 — `components/CareerRecord.tsx`

**What.** DESIGN-SPEC §5.6: a ruled table (organisation, role + place, a month-accurate timeline track, years) directly after the register, headed "Shipping software to production since 2021". Bars are 8 px; the current role is ink, past roles `line-strong`; overlaps (Platon inside Kubikasi) show as they were. **Static: never animated.** Below 640 px: organisation and dates on one line, role and place under it, then a full-width 16 px track.

```tsx
import { TextLink } from './ui/TextLink';
import { monthIndex, type CareerRole } from '@/lib/career';

export default function CareerRecord({
  title,
  link,
  columns,
  roles,
  axis,
  education,
}: {
  title: string;
  link: { href: string; label: string };
  columns: { org: string; role: string; years: string };
  roles: CareerRole[];
  axis: { from: string; to: string };
  education: { label: string; text: string };
}) {
  const span = monthIndex(axis.to) - monthIndex(axis.from);
  const pct = (ym: string) => ((monthIndex(ym) - monthIndex(axis.from)) / span) * 100;
  const firstYear = Number(axis.from.slice(0, 4));
  const years = Array.from({ length: Number(axis.to.slice(0, 4)) - firstYear }, (_, i) => firstYear + i);
  const grid = 'sm:grid-cols-[minmax(0,2.6fr)_minmax(0,3fr)_minmax(0,5fr)_minmax(0,1.9fr)]';

  return (
    <section aria-labelledby="career-h" className="mt-(--section)">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="career-h" className="font-heading text-h2 text-ink">
          {title}
        </h2>
        <TextLink href={link.href}>{link.label}</TextLink>
      </div>
      <div className="mt-6 border-t border-ink">
        <div
          aria-hidden="true"
          className={`hidden min-h-10 items-center gap-x-(--col-gap) border-b border-line text-label sm:grid ${grid}`}
        >
          <span className="font-medium text-muted">{columns.org}</span>
          <span className="font-medium text-muted">{columns.role}</span>
          <span className="relative h-10 text-subtle">
            {years.map((y) => (
              <span
                key={y}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 tabular-nums"
                style={{ left: `${pct(`${y}-07`)}%` }}
              >
                {y}
              </span>
            ))}
          </span>
          <span className="text-right font-medium text-muted">{columns.years}</span>
        </div>
        <ol>
          {roles.map((r) => (
            <li
              key={`${r.org}-${r.start}`}
              className={`grid grid-cols-[minmax(0,1fr)_auto] gap-y-1 border-b border-line py-4 [grid-template-areas:'org_dates'_'role_role'_'track_track'] sm:min-h-17 sm:items-center sm:gap-x-(--col-gap) sm:py-3 sm:[grid-template-areas:'org_role_track_dates'] ${grid}`}
            >
              <span className="font-heading text-[1.25rem] leading-[1.2] text-ink [grid-area:org]">{r.org}</span>
              <span className="text-small font-medium leading-[1.4] text-ink [grid-area:role]">
                {r.role}
                <span className="font-normal text-muted max-sm:before:content-[',_'] sm:block">{r.place}</span>
              </span>
              <span
                aria-hidden="true"
                className="relative h-4 [grid-area:track] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-line sm:h-6"
              >
                {years.slice(1).map((y) => (
                  <span key={y} className="absolute inset-y-0 w-px bg-line" style={{ left: `${pct(`${y}-01`)}%` }} />
                ))}
                <i
                  className={`absolute top-1/2 h-2 -translate-y-1/2 ${r.current ? 'bg-ink' : 'bg-line-strong'}`}
                  style={{ left: `${pct(r.start)}%`, width: `${pct(r.barTo) - pct(r.start)}%` }}
                />
              </span>
              <span className="text-right text-label leading-[1.4] text-muted tabular-nums [grid-area:dates]">{r.when}</span>
            </li>
          ))}
        </ol>
        <p className="pt-4 text-small text-muted">
          <b className="font-medium text-ink">{education.label}</b>
          {' '}
          {education.text}
        </p>
      </div>
    </section>
  );
}
```

`.track` bars carry no transition and no animation class: the reduced-motion and "no animated data" rules hold by construction.

**Acceptance (after Task 9).** Four rows in the order of `cv.experience`; the Otorita IKN bar is ink and ends at the right edge of 2026; the Platon bar sits inside the Kubikasi span; year labels 2021–2026 are centred over their year; at 390 px "Otorita IKN" and "Jun 2025 – present" share a line.

---

## Task 8 — `components/BindingStrip.tsx` and `components/LabMap.tsx`

### 8.1 `components/BindingStrip.tsx`

DESIGN-SPEC §4.3 #4: a 48 px band between hairlines, folio marks at 7 % ink, whole 3 rem tiles. Presentational only. (`repeat` and `repeat-x` render identically here because the band is exactly one tile tall.)

```tsx
/** The folio band between the career record and the lab (DESIGN-SPEC §4.3, placement 4). */
export default function BindingStrip() {
  return (
    <div role="presentation" className="relative mt-(--section) h-12 border-y border-line text-ink">
      <span aria-hidden="true" className="pattern-folio inset-0 opacity-[0.07] [--tile:3rem]" />
    </div>
  );
}
```

### 8.2 `components/LabMap.tsx`

DESIGN-SPEC §5.7 and §6.1 H5: five typographic rows by problem shape, in the order workflow, data, tool, explainer, game. Each row: label and description (cols 1–4), count (col 5, Newsreader 36 px, right-aligned), up to four example titles as comma-separated underlined links (cols 6–11, Newsreader 19 px), "Plus {n} of the government systems above" when government systems share the shape, and "All {n}" → `/lab?type=<shape>` (col 12) when the count is above 4. No thumbnails, no arrows; government titles never appear here.

```tsx
import { Fragment } from 'react';
import HoverPrefetchLink from './HoverPrefetchLink';
import { TextLink } from './ui/TextLink';

export interface LabMapRow {
  key: string;
  label: string;
  desc: string;
  count: number;
  examples: { slug: string; title: string }[];
  /** "Plus 7 of the government systems above", or null. */
  also: string | null;
  /** "All 30" link, or null when count ≤ 4. */
  all: { href: string; label: string } | null;
}

export default function LabMap({
  title,
  deck,
  rows,
  foot,
}: {
  title: string;
  deck: string;
  rows: LabMapRow[];
  foot: { text: string; href: string; label: string };
}) {
  return (
    <section aria-labelledby="map-h" className="mt-(--section)">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="map-h" className="font-heading text-h2 text-ink">
          {title}
        </h2>
        <p className="max-w-[36rem] text-body text-muted">{deck}</p>
      </div>
      <ol className="mt-7 border-t border-ink">
        {rows.map((row) => (
          <li
            key={row.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-y-2 border-b border-line py-5 [grid-template-areas:'what_n'_'ex_ex'_'all_all'] sm:grid-cols-12 sm:gap-x-(--col-gap) sm:[grid-template-areas:none]"
          >
            <div className="[grid-area:what] sm:col-span-5 sm:[grid-area:auto] lg:col-span-4">
              <h3 className="font-heading text-h4 text-ink">{row.label}</h3>
              <p className="mt-1 max-w-[22rem] text-small text-muted">{row.desc}</p>
            </div>
            <p className="text-right font-heading text-[1.875rem] leading-none tracking-[-0.02em] text-ink tabular-nums [grid-area:n] sm:col-span-1 sm:text-[2.25rem] sm:[grid-area:auto]">
              {row.count}
            </p>
            <p className="font-heading text-[1.0625rem] leading-[1.5] text-ink [grid-area:ex] sm:col-span-6 sm:text-[1.1875rem] sm:[grid-area:auto] lg:col-span-6">
              {row.examples.map((ex, i) => (
                <Fragment key={ex.slug}>
                  {i > 0 && ', '}
                  <HoverPrefetchLink
                    href={`/work/${ex.slug}`}
                    className="underline decoration-line-strong decoration-1 underline-offset-[0.2em] hover:decoration-ink"
                  >
                    {ex.title}
                  </HoverPrefetchLink>
                </Fragment>
              ))}
              {row.also && <span className="mt-1 block font-sans text-label text-subtle">{row.also}</span>}
            </p>
            <p className="text-small font-medium [grid-area:all] sm:col-span-6 sm:col-start-7 sm:[grid-area:auto] lg:col-span-1 lg:col-start-12 lg:text-right">
              {row.all && (
                <HoverPrefetchLink
                  href={row.all.href}
                  className="inline-flex min-h-touch items-center text-ink underline decoration-1 underline-offset-[0.22em]"
                >
                  <span className="sr-only">{row.label}: </span>
                  {row.all.label}
                </HoverPrefetchLink>
              )}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-small text-subtle">
        <span>{foot.text}</span>
        <TextLink href={foot.href}>{foot.label}</TextLink>
      </div>
    </section>
  );
}
```

Breakpoints: below 640 px the row is "label/desc | count", then examples, then "All n" (mock); 640–1023 px cols 1–5 / 6 / 7–12 with "All n" under the examples; from 1024 px cols 1–4 / 5 / 6–11 / 12.

**Acceptance (after Task 9).** EN rows and counts: Workflow systems 1 (WA Daily Scrum Bot; "Plus 7 of the government systems above"), Data atlases 5 ("Plus 3 …"; "All 5"), Tools 9 ("All 9"), Explainers 30 ("All 30"), Games 2. No row shows a government title. "All 30" goes to `/en/lab/?type=explainer`.

---

## Task 9 — Rewrite `app/[locale]/page.tsx`

**What.** Compose the sections, compute every number from content, set the page title. Replace the whole file.

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import BindingStrip from '@/components/BindingStrip';
import CareerRecord from '@/components/CareerRecord';
import FirstScreen from '@/components/FirstScreen';
import GovRegister, { type RegisterRow } from '@/components/GovRegister';
import LabMap, { type LabMapRow } from '@/components/LabMap';
import LocalTime from '@/components/LocalTime';
import PreviewPane, { type PreviewItem } from '@/components/PreviewPane';
import SwapScope from '@/components/SwapScope';
import { Container } from '@/components/ui/Container';
import { careerAxis, careerRoles, type CvEntry } from '@/lib/career';
import { getShowcase, getTrackProjects, toCardDTO, type Project } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { exhibitOf, headlineOf, headlineText, hostOf, registerSummary } from '@/lib/register';
import type { ProblemShape } from '@/lib/shapes';
import { PERSON, routeMetadata } from '@/lib/site';
import { SHAPE_DESC } from '@/lib/topics';

/** Lab map order (DESIGN-SPEC §6.1 H5). */
const MAP_ORDER: ProblemShape[] = ['workflow', 'data', 'tool', 'explainer', 'game'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home' });
  const title = t('meta_title');
  const base = routeMetadata({ locale, path: '', title, description: t('hero.subheadline') });
  // `absolute` skips the layout's "%s — AFM Studio" template: the name leads the tab.
  return {
    ...base,
    title: { absolute: title },
    openGraph: { ...base.openGraph, title },
    twitter: { ...base.twitter, title },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'home' });
  const tw = await getTranslations({ locale, namespace: 'work' });
  const tn = await getTranslations({ locale, namespace: 'nav' });
  const tcv = await getTranslations({ locale, namespace: 'cv' });
  const tcvEn = await getTranslations({ locale: 'en', namespace: 'cv' });

  const government = getTrackProjects('government', locale);
  const lab = getTrackProjects('lab', locale);
  const showcase = getShowcase();
  const activeSlug =
    government.find((p) => p.slug === showcase.homePreview)?.slug ?? government[0]?.slug ?? '';

  // One status per project, in the page's language: label = statusNote, else the status word.
  const statusFor = (p: Project) => {
    const s = statusOf(p, locale);
    return { key: s.key, label: s.label };
  };

  // H2 — the register and its preview plate
  const rows: RegisterRow[] = government.map((p) => ({
    slug: p.slug,
    title: p.title,
    domain: p.domain ?? '',
    headline: headlineOf(p),
    status: statusFor(p),
    timeframe: p.timeframe,
    thumbSm: p.thumbSm ?? p.thumb,
    cover: toCardDTO(p, locale),
  }));
  const previews: PreviewItem[] = government.map((p) => ({
    slug: p.slug,
    title: p.title,
    domain: p.domain ?? '',
    headline: headlineText(headlineOf(p)),
    status: statusFor(p),
    host: hostOf(statusOf(p, locale)),
    image: exhibitOf(p),
    cover: toCardDTO(p, locale),
  }));
  const summary = registerSummary(government, locale, {
    total: (count) => t('register.total', { count }),
    part: (bucket, count) => t(`register.part_${bucket}`, { count }),
  });
  const preloadSrc = previews.find((i) => i.slug === activeSlug)?.image?.src;

  // H3 — career record, from the same cv.experience the CV page prints
  const roles = careerRoles(tcvEn.raw('experience') as CvEntry[], tcv.raw('experience') as CvEntry[], locale);
  const since = Math.min(...roles.map((r) => Number(r.start.slice(0, 4))));

  // H5 — the lab by problem shape (lab projects only: no system twice on home)
  const mapRows: LabMapRow[] = MAP_ORDER.map((shape) => {
    // getTrackProjects('lab') is already showcase.selected first, then newest.
    const items = lab.filter((p) => p.problemShape === shape);
    const govCount = government.filter((p) => p.problemShape === shape).length;
    return {
      key: shape,
      label: tw(`shape_${shape}`),
      desc: SHAPE_DESC[shape][locale === 'id' ? 'id' : 'en'],
      count: items.length,
      examples: items.slice(0, 4).map((p) => ({ slug: p.slug, title: p.title })),
      also: govCount > 0 ? t('lab.map_also', { count: govCount }) : null,
      all: items.length > 4 ? { href: `/lab?type=${shape}`, label: t('lab.map_all', { count: items.length }) } : null,
    };
  }).filter((row) => row.count > 0);

  return (
    <>
      {preloadSrc && (
        // React hoists this into <head>. Desktop only: the pane is display:none on phones.
        <link rel="preload" as="image" href={preloadSrc} media="(min-width: 1024px)" fetchPriority="high" />
      )}

      <FirstScreen
        name={PERSON.name}
        location={t('hero.location')}
        localTime={t.rich('hero.local_time', { clock: () => <LocalTime locale={locale} /> })}
        claim={t.raw('hero.headline').replace(/<\/?em>/g, '')}
        sub={t('hero.subheadline')}
        cv={t('hero.cta_cv_view')}
        contact={tn('contact')}
        availability={t('hero.availability')}
      />

      <Container as="section" aria-labelledby="reg-h" className="pt-[clamp(2.25rem,1.5rem+2.4vw,3.25rem)]">
        <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-3">
          <h2 id="reg-h" className="col-span-12 font-heading text-h2 text-ink lg:col-span-7">
            {t('register.title')}
          </h2>
          <p className="col-span-12 text-small text-muted lg:col-span-5">{summary}</p>
        </div>
        <SwapScope className="mt-6 grid grid-cols-12 items-start gap-x-(--col-gap)">
          <GovRegister
            rows={rows}
            activeSlug={activeSlug}
            columns={{
              system: t('register.col_system'),
              number: t('register.col_number'),
              status: t('register.col_status'),
            }}
            listLabel={t('register.title')}
            foot={{
              href: '/work',
              label: t('flagship.view_all', { count: government.length }),
              note: t('register.note'),
            }}
          />
          <PreviewPane
            items={previews}
            defaultSlug={activeSlug}
            onScreen={t('register.on_screen')}
          />
        </SwapScope>
      </Container>

      <Container>
        <CareerRecord
          title={t('career.title', { year: since })}
          link={{ href: '/cv', label: t('career.link') }}
          columns={{ org: t('career.col_org'), role: t('career.col_role'), years: t('career.col_years') }}
          roles={roles}
          axis={careerAxis(roles)}
          education={{ label: tcv('education_title'), text: `${tcv('education').split(' · ').join(', ')}.` }}
        />
      </Container>

      <Container>
        <BindingStrip />
      </Container>

      <Container>
        <LabMap
          title={t('lab.map_title', { count: lab.length })}
          deck={t('lab.subtitle')}
          rows={mapRows}
          foot={{ text: t('lab.map_foot'), href: '/lab', label: t('lab.view_all') }}
        />
      </Container>
    </>
  );
}
```

Notes for the executor:

- `t.raw('hero.headline')` returns the message with its `<em>` tags; stripping them is DESIGN-SPEC §2.5.3 ("headlines one colour"). Don't call `t('hero.headline')`: it would try to format the tag.
- If TypeScript rejects `fetchPriority` on `<link>`, remove that one attribute; the `media` attribute is the part that matters.
- `cover` passes the whole `CardDTO`; `PrivateCover` reads only `slug`, `title`, `track`, `icon`, `domain` and `coverFact` from it (CONTRACTS §3.7). The DTO stays on the server: `GovRegister` and `PreviewPane` are server components.
- `tw` (the `work` namespace) is used only for the problem-shape labels (`work.shape_*`, existing keys). No status or cover string comes from `work`.
- `careerRoles(tcvEn.raw('experience'), tcv.raw('experience'), locale)` stays exactly like this after 07: 07 changes what `lib/career.ts` parses, not this call (CONTRACTS §5.1). `home.hero.availability` is read here until 07 moves it to `profile.availability` and updates this line in its own commit.
- The page renders no `<main>` (the layout does) and nothing after the lab map: phase 3's footer draws the home back cover.
- `JSON-LD Person` stays in the layout, untouched.

**Acceptance.**

- `out/en/index.html` and `out/id/index.html` exist; the EN `<title>` is exactly `Andi Fathul Mukminin — Fullstack developer at Otorita IKN`, the ID one `Andi Fathul Mukminin — Fullstack developer di Otorita IKN`.
- The `<head>` of `out/en/index.html` holds `<link rel="preload" as="image" href="/images/projects/daily-taqwa/screens/beranda.webp" media="(min-width: 1024px)" …>`.
- The register summary reads as in Task 3.1 in each language: EN "10 systems: 2 live, 1 with open registration, 3 behind the OIKN login, 1 on staging, and 3 waiting to launch.", ID "10 sistem: 2 live, 1 dengan pendaftaran terbuka, 3 di balik login OIKN, 1 di staging, dan 3 menunggu peluncuran." Its counts equal `statusOf(p).bucket` over `showcase.work` (= `getPortfolioStats('government').buckets`), which is what the rows show.
- Total page height at 1440 px wide (including phase 3's back cover) ≤ 5,000 px. No government system appears twice on the page except its register row and its preview layer.
- No count-up, no animated bar, no arrow on any row, tile or map link.

---

## Task 10 — Delete the old home components

```bash
git rm components/Hero.tsx components/LabShelf.tsx components/ProcessSection.tsx components/SectionHeading.tsx
```

`getHeroProjects()` in `lib/content.ts` now has no reader. `lib/content.ts` belongs to phase 2, so leave it; a later cleanup removes it. (`showcase.json` has no `hero` array: CONTRACTS §3.5.)

**Acceptance.** `grep -rn "components/Hero'\|LabShelf\|ProcessSection\|SectionHeading" app components lib` prints nothing; `npm run lint` and `npx tsc --noEmit --incremental false` pass.

---

## Task 11 — Verify on the built site

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
(python3 -m http.server 4173 -d out >/dev/null 2>&1 &) ; sleep 1
```

Contract greps (each prints nothing):

```bash
ls lib/status.ts lib/crop.ts components/ProjectCover.tsx 2>/dev/null
grep -n "labelKey\|StatusLabelKey\|work\.status_\|cover_internal\|cover_walkthrough\|ProjectCover\|previewCrop\|lib/status\|lib/crop\|glyphOf\|bucketOf\|shape_desc_" app/\[locale\]/page.tsx lib/register.ts lib/career.ts lib/use-swap.ts components/FirstScreen.tsx components/GovRegister.tsx components/PreviewPane.tsx components/CareerRecord.tsx components/BindingStrip.tsx components/LabMap.tsx components/MorphName.tsx components/SwapScope.tsx components/ExhibitPicture.tsx messages/en.json messages/id.json
grep -rn "import [A-Z][A-Za-z]* from '\(@/components\|\.\)/ui/" app components
grep -rn "font-light\|<Plate variant\|<Arrow dir" app/\[locale\]/page.tsx components/FirstScreen.tsx components/GovRegister.tsx components/PreviewPane.tsx components/CareerRecord.tsx components/LabMap.tsx
git status --short content lib/manifest.ts lib/project.ts lib/content.ts scripts/check-content.mjs
```

Swap behaviour, layout numbers and the mobile pane. Run from the repo root, so `require("playwright")` is the repo's devDependency (08 Part A; `npx playwright install chromium` once if Chromium is missing). Never use `NODE_PATH`. Keep this snippet out of the repo:

```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4173/en/");
  const shown = () => p.$$eval("[data-layer]:not([hidden])", (els) => els.map((e) => e.dataset.layer));
  console.log("start", await shown());
  console.log("summary", await p.$eval("#reg-h + p", (e) => e.textContent));
  await p.hover("[data-preview=\"aksara\"]");
  await p.waitForTimeout(60);  console.log("60ms ", await shown());
  await p.waitForTimeout(500); console.log("560ms", await shown());
  await p.focus("[data-preview=\"lantara\"] a"); await p.waitForTimeout(400);
  console.log("focus", await shown());
  console.log("active rows", await p.$$eval("[data-preview][data-active]", (e) => e.map((x) => x.dataset.preview)));
  console.log("cta top", Math.round(await p.$eval("main a[href$=\"/cv/\"]", (e) => e.getBoundingClientRect().top)));
  console.log("h1 weight", await p.$eval("h1", (e) => getComputedStyle(e).fontWeight));
  console.log("height", await p.evaluate(() => document.documentElement.scrollHeight));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload();
  console.log("pane at 390", await p.$eval("aside[aria-hidden=\"true\"]", (e) => getComputedStyle(e).display));
  console.log("h1 weight 390", await p.$eval("h1", (e) => getComputedStyle(e).fontWeight));
  console.log("cta top 390", Math.round(await p.$eval("main a[href$=\"/cv/\"]", (e) => e.getBoundingClientRect().top)));
  await b.close();
})();'
```

Expected: `start [ "daily-taqwa" ]`, `summary 10 systems: 2 live, 1 with open registration, 3 behind the OIKN login, 1 on staging, and 3 waiting to launch.`, `60ms  [ "daily-taqwa" ]` (the 80 ms intent hasn't fired), `560ms [ "aksara" ]`, `focus [ "lantara" ]`, `active rows [ "lantara" ]`, `cta top` ≤ 300, `h1 weight 300`, `height` ≤ 5000, `pane at 390 none`, `h1 weight 390 400`, `cta top 390` ≤ 470. If the summary's numbers differ, compare them with the Task 1 bucket count (they must be equal; both come from `release`). Don't edit the sentence to match.

Then the gate (08-qa.md Part B), which also measures the CTA at five viewports, the first frame and the view-transition names:

```bash
QA_PHASE=04 npm run qa                       # must end with "Gate passed."
QA_PHASE=04 npm run qa:lighthouse -- /en/ /id/ /en/work/daily-taqwa/
npm run qa:shots -- home                     # fold shots for the PR
```

Manual checks in Chrome:

1. Hover down the register slowly: the plate changes after a short pause, never flashes empty, never scales; moving fast across rows doesn't flicker through every screen.
2. Tab from the "View CV" button into the register: each focused row gets an inset ink outline and swaps the plate at once.
3. Click a register row with the pane showing it: the screenshot morphs into the case-study hero. At 390 px, tap a row: its thumbnail morphs. No console warning about two `<ViewTransition>` components sharing a name.
4. Reload with DevTools "Emulate prefers-reduced-motion: reduce": the folio marks are in place at first paint and swaps are instant.
5. `/id/`: every string is Indonesian; the summary reads "10 sistem: 2 live, 1 dengan pendaftaran terbuka, 3 di balik login OIKN, 1 di staging, dan 3 menunggu peluncuran."; the status words are Indonesian ("Perlu login", "Menunggu kredensial Kemenkeu"); the time shows `HH.MM`.
6. RSC prefetches: scroll `/en/` top to bottom with the Network panel filtered to `.txt`: no request fires until a link is hovered or focused.

## Done when

- [ ] Task 0 checks pass; this phase created none of the files Task 0 checks.
- [ ] Task 1's reads print phase 2's values; no file under `content/`, and none of `lib/manifest.ts`, `lib/project.ts`, `lib/content.ts`, `scripts/check-content.mjs`, is changed by this phase.
- [ ] `/en/` and `/id/` show: name h1, location and live WITA time, claim, sub, View CV + Contact, availability; the register of all ten with the computed summary; the sticky preview plate with "On screen"; the career record; the binding strip; the five-row lab map; then phase 3's back cover.
- [ ] Register summary counts equal `statusOf(p).bucket` over `showcase.work` (today live 2, registration 1, internal 3, staging 1, waiting 3).
- [ ] Swap: 80 ms hover intent, immediate on focus, decode before reveal, fade of the new layer only, no scale; pane absent below 1024 px; rows are links with thumbs there.
- [ ] Titles: "Andi Fathul Mukminin — Fullstack developer at Otorita IKN" / "… di Otorita IKN".
- [ ] `Hero`, `LabShelf`, `ProcessSection`, `SectionHeading` deleted; no import of them remains.
- [ ] The Task 11 contract greps print nothing.
- [ ] EN/ID key parity `[] []`; `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass; `QA_PHASE=04 npm run qa` ends with `Gate passed.`

## Commits

On `redesign/04-home`, in this order:

```
feat(home): register, career and swap helpers
feat(home): name first, the government register with its preview plate, the career record and the lab map
refactor(home): remove Hero, LabShelf, ProcessSection and SectionHeading
```

Commit 1 = Tasks 3 and 4 (`lib/register.ts`, `lib/career.ts`, `lib/use-swap.ts`, `MorphName`, `SwapScope`, `ExhibitPicture`, the two CSS rules). Tasks 0 and 1 create nothing. Commit 2 = Tasks 2, 5, 6, 7, 8, 9. Commit 3 = Task 10. Run `npm run build` before each commit. End each message with the attribution lines your session requires. Open one PR; the owner merges (merging to `main` deploys). In the PR description: the gate summary, Lighthouse lines, fold shots and the Task 11 snippet output.

## Hand-off notes

- **For `05-work-and-lab.md`:** `lib/use-swap.ts`, `SwapScope`, `MorphName` (`NARROW` / `WIDE` media strings), `ExhibitPicture` and `lib/register.ts` (`headlineOf`, `outcomeOf`, `headlineText`, `hostOf`, `exhibitOf`, `registerSummary`, `SUMMARY_BUCKETS`, types `ExhibitImage`, `PixelCrop`) are ready for the `/work` dossier and the lab. Swap layers carry `data-layer` and the class `preview__layer`; rows carry `data-preview` and `row-tick`. Status comes from `statusOf(p, locale)` or `dto.status` and renders through phase 3's `StatusMark` (`status={s.key} label={s.label}`). Private systems render phase 2's `PrivateCover project={dto}`. `CardDTO` (with `status`, `statusNote`, `coverFact`, `dateKey`, `thumbLg`) and `Project.domain`/`problem` are phase 2's; this phase added nothing to them.
- **Register summary and Dashboard SAKTI.** Phase 2 sets Dashboard SAKTI to `release: "unreleased"` with the note "Awaiting Ministry credentials", so it counts as "waiting to launch" (3 waiting: Dashboard SAKTI, Montara, Edutara). To count it as "behind the OIKN login" instead, the **owner** changes its `release` to `"internal"` (check-content then needs a `liveUrl` and `access: "internal"`); rows and summary follow automatically. No phase edits it.
- `home.hero.cta_cv` ("Download CV"), `home.cta.*` and `home.process.note` are still read by phase 3's back cover and colophon; don't delete them.
- `getHeroProjects()` is unused after this phase (phase 2's file; a cleanup removes it).
- **Career record and 07.** Until 07, `careerRoles()` reads dates from the English `cv.experience[].meta`; if that line's format changes, it throws at build with the offending string. Phase 07 switches `cv.experience` to structured fields and rewrites the inside of `lib/career.ts` in the same commit (CONTRACTS §5.1), keeping `careerRoles(en, local, locale, now?)` and `CareerRole`, so `app/[locale]/page.tsx` doesn't change. It also moves `home.hero.availability` to `profile.availability` and updates the page's `availability` prop in that commit.
- **QA selectors** (CONTRACTS §7): the "View CV" `Button` is the first `a[href="/<locale>/cv/"]` in `<main>`; register rows link to `/<locale>/work/<slug>/`; the default preview plate's folio marks carry `fm-register`; each `shot-<slug>` name exists once at a time (`MorphName` gives it to the row thumb below 1024 px and to the pane layer from 1024 px). Keep these if you rework the page.
