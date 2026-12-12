# Cross-phase contracts (frozen)

For: the executor of any phase from 03 on, and whoever aligns a phase file. Read it after `README.md` and before your phase file.

Phases 01 and 02 build the shared pieces: tokens, `components/ui/*`, the manifest, `statusOf()`, `CardDTO`, `PrivateCover` and the message namespaces. Every later phase calls them **exactly as written here**. If a phase file calls something in another form (a default import of a primitive, `<Plate variant>` with children, `ProjectCover`, `labelKey`, `work.status_*`, `--text-prose`), **this file wins**. Change the call, not the shared piece. If a phase really needs something that is not listed here, stop and ask in the PR description. Don't add props, fields or keys on your own.

Each section names the phase that **owns** a file or field: that phase creates it, and no other phase creates it again. A later phase may edit an owned file only where §9 says so.

---

## 1. Tokens and utilities (owner: 01, `app/globals.css`)

**Colours** (the only colours; Tailwind's default palette is switched off with `--color-*: initial`):
`paper sheet sunk band band-raised line line-strong control line-band control-band ink ink-hover on-ink prose muted subtle band-text band-muted band-subtle gov lab live`.
- `text-prose` is the **colour** `--color-prose` (long reading text). It is not a size.
- The old names (`navy deck deck-2 cream gold clay lagoon text text-prose text-muted text-subtle accent* line-muted edge*`) are aliases for one release only. 08 Part C deletes them, so never write them in new code.

**Type sizes** (`text-<name>`, each with its own line height):
`name display claim part h2 h3 h4 standfirst result figure metric reg reading decision lead body ui small label code`.
- The case-study and CV prose size is **`text-reading`** / `var(--text-reading)` (19 → 20 px, line height 1.66). **There is no `--text-prose`.** DESIGN-SPEC calls this size "prose". Never define `--text-prose`: it would make `text-prose` ambiguous.
- `text-h1`, `text-stat` and `text-meta` are aliases (of `display`, `figure` and `label`) and are deleted in 08 C. Don't use them.

**Families:** `font-heading` (Newsreader → metric fallback → Source Serif 4), `font-sans` (Hanken Grotesk; the body default), `font-mono` (IBM Plex Mono 400, code only). The weights are 400/500/600. Newsreader 300 comes only from `text-name` and `text-display`, which switch to 300 through media queries. Never write `font-light` by hand. Newsreader italic is `serifItalic` from `app/[locale]/work/[slug]/fonts.ts`, for case studies only.

**Widths:**

| Utility | Value | Use |
| --- | --- | --- |
| `max-w-page` (`--container-page`) | `calc(75rem + 2 * var(--spacing-gutter))` | the page: 1200 px of content plus the gutters. `Container` uses it |
| `max-w-doc` | 48rem | CV sheet, document pages |
| `max-w-measure` (`--container-measure`, runtime `--measure`) | 40rem | prose width |

**There is no `--container` variable.** Where a phase file writes `max-w-[calc(var(--container)+2*var(--gutter))]`, use `max-w-page` (the same value). Never use `max-w-prose` or `--container-prose` (an alias) in new code.

**Spacing:** `gutter col-gap section section-tight stack touch tagrow header page-top hero-top` (for example `px-gutter`, `pt-section`, `min-h-touch`, `top-header`). The runtime mirrors in `:root` are `--header-h --gutter --col-gap --section --measure --touch`, so `px-(--gutter)` also works.
**Radius:** `rounded-control` (2 px) and `rounded-dialog` (4 px). Plates, covers, sheets and the band are square.
**Breakpoints** (on top of Tailwind's sm/md/lg/xl): `nav:` 900 px, `search:` 1100 px, `claim:` 1200 px.
**Motion:** `ease-standard ease-enter ease-exit`; durations are runtime variables used as `duration-(--dur-hover)`: `--dur-press 120`, `--dur-swap 120`, `--dur-hover 180`, `--dur-state 220`, `--dur-exit 160`, `--dur-move 320`, `--dur-morph 460`, `--dur-register 720`, `--dur-develop 900`; `--swap-intent 80ms`.
**CSS classes 01 ships:** `fm fm-tl|tr|bl|br fm-hover fm-register fm-band fm-sm-hide` (folio marks, rendered only through `FolioMarks`), `arrow` / `arrow-back` (only through `Arrow`), `pattern-folio` (utility), `.site-header`, `#mobile-nav`, `.pop`, `data-instant`, `.preview__layer` / `.is-entering`, `.row-tick`, the `[data-reveal]` develop rules, `.nav-link` (LEGACY; 03 deletes it), and `.prose-case-study` (restyled; 06 replaces it with `.cs-prose`).

---

## 2. `components/ui/*` primitives (owner: 01)

All of them are **named exports**. None has a default export: `import { Button } from '@/components/ui/Button'`, never `import Button from …`. They are all server-safe (no hooks, no `'use client'`), and none takes a colour prop. `Tone = 'paper' | 'band'` is exported from `Button.tsx`.

| File | Exports | Props |
| --- | --- | --- |
| `components/ui/Container.tsx` | `Container` | `{ as?: 'div'\|'section'\|'header'\|'footer'\|'nav'\|'article'\|'aside'; className?; children } & HTMLAttributes` |
| `components/ui/Section.tsx` | `Section` | `{ id?; labelledBy?; rule?: boolean; className?; innerClassName?; children }` (renders `<section class="pt-section">` + `Container`) |
| `components/ui/Button.tsx` | `Button`, `buttonClasses`, `isAppPath`, types `ButtonVariant` `ButtonSize` `Tone` | `{ variant?: 'primary'\|'secondary'\|'quiet'; size?: 'sm'\|'md'\|'lg'; tone?: Tone; block?; className?; children }` plus either `href: string` (+ anchor attributes such as `download`, `aria-label`, `target`; `transitionTypes?: string[]`) or the button attributes (`type` defaults to `button`). App paths become a locale `Link`; anything else becomes `<a>` |
| `components/ui/TextLink.tsx` | `TextLink`, `textLinkClasses` | `{ href: string; arrow?: 'forward'\|'back'; tone?: Tone; medium?: boolean; className?; children; transitionTypes? } & anchor attributes` |
| `components/ui/Label.tsx` | `Label` | `{ as?: 'span'\|'p'\|'dt'\|'div'\|'h2'\|'h3'; tone?: Tone; strong?: boolean; id?; className?; children }` |
| `components/ui/Sheet.tsx` | `Sheet` | `{ as?: 'div'\|'article'\|'section'\|'aside'\|'li'; interactive?: boolean; className?; children } & HTMLAttributes` |
| `components/ui/FolioMarks.tsx` | `FolioMarks` | `{ mode?: 'always'\|'hover'; register?: boolean; tone?: Tone; hideBelowSm?: boolean }` (its parent must be `relative` and must not clip) |
| `components/ui/Arrow.tsx` | `Arrow` | `{ direction?: 'forward'\|'back'; className? }`. **The prop is `direction`**, never `dir`; `dir="right"` → `direction="forward"`, `dir="left"` → `direction="back"` |
| `components/ui/Plate.tsx` | `Plate`, type `PlateCrop` | **image plate**, draws its own `next/image`: `{ src; alt; width; height; ratio?: 'video'\|'native'; crop?: PlateCrop; focus?: string; marks?: 'always'\|'hover'\|'none'; register?; hideMarksBelowSm?; developId?; priority?; morphName?; caption?: ReactNode; className? }`. `PlateCrop = { x; y; w; h? }` in **pixels of the file** (h defaults to w × 9/16) |
| `components/ui/PlateFrame.tsx` | `PlateFrame`, type `PlateVariant` | **frame plate**, wraps children: `{ variant?: 'exhibit'\|'hero'\|'card'\|'thumb'\|'detail'; marks?: 'always'\|'hover'\|'none'; register?: boolean; hideMarksBelowSm?: boolean; tone?: Tone; className?; frameClassName?; children }` |

Use `Plate` when you have a screen file and its size. Use `PlateFrame` when you render the inside yourself: a `<picture>`, an `<Image fill>`, a `PrivateCover fill`, an image inside a lightbox link, or a `<ViewTransition>`. That covers every `<Plate variant=…>{children}</Plate>` and `<Plate marks=…>{children}</Plate>` in 04–06: rename those to `PlateFrame` and keep the props.

`PlateFrame` variants:

| variant | frame | marks by default | use |
| --- | --- | --- | --- |
| `exhibit` | 16:9 (`aspect-video`) | `always` | home preview pane, /work dossier |
| `hero` | the child's own height (native ratio) | `always`, hidden below 640 px | case-study hero |
| `card` | 16:9 | `hover` (the parent needs `.group`) | lab cards, next card |
| `thumb` | 16:9 | `none` | register / list thumbnails |
| `detail` | native | `none` | case-study figures |

`marks` overrides the default, and `register` adds the once-per-tab settle. The frame is `relative overflow-hidden bg-sheet outline outline-line`, so a 16:9 child must be `absolute`/`fill` with `object-cover`, and a native child `block h-auto w-full`.

One-line examples:

```tsx
<Container as="header" className="py-8">…</Container>
<Section id="career" labelledBy="career-h" rule>…</Section>
<Button href="/cv" variant="primary">{t('cta_cv')}</Button>
<Button href={CONTACT.cvPdf} variant="secondary" download>PDF</Button>
<TextLink href={`/work/${slug}`} arrow="forward">{t('read')}</TextLink>
<Label as="dt">{t('status')}</Label>   <Label strong>{t('in_numbers')}</Label>
<Sheet as="article" interactive className="p-6">…</Sheet>
<Arrow direction="back" />
<Plate src={s.src} alt={s.alt} width={s.W} height={s.H} crop={s.preview} marks="always" morphName={`shot-${slug}`} />
<PlateFrame variant="thumb"><Image src={p.thumbSm} alt="" fill sizes="96px" className="object-cover object-left-top" /></PlateFrame>
<PlateFrame variant="card">{p.thumb ? <Image … fill /> : <PrivateCover project={p} size="md" fill instance="card" />}</PlateFrame>
<PlateFrame variant="hero" register><ViewTransition name={`shot-${slug}`} share="morph" default="none">…</ViewTransition></PlateFrame>
```

Other 01 files, with their exports: `lib/cx.ts` → `cx()`. `lib/intro.ts` → `INTRO_KEY`, `INTRO_SCRIPT`. `components/IntroGate.tsx`, `components/Reveal.tsx` (`{ id, className?, style?, children }`) and `components/BrandMark.tsx` (`{ className?, register? }`) are **default** exports. `app/fonts.ts` → `serif`, `sans`, `mono`, `serifFallback`. 04 must not create `lib/intro.ts` again.

---

## 3. Content API (owner: 02)

### 3.1 Manifest v2 (`lib/manifest.ts`, `content/projects/<slug>/meta.json`)

The full table is 02 Reference A. These are the fields later phases read, with their units:

| Field | Type | Unit / meaning | Values written by |
| --- | --- | --- | --- |
| `track` | `'government' \| 'lab'` | | 02 |
| `release` | `'live' \| 'registration' \| 'internal' \| 'staging' \| 'unreleased' \| 'private'` | the one status source | 02 |
| `statusNote` | `{en,id}` on disk → `string \| null` on `Project` | replaces the status word | 02 |
| `dates` | `{ start, end, launched? }` | `YYYY-MM` or `YYYY-MM-DD`; `end` may be `"ongoing"` | 02 |
| `domain` | `{en,id}` → `string \| null` | ≤ 4 words, required for government | 02 (GOV table) |
| `problem` | `{en,id}` → `string \| null` | ≤ 24 words, required for government | 02 (GOV table) |
| `headline` | `MetricRef = number \| 'result'` | index into `metrics`, or `"result"` = `glance.result` as a sentence; default 0 | 02 (GOV table) |
| `outcome` | `MetricRef` | the "In numbers" figure; default = `headline` | 02 (GOV table) |
| `outcomeIsReal` | `boolean`, optional, default `false` | `true` only when the `outcome` metric is a real outcome (people reached, time saved): the case study labels its band "Outcome" instead of "In numbers" | type and check: 02. Values: 06 |
| `surfaces` | `[{name,what}]` | private systems | 02 |
| `media.hero` | screen file name or `null` | `null` → `PrivateCover` | 02 |
| `media.focus` | `"x% y%"` | crop point for generated thumbs | 02 |
| `media.screens[].W/H` | integers | **pixel** size of the file (capital W and H; never `width`/`height`) | 02 |
| `media.screens[].preview` | `{x,y,w}` | **pixels**, a 16:9 crop (h = w × 9/16). The home exhibit and /work dossier crop of that screen | 02 (Daily Taqwa); others later |
| `media.screens[].detail` | `{x,y,w,h}` | **pixels**, a detail-plate crop | 06 (values) |
| `media.screens[].decision` | integer ≥ 1 | the `###` under "What I built" that the screen proves | 06 (values) |
| `media.screens[].translation` | `string`, optional, **English only** | an English rendering of the Indonesian UI text visible in the screen. Resolved only on `/en/` pages (`ResolvedScreen.translation` is `undefined` on `/id/`) | type and check: 02. Values: 06 |
| `media.screens[].caption/alt` | `{en,id}` | ≤ 12 / ≤ 25 words | 02 seeds; 06 writes the real ones |
| `media.screens[].data` | `'real' \| 'demo' \| 'blurred'` | | 02 |
| `media.privacyReviewed` | `YYYY-MM-DD \| null` | set by the owner only | owner |

**These are not things:** `media.previewCrop`, a percent crop anywhere, `screens[].width/height`, `outcome?: number | null` with a different meaning. All crops are pixels of the screen file. They go straight into `Plate crop` or into a CSS crop computed from W/H. A phase that has percent values multiplies them by W or H once and writes pixels to the manifest. When a phase changes a project's `media` object, it **merges** keys into the existing screens and never replaces the object. 06 edits Daily Taqwa's four screens (`beranda`, `catatan-rilis`, `dashboard-admin`, `admin-pengaturan`). `pengaturan.webp` doesn't exist: 00 deleted `4_Pengaturan.webp` before 02 renamed anything.

### 3.2 Status (`lib/project.ts`, client-safe)

```ts
export type StatusKey = Release;                // 'live'|'registration'|'internal'|'staging'|'unreleased'|'private'
export type StatusBucket = 'live' | 'registration' | 'internal' | 'staging' | 'waiting';
export type StatusGlyph = 'dot' | 'lock' | 'half' | 'open';
export interface ProjectStatus {
  key: StatusKey;
  bucket: StatusBucket;   // unreleased + private → 'waiting'
  glyph: StatusGlyph;
  label: string;          // statusNote in the locale if present, else the status word. USE THIS.
  word: string;           // the status word only, never the note
  note: string | null;    // the statusNote in the locale, or null
  live: boolean;          // live or registration
  url: string | null;     // where "Open" goes
  urlKind: 'live' | 'staging' | null;
}
export function statusOf(
  p: { release: Release; liveUrl: string | null; stagingUrl: string | null; statusNote?: Bilingual | string | null },
  locale = 'en'
): ProjectStatus;
export const STATUS_LABELS: Record<Release, Bilingual>;
```

| key | bucket | glyph | word EN | word ID | message key |
| --- | --- | --- | --- | --- | --- |
| live | live | dot | Live | Live | `status.live` |
| registration | registration | dot | Open registration | Pendaftaran terbuka | `status.registration` |
| internal | internal | lock | Login required | Perlu login | `status.internal` |
| staging | staging | half | Staging | Staging | `status.staging` |
| unreleased | waiting | open | Not released yet | Belum dirilis | `status.unreleased` |
| private | waiting | lock | Private | Privat | `status.private` |

Rules:
- Always pass the locale: `statusOf(p, locale)`. On a localised `Project`, `statusNote` is already a string, so the label is right either way. The **word**, though, defaults to English without the locale.
- To show a status, render `status.label`. To show the plain word, render `status.word`. **There is no `labelKey`, no `StatusLabelKey` and no `work.status_*` key.** `p.statusNote ?? tw(statusOf(p).labelKey)` becomes `statusOf(p, locale).label`. In a client component, `dto.status.label` is already localised.
- The `status.*` message keys exist for server code that wants next-intl. They must equal `STATUS_LABELS` (check-content enforces it). Clients never need them.
- Glyphs and buckets come from `statusOf()`. **Nobody creates `lib/status.ts`**, and nobody re-derives a glyph from a key.
- Register summary with 02's data, for the ten government systems: live 2 (Aksara, JDIH), registration 1 (Jejak Penanaman), internal 3 (Daily Taqwa, eKiosk, E-Monev), staging 1 (Lantara), waiting 3 (Dashboard SAKTI unreleased with its note; Montara and Edutara private). `getPortfolioStats('government').buckets` returns exactly that. Acceptance sentences use these numbers.

Other pure helpers in `lib/project.ts`: `trackOf`, `metricOf(p, ref) → MetricView | null`, `formatTimeframe(dates, locale)`, `yearOf`, `dateSortKey(dates)`, `byNewest`, and `type MetricView = { value?: string; label?: string; text?: string }`.

### 3.3 `CardDTO` (`lib/project.ts` type, built by `toCardDTO(p, locale)` in `lib/content.ts`)

The only project shape a client component receives.

```ts
export type CardDTO = {
  slug: string;
  title: string;
  tagline: string;
  track: Track;
  problemShape: ProblemShape;
  topics: TopicKey[];
  release: Release;
  status: ProjectStatus;          // statusOf(p, locale): key, bucket, glyph, label, word, note, live, url, urlKind
  statusLabel: string;            // = status.label (kept for 02's consumers)
  statusNote: string | null;      // = status.note
  live: boolean;                  // = status.live
  domain: string | null;
  problem: string | null;
  headline: MetricView | null;    // metricOf(p, p.headline)
  coverFact: Metric | null;       // the countable fact PrivateCover shows: outcome→headline metric with a value, else metrics[0]
  thumb: string | null;           // 800×450 (or the hero before thumbs exist); null → PrivateCover
  thumbSm: string | null;         // 240×135, falls back to thumb
  thumbLg: string | null;         // 960×540, falls back to thumb (preview pane, dossier)
  isPrivate: boolean;             // release === 'private'
  timeframe: string;              // "May – Jul 2026" in the locale
  year: string;
  dateKey: string;                // dateSortKey(dates): compare as strings, larger = newer
  icon: string | null;
  selectedRank: number | null;    // 0-based position in showcase.selected
  previewThumbs: string[];
  previewSrc: string | null;
  poster: string | null;
  stackTop3: string[];
  terms: string;                  // lower-cased stack + skills + tags, for search
};
```

There is no `when` (use `timeframe`) and no `outcome` on the DTO (use `coverFact`, or `headline` for the register number). On the server, `Project` (`getProject`, `getTrackProjects`, …) has the same names: `timeframe`, `domain`, `problem`, `statusNote`, `thumb*`, `gallery[]`.

### 3.4 Loader (`lib/content.ts`, server only: it imports `fs`)

`getProject(slug, locale)`, `getAllProjects(locale)`, `getAllProjectSlugs()`, `getTrackProjects(track, locale)` (government in `showcase.work` order, lab by selected rank then newest), `getSelectedProjects(locale, track?)`, `selectedRank(slug)`, `getHeroProjects(locale)`, `toCardDTO(p, locale)`, **`getProjectSummaries(locale): CardDTO[]`** (government in /work order, then lab), `getAdjacentProjects(slug, locale)`, `getProjectScreenshots(slug, locale)`, `getOgHeroPath(slug)`, `getPortfolioStats(track?)` → `{ total, government, independent, live, buckets }`, `getStackUsage()`, `getShowcase()`, `canonicalTech()`, `getProjectIcon()`, and the case-study text helpers (`getProjectContent`, `splitUnderTheHood`, `extractHeadings`, `readingTimeMinutes`, `HOOD_HEADINGS`, `slugify`). Client files import **types only** from here.

### 3.5 `content/showcase.json` (owner: 02)

```json
{ "work": ["daily-taqwa", "aksara", "lantara", "ekiosk", "emonev", "jdih", "jejak-penanaman", "dashboard-sakti", "montara", "edutara"],
  "homePreview": "daily-taqwa",
  "selected": ["climate-watch", "falak-visualizer", "nusantara-languages", "aksara", "jdih", "lantara", "scimotion", "doserx", "anatomi-rupiah", "quranlytics", "gempa-watch", "zero-shadow-day", "pola-hujan", "cubiq"] }
```

The type is `Showcase { work: string[]; homePreview: string | null; selected: string[] }`. There is no `hero` array. Only the owner edits this file after 02. No phase rewrites it or the government manifests' `domain`/`problem`/`headline`/`outcome`.

### 3.6 Topics (`lib/topics.ts`, owner: 02)

`TopicKey`, `TOPICS`, `TOPIC_KEYS`, `isTopicKey`, `topicLabel(key, locale)`, `topicBlurb(key, locale)`, `SHAPE_DESC`. Data lives in `content/taxonomy.json`. There are five keys: `indonesia-in-data`, `how-software-works`, `money-work-daily-life`, `culture-faith-language`, `science-and-play`.

### 3.7 `PrivateCover` (owner: 02, `components/PrivateCover.tsx`, **default** export)

```ts
export interface PrivateCoverProps {
  project: Pick<CardDTO, 'slug' | 'title' | 'track' | 'icon' | 'domain' | 'coverFact'>;
  size?: 'lg' | 'md' | 'mono';            // lg case hero · md cards, rows, dossier, pane · mono thumbnail monogram
  fill?: boolean;                          // fill the parent frame (absolute inset-0)
  walkthrough?: { href: string; label: string };  // only where the cover is NOT inside a link
  instance?: string;                       // unique per page when a project's cover appears twice
}
```

Usage: `<PrivateCover project={dto} size="md" fill instance="row" />`. On the server, pass `toCardDTO(p, locale)`. The cover reads `cover.label` and `cover.note` itself. Callers pass no label and don't need `work.cover_internal`. **There is no `ProjectCover`.** Every `ProjectCover slug= title= track= icon= fact= label=` call becomes `PrivateCover project={dto}`. The walkthrough link is `{ href: \`mailto:${CONTACT.email}?subject=${encodeURIComponent(t('walkthrough_subject', { title }))}\`, label: t('walkthrough') }`, with `t` = the `case_study` namespace. After 07, use `PROFILE.email` (07 §7.2a).

### 3.8 `HoverPrefetchLink` (owner: 02, `components/HoverPrefetchLink.tsx`, **default** export, `'use client'`)

Props: every next-intl `Link` prop except `prefetch`. It prefetches on pointer-enter, focus or touch. Use it for every card grid, register row, list row, map link and dossier link. The header nav keeps a plain `Link`.

### 3.9 Static routes

| Route | Owner | Output | Shape |
| --- | --- | --- | --- |
| `app/og/[file]/route.tsx` | 02 | `out/og/<slug>-<locale>.png`, 1200×630 PNG, for every project × `en`/`id` | case-study `og:image` = `/og/${slug}-${locale}.png`. Inputs PNG/JPEG only (`og-hero.jpg`) |
| `app/[locale]/search-index.json/route.ts` | created by 02, **rewritten by 03** | `out/<locale>/search-index.json` | after 03: `SearchEntry[]` from `lib/search-index.ts` (owner 03), built by `toSearchEntry(dto)` over `getProjectSummaries(locale)` |

`SearchEntry` (03's final shape; it replaces 02's `PaletteProject`):

```ts
export interface SearchEntry {
  slug: string; title: string; tagline: string; track: Track;
  terms: string; year: string;
  status: StatusKey;          // dto.status.key
  statusLabel: string;        // dto.status.label: already localised, because the file is per locale
  selectedRank: number | null;
  icon: string | null;
}
```

---

## 4. Shared components after 02 (one owner each)

| Component | Owner | Export | Props (frozen) |
| --- | --- | --- | --- |
| `components/StatusMark.tsx` | 03 | default `StatusMark`, named `StatusGlyph` | `StatusMark({ status: StatusKey; label: string; tone?: Tone; className? })`, `StatusGlyph({ status: StatusKey; tone?; className? })`. Call it as `<StatusMark status={s.key} label={s.label} />` with `s = statusOf(p, locale)` or `dto.status`. 04–07 never recreate it, and never pass the whole status object as `status` |
| `components/LocalTime.tsx` | 03 | default `LocalTime` | `{ locale: string; fallback?: string }`. It renders the WITA time after hydration. `fallback` (optional; add the prop only in the phase that first needs it) is the server-rendered text. Nobody creates `LocalTimeLine` or a second clock |
| `components/HoverPrefetchLink.tsx` | 02 | default | see §3.8 |
| `components/PrivateCover.tsx` | 02 | default | see §3.7 |
| `components/ui/icons.tsx` | 03 | named (`LockIcon`, `CopyIcon`, …) | see 03 |
| `lib/search-index.ts` | 03 | `SearchEntry`, `toSearchEntry` | see §3.9 |
| `components/MorphName.tsx`, `lib/use-swap.ts`, `components/SwapScope.tsx`, `components/ExhibitPicture.tsx`, `lib/register.ts`, `lib/career.ts` | 04 | see 04 | 05 reuses them |
| `lib/profile.ts`, `lib/profile.server.ts` | 07 | see 07 | |

Header API after 03: `Header({ projectCount, govSlugs, links, availability })`. `CommandPalette({ projectCount, pages, links })`.

---

## 5. Message namespaces (who adds what)

Every key is added in EN and ID together, by its owner only. A later phase never redefines a key with a different argument shape.

| Namespace / key | Owner | Notes |
| --- | --- | --- |
| `status.{live,registration,internal,staging,unreleased,private}` | 02 | equal to `STATUS_LABELS` |
| `cover.label`, `cover.note` | 02 | read only by `PrivateCover` |
| `case_study.walkthrough`, `case_study.walkthrough_subject` (`{title}`), `case_study.status_note_label`, `case_study.screen_demo`, `case_study.screen_blurred`, `case_study.view_repo` (`{label}`) | 02 | the walkthrough link on covers and case studies |
| `contact.reply_line` (rich: `<clock></clock>`), `contact.wa_aside`, `contact.cv_view`, `contact.cv_pdf` | 03 | render with `t.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })`. **07 doesn't redefine `reply_line` with `{time}`.** 07 reuses it as is |
| `nav.*`, `palette.*`, 404 copy | 03 | see 03 |
| `home.*` (register, career, lab map) | 04 | see 04 |
| `lab.*` | 05 | |
| `case_study.*` (report-card keys) | 06 | except the 02 keys above |
| `profile.*`, `about.*`, `contact.*` templates, `cv.*` keys | 07 | except the 03 keys above |

**Not keys:** `work.status_*`, `work.cover_internal`, `work.cover_walkthrough`, `work.cover_walkthrough_subject`. Use `status.label` (§3.2), `cover.label` (inside `PrivateCover`), `case_study.walkthrough` and `case_study.walkthrough_subject`.

**`CLIENT_NAMESPACES`** (`app/[locale]/layout.tsx`): today it is `nav, a11y, work, case_study, palette`. 02 appends `cover`, and 05 appends `lab`. A phase appends to the array and never replaces it. Clients don't need `status`, because they get `dto.status.label`.

### 5.1 `cv.experience` and availability (migration owned by 07)

- **Until 07** (phases 03–06): `cv.experience[]` is today's `{ role, org, meta, body, points }`. `meta` starts with the dates (`"Jun 2025 – present · Nusantara, on-site · …"`). 04's `lib/career.ts` parses the English `meta` into `CareerRole`.
- **07** replaces each entry with `{ key, role, org, start, end, place, mode, unit?, title?, body, points }` (`start`/`end` `YYYY-MM`, `end` may be `"ongoing"`; `key`/`start`/`end` identical in EN and ID) and drops `meta`. **In the same commit** 07 changes `lib/career.ts` as below. The export names, `careerRoles(en, local, locale, now?)` and the `CareerRole` output stay the same, so `app/[locale]/page.tsx` doesn't change:

```ts
export interface CvEntry {
  key: string; role: string; org: string;
  start: string; end: string; place: string; mode: string;
  unit?: string; title?: string; body: string; points: string[];
}

export function careerRoles(en: CvEntry[], local: CvEntry[], locale: string, now = new Date()): CareerRole[] {
  const thisMonth = ym(now.getFullYear(), now.getMonth() + 1);
  return en.map((entry, i) => {
    const { start, end } = entry;
    const l = local.find((e) => e.key === entry.key) ?? local[i] ?? entry;
    return {
      org: l.org.replace(/\s*\(.*\)\s*$/, ''),
      role: l.role,
      place: [l.place, l.mode].filter(Boolean).join(', '),
      start,
      end,
      barTo: nextMonth(end === 'ongoing' ? thisMonth : end),
      current: end === 'ongoing',
      when: formatTimeframe({ start, end }, locale),
    };
  });
}
```

(`parseRange`, `MONTHS` and `NOT_PLACE` are deleted. `ym`, `monthIndex`, `nextMonth` and `careerAxis` stay.) After 07, `grep -rn "\.meta\b\|'meta'" lib/career.ts app components` prints nothing.
- `home.hero.availability` and `cv.location` exist until 07. 07 adds `profile.availability` and `profile.location`. It switches every reader in the same commit: the layout passes `availability` to `Header` from `profile`, and home and BackCover read `profile`. Only then does it delete the old keys (07 §7.2b–c).

---

## 6. Site constants (`lib/site.ts`)

- `CONTACT.whatsappDisplay: '+62 813-5505-6456'`: **added once, by 03** (Task 2, the back cover is its first reader). 06 and 07 don't add it again. 07 moves `CONTACT` onto `PROFILE` and keeps the field name.
- `CONTACT.email`, `CONTACT.whatsapp`, `CONTACT.cvPdf`, `SOCIALS`, `PERSON`, `SITE_URL` and `SITE_NAME` stay importable from `lib/site.ts` after 07 (they become views of `PROFILE`).

---

## 7. Selectors the QA kit relies on (08 Part A)

Keep these when you rebuild a page (08-qa.md hand-off notes):
- The home "View CV" link is the first visible `a[href="/<locale>/cv/"]` inside `<main>`, or it carries `data-qa="primary-cta"`.
- The mobile menu toggle is a `header button[aria-expanded]`.
- Folio marks that register on load carry the class `fm-register`.
- Site chrome sits in `#site-header` and `#site-footer` (the back cover keeps `id="site-footer"`, as a sibling of `<main>`), `#mobile-nav` or `[data-site-chrome]`.
- Case-study cards and rows are `<a href="/<locale>/work/<slug>/">` inside `<main>`.
- `view-transition-name: shot-<slug>` is unique on every page.

---

## 8. Tooling

- Browser checks use the repo's own Playwright devDependency (08 Part A: `npm i -D playwright@^1.60.0` and `npx playwright install chromium`). Snippets are `node -e '…require("playwright")…'` or `.mjs` with `import('playwright')`, run from the repo root. **Never** use `NODE_PATH=/opt/homebrew/lib/node_modules`: the global 1.60.0 can't launch its Chromium on the owner's Mac.
- Screenshots come from `npm run qa:shots` (into `qa-output/shots/`), and first-frame and reduced-motion checks from the kit's motion check. There is no `scripts/shoot.mjs`: 01 no longer creates it.
- Lighthouse: `CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())") npx -y lighthouse@12 …`, or `npm run qa:lighthouse`.

---

## 9. Ownership: who creates what

| Thing | Owner | Others may |
| --- | --- | --- |
| `app/globals.css` tokens, aliases, motion classes | 01 | 03 sets `--spacing-page-top`/`--spacing-hero-top` and deletes `.nav-link`. 06 replaces `.prose-case-study`. 08 C deletes the aliases. Page phases append their own component rules |
| `components/ui/*` (incl. `PlateFrame`) | 01 | nobody adds props |
| `lib/manifest.ts`, `lib/project.ts`, `lib/content.ts`, `lib/topics.ts`, `lib/folio.ts`, `lib/brand-colors.ts` | 02 | add a field only through this file |
| manifest **values** `translation`, `outcomeIsReal`, `detail`, `decision`, real captions/alts | 06 | |
| manifest values `domain`, `problem`, `headline`, `outcome`, `release`, `statusNote`, `dates`, `repos`, `media.hero`, `screens[].preview` (Daily Taqwa) | 02 | owner edits only |
| `content/showcase.json` (incl. `homePreview`) | 02 | owner only |
| `scripts/check-content.mjs` | 02 | a later phase adds a rule only for a field this file assigns it |
| `components/PrivateCover.tsx`, `components/HoverPrefetchLink.tsx`, `app/og/[file]/route.tsx` | 02 | |
| `app/[locale]/search-index.json/route.ts` | 02 → rewritten by 03 | |
| `components/StatusMark.tsx`, `LocalTime.tsx`, `ui/icons.tsx`, `lib/search-index.ts`, `MobileMenu`, `BackCover`, `NotFoundContent`, `CONTACT.whatsappDisplay`, `contact.reply_line` | 03 | |
| `lib/register.ts`, `lib/career.ts`, `lib/use-swap.ts`, `MorphName`, `SwapScope`, `ExhibitPicture`, the home page | 04 | 07 edits `lib/career.ts` input parsing (§5.1) |
| /work, /lab, `lab` namespace | 05 | |
| case-study page, `.cs-prose`, `RunningHead` | 06 | |
| `lib/profile*.ts`, `profile` namespace, `cv.experience` structured shape, about/contact/CV pages | 07 | |
| `scripts/qa/*`, `qa:*` npm scripts, Playwright devDependency | 08 A | |
| alias removal, final docs grep | 08 C | |

Never created by anyone: `lib/status.ts`, `lib/crop.ts` with percent crops, `components/ProjectCover.tsx`, `scripts/shoot.mjs`, `--text-prose`, `--container`, `media.previewCrop`, `work.status_*` / `work.cover_*` keys, `LocalTimeLine`, default exports of `components/ui/*`.
