# Phase 2 — Content model v2, media pipeline and intake v3

**Goal.** Move every project from the v1 `meta.json` (hand-numbered `order`, `featured`, inferred track, display-string dates, filename captions, one 1600-px image for every slot) to manifest v2 as specified in `docs/redesign/DESIGN-SPEC.md` §9: explicit track, dates, a `release` with an optional `statusNote` and one `statusOf()`, labelled repos, government `domain`/`problem`/`headline`/`outcome`, a `media` block with bilingual captions, topics from `content/taxonomy.json`, and curation in `content/showcase.json`. Generate small image sizes locally, enforce them in the build, draw a `PrivateCover` for projects with no screens, give every project its own share image, and stop shipping full manifests to client components. The site must look the same at the end of every commit except where this file says otherwise (status words and counts, covers for Montara, Edutara and WA Daily Scrum Bot, share images).

- **Depends on:** `00-privacy-and-fixes`, `08-qa` Part A and `01-foundations` (all merged). From 01 this phase uses the Kertas colour tokens (`paper sheet sunk band band-raised line line-strong control line-band control-band ink prose muted subtle band-text band-muted band-subtle gov lab live`) and the type tokens `text-label` and `text-small` from the `@theme` block of `app/globals.css`, and `font-heading` (Newsreader).
- **Branch:** `redesign/02-content-model`
- **Files touched:**
  - new: `lib/manifest.ts`, `lib/topics.ts`, `lib/folio.ts`, `lib/brand-colors.ts`, `content/taxonomy.json`, `content/showcase.json`, `content/stack.json`, `components/PrivateCover.tsx`, `components/HoverPrefetchLink.tsx`, `app/og/[file]/route.tsx`, `app/[locale]/search-index.json/route.ts`, `scripts/migrate-v2.mjs` (deleted again in the last commit), `scripts/media.mjs`, `scripts/check-content.mjs`, `docs/portfolio-intake/template/{meta.json,en.mdx,id.mdx}`
  - rewritten: `lib/content.ts`, `lib/project.ts`, `scripts/check-assets.mjs`, `docs/portfolio-intake/EXPORT_PROMPT.md`
  - edited: `scripts/check-context.mjs`, `scripts/check-intake.mjs`, `.claude/skills/portfolio-intake/SKILL.md`, `docs/portfolio-intake/README.md`, `package.json`, `.gitignore`, `messages/en.json`, `messages/id.json`, `app/sitemap.ts`, `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`, `app/[locale]/work/page.tsx`, `app/[locale]/lab/page.tsx`, `app/[locale]/about/page.tsx`, `app/[locale]/cv/page.tsx`, `app/[locale]/work/[slug]/page.tsx`, `components/Header.tsx`, `components/CommandPalette.tsx`, `components/ProjectCard.tsx`, `components/LabShelf.tsx`, `components/WorkGallery.tsx`, `components/FlagshipRow.tsx`, `components/AtAGlance.tsx`, `components/Hero.tsx`, `components/ScreenshotGallery.tsx`
  - data: all 57 `content/projects/*/meta.json`; `public/images/projects/*/screenshots/*` → `screens/*` (git mv); 54 duplicate `hero.webp` and both `cover.svg` deleted; generated `thumb*.webp`, `screens/*.thumb.webp`, `content/projects/*/og-hero.jpg`
  - moved: `content/projects/_placeholder/` → `docs/portfolio-intake/template/`
- **Size:** L (2–3 days). Seven commits.

The code in this file was type-checked and run against copies of the real content (codemod, media script, checks, loader and share-image route) before it was written down. If something doesn't compile, the cause is almost always a class or prop that `01-foundations` renamed; keep the logic and adapt the name.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (§3 and §5 freeze what this phase builds: later phases call `statusOf`, `CardDTO`, `PrivateCover` and the message keys exactly as written there, so build them exactly as written here), `docs/redesign/DESIGN-SPEC.md` §5.1, §5.4 and §9 (this phase implements §9), and this file to the end. Then read the files you will replace or edit: `lib/content.ts`, `lib/project.ts`, `lib/shapes.ts`, `scripts/*.mjs`, `.claude/skills/portfolio-intake/SKILL.md`, `docs/portfolio-intake/EXPORT_PROMPT.md`, and three manifests: `content/projects/aksara/meta.json`, `content/projects/ekiosk/meta.json`, `content/projects/pola-hujan/meta.json`.
2. Read in `node_modules/next/dist/docs/`: `01-app/02-guides/static-exports.md` (route handlers), `01-app/02-guides/prefetching.md` (the `HoverPrefetchLink` pattern), and `01-app/03-api-reference/04-functions/image-response.md` if present (next/og).
3. `git switch -c redesign/02-content-model` from an up-to-date `main`.
4. Baseline (all must pass; save the output):

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
node -e "require('sharp'); console.log('sharp ok')"     # comes with next
which ffmpeg cwebp                                       # /opt/homebrew/bin/…
```

5. Record the baseline numbers you will compare against: `ls -d out/en/work/*/ | wc -l` (57), the "live" figure on `/en/` (51 today), and `du -sh out/images/projects`.

**Rules that bite in this phase** (from the stack research):

- `output: 'export'`: no `cookies()`, `headers()`, server actions, ISR, `redirect()`, config redirects/rewrites/headers. Route handlers must be `export const dynamic = 'force-static'` with `generateStaticParams`, and cannot read the request.
- Client components (`'use client'`) import only **types** from `lib/content.ts` (it imports `fs`). Pure helpers they need live in `lib/project.ts`, `lib/manifest.ts`, `lib/topics.ts`, `lib/folio.ts`, which never import `fs`.
- Client components only read the next-intl namespaces in `CLIENT_NAMESPACES` (`nav`, `a11y`, `work`, `case_study`, `palette`; this phase appends `cover`). Every new key a client component reads goes into `cover` or `case_study`. Status words reach clients already localised (`dto.status.label`), so `status` is not a client namespace.
- next/og (`ImageResponse`) outputs PNG only and accepts PNG/JPEG/SVG image inputs. A WebP input fails the whole build. Fonts must be TTF/OTF/WOFF; this phase uses the bundled default font.
- `sharp` and `ffmpeg` run only in `scripts/media.mjs`, on the owner's machine. Never in `prebuild`, never in CI. The build only checks what is committed.
- `next/image` has no `srcset` under `images.unoptimized`; whatever file a component names is what ships. That's why the thumbs exist.
- Validate with `npm run build` and the static server (`python3 -m http.server 4173 -d out`), never with `next dev` alone.

---

## Reference A — Manifest v2

Every `content/projects/<slug>/meta.json` gets `"manifest": 2`. English is the base language; the `id` block overrides copy for `/id/` pages (same rule as today). Other bilingual fields use inline `{ "en": "…", "id": "…" }` objects. Names follow `DESIGN-SPEC.md` §9.1 exactly, because later phases read them.

| Field | Type | Req. | Notes |
| --- | --- | --- | --- |
| `manifest` | `2` | yes | |
| `slug` | string | yes | equals the folder name; never changes |
| `title` | string | yes | |
| `track` | `"government" \| "lab"` | yes | replaces `categoryTags.includes('Government')` |
| `problemShape` | `workflow \| data \| explainer \| tool \| game` | yes | unchanged |
| `topics` | keys from `content/taxonomy.json`, 0–2 | yes | lab: 1–2 (the first is its /lab shelf); government: `[]` |
| `tagline`, `glance {for, result}`, `skills[3–4]` | | yes | unchanged |
| `categoryTags` | string[] | yes | search keywords only; no longer decides the track |
| `techStack` | string[], ≤ 10 | yes | canonical names (`content/stack.json`) |
| `role` | string | yes | `id.role` may translate it |
| `team` | integer ≥ 1 | no | 1 = solo |
| `dates.start` | `YYYY-MM` or `YYYY-MM-DD` | yes | |
| `dates.end` | same, or `"ongoing"` | yes | |
| `dates.launched` | `YYYY-MM-DD` or `null` | no | only when the fact sheet records it; only then may a page say "Live since" |
| `release` | `live \| registration \| internal \| staging \| unreleased \| private` | yes | the one source for every status label, glyph, filter and count |
| `statusNote` | `{en, id}` | no | replaces the status word where present (≤ 6 words) |
| `access` | `public \| internal \| registration` | yes | meaning of the live URL (kept from v1) |
| `liveUrl` | URL or `null` | yes | production URL; `null` for staging and private |
| `stagingUrl` | URL or `null` | yes | replaces `liveIsStaging` |
| `repos` | `[{url, label?: {en,id}, public: boolean}]` | yes | replaces `githubUrl`; `label` required when there are 2+; `public: false` repos are never linked |
| `domain` | `{en, id}`, ≤ 4 words | government | what the system is ("Permit engine") |
| `problem` | `{en, id}`, ≤ 24 words | government | the problem in one sentence (dossier, cards) |
| `headline` | index into `metrics`, or `"result"` | no | the number a user would feel; default 0; `"result"` prints `glance.result` as a sentence |
| `outcome` | same | no | the "In numbers" figure; default = `headline` |
| `outcomeIsReal` | boolean | no | default `false`. `true` only when the `outcome` metric is a real outcome (people reached, time saved), so the case study labels its band "Outcome" instead of "In numbers". This phase writes no values; the case-study phase sets them |
| `surfaces` | `[{name {en,id}, what {en,id}}]` | no | private systems: what is inside, described, never drawn |
| `metrics` | `[{value, label}]`, 2–4 | yes | unchanged |
| `media` | object | yes | see below |
| `id` | `{tagline, glance, skills, metrics, role?}` | yes | |
| `source` | `{schema, generated, repo?}` | intake | `repo` (`owner/name` or `private`) lets EXPORT_PROMPT find the folder |

`media`:

| Field | Type | Notes |
| --- | --- | --- |
| `hero` | file name in `screens/` or `null` | `null` → `PrivateCover` everywhere |
| `focus` | `"x% y%"` | crop point for generated thumbs; default `"50% 0%"` (top centre) |
| `screens[]` | array, display order | `{file, device: desktop\|mobile, W, H, caption {en,id}, alt? {en,id}, decision?, preview? {x,y,w}, detail? {x,y,w,h}, translation?: string, data?: real\|demo\|blurred}` |
| `preview` | `"preview.mp4"` or `null` | optional 6–10 s hover clip (not to be confused with `screens[].preview`, a crop) |
| `privacyReviewed` | `YYYY-MM-DD` or `null` | **set by the owner only**, after looking at every screen |

`screens[]` details: `W` and `H` are the pixel size of the file. `caption` ≤ 12 words, no final full stop, states what the screen shows. `alt` (≤ 25 words) only when the caption isn't enough for a screen reader. `decision` is the 1-based index of the `###` heading under `## What I built` / `## Yang saya bangun` that this screen proves. `preview` is the 16:9 crop the exhibit plate shows (pixels: left `x`, top `y`, width `w`; height is `w × 9/16`). `detail` is a crop for a detail plate (pixels). Both are applied with CSS; no cropped files are ever cut. All crops in the manifest are pixels; there is no percent crop and no `media.previewCrop`. `translation` (English only, ≤ 40 words) is an English rendering of the Indonesian UI text visible in the screen. It is resolved on `/en/` pages only, and the case-study phase writes the values. `data` defaults to `real`; `demo` and `blurred` add a note under the image.

Removed (v1 only): `order`, `featured`, `heroImage`, `status`, `liveIsStaging`, `githubUrl`, `timeframe`. `timeframe` comes back as a **derived** field computed from `dates` per locale; it is never written to disk.

Key order on disk: `manifest, slug, title, track, problemShape, topics, tagline, glance, skills, categoryTags, techStack, role, team, dates, release, statusNote, access, liveUrl, stagingUrl, repos, domain, problem, headline, outcome, surfaces, metrics, media, id, source`. Two-space indent, UTF-8 (no `\u` escapes), trailing newline.

**`release` from v1** (the in-memory adapter and the codemod): `status: "private"` → `private`; `liveIsStaging` → `staging` (the URL moves to `stagingUrl`); `liveUrl` with `access: "internal"` → `internal`; `liveUrl` with `access: "registration"` → `registration`; any other `liveUrl` → `live`; no URL → `unreleased`. Overrides (DESIGN-SPEC §9.1): `dashboard-sakti` → `unreleased` (it runs on simulated data while it waits for Ministry credentials); `wa-scrum-bot` → `internal` with no URL (lab track, DECISIONS §5.4).

**`statusOf(p, locale)`** (one function, `lib/project.ts`) returns `{ key, bucket, glyph, label, word, note, live, url, urlKind }`. `label` is `statusNote[locale]` when present, else the status word; `word` is always the status word; `note` is the localised note or `null`. `StatusKey` is exported as an alias of `Release`:

| `release` | bucket | glyph | status word EN | ID | counts as live | link |
| --- | --- | --- | --- | --- | --- | --- |
| live | live | dot | Live | Live | yes | `liveUrl` |
| registration | registration | dot | Open registration | Pendaftaran terbuka | yes | `liveUrl` |
| internal | internal | lock | Login required | Perlu login | no | `liveUrl` (may be none) |
| staging | staging | half | Staging | Staging | no | `stagingUrl` |
| unreleased | waiting | open | Not released yet | Belum dirilis | no | none |
| private | waiting | lock | Private | Privat | no | none |

The words live in `STATUS_LABELS` in `lib/project.ts` (so `statusOf` stays pure and client-safe) and, identically, in the `status` namespace of `messages/*.json` (DESIGN-SPEC §11); `check-content` fails the build if they differ.

`statusNote` values (from DESIGN-SPEC §9.1): Dashboard SAKTI "Awaiting Ministry credentials" / "Menunggu kredensial Kemenkeu"; Montara "Private, awaiting launch" / "Privat, menunggu peluncuran"; Edutara "Private, switch-over pending" / "Privat, peralihan tertunda"; Quranlytics and Sanad "Not online yet, source open" / "Belum online, kode terbuka"; WA Daily Scrum Bot "Team tool, no public link" / "Alat tim, tanpa tautan publik".

Result after migration: 47 count as live (44 lab + Aksara and JDIH live, Jejak Penanaman with open registration), 4 internal (Daily Taqwa, eKiosk, E-Monev, WA Daily Scrum Bot), 1 staging (Lantara), 3 unreleased (Dashboard SAKTI, Quranlytics, Sanad), 2 private (Montara, Edutara). The home hero's "51 live today" becomes 47. That change is intended: four of the 51 were login walls.

## Reference B — Media layout and budgets

```
public/images/projects/<slug>/
  icon.webp                   128×128, ≤ 12 KB, optional (else a monogram is drawn)
  thumb.webp                  800×450, ≤ 48 KB   (from media.hero, cropped at media.focus) — cards, rows
  thumb-sm.webp               240×135, ≤ 12 KB   — list rows, ⌘K, small register thumbs
  thumb-lg.webp               960×540, ≤ 60 KB   — preview pane, dossier
  screens/<kebab-name>.webp   desktop ≤ 1600 px wide and ≤ 1600 tall, ≤ 180 KB
                              mobile 780 wide × ≤ 1800 tall (390×844 @2x), ≤ 120 KB
  screens/<name>.thumb.webp   desktop 800×450 ≤ 48 KB; mobile 360×780 ≤ 30 KB — gallery grid
  preview.mp4                 optional, 960×540 H.264, ≤ 10 s, no audio, ≤ 800 KB
  preview.poster.webp         960×540, ≤ 60 KB (when preview.mp4 exists)
content/projects/<slug>/
  og-hero.jpg                 960×540 JPEG, ≤ 90 KB — input for the share image only (next/og can't read WebP); committed, not deployed
  _incoming/                  git-ignored drop folder for raw PNGs, icon and clip
```

All derived files are made by `npm run media -- <slug>` on the owner's machine and committed. `scripts/check-assets.mjs` enforces every row in the build. Names in `screens/` are kebab-case with no numbers or spaces; order and captions live in `media.screens`.

## Reference C — Migration map (all 57 manifests)

State after phase 0. "release" adds "+ note" where a `statusNote` is set. "hero" is the `media.hero` file after the rename (54 of today's `hero.webp` files are byte-identical to a screenshot and are deleted; JDIH's is unique and becomes `screens/home.webp`, the first screen). "screens" is the count after the rename. Repos marked `public:false` are under `github.com/thdoikn` and aren't linked until the owner confirms them public (OWNER-INPUTS.md, A6). Dates: `start / end` from `timeframe`; the 19 projects with a v2 fact sheet get day precision from the `DATES` table in Task 10. All 10 government systems get `domain`, `problem`, `headline` and `outcome` from the `GOV` table in Task 10.

| slug | track | release | access | timeframe → dates | repos | topic | hero | screens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| aksara | government | live | public | Jul 2026 – present → 2026-07 / ongoing | — | — | beranda.webp | 10 |
| anatomi-qris | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | anatomi-qris | money-work-daily-life | encode.webp | 9 |
| anatomi-rupiah | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | anatomi-rupiah | money-work-daily-life | beranda.webp | 8 |
| angklung-simulator | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | angklung-simulator | culture-faith-language | beranda.webp | 7 |
| chipfire | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | chipfire | science-and-play | main-page.webp | 4 |
| climate-watch | lab | live | public | Jul – Sep 2026 → 2026-07 / 2026-09 | climatewatch | indonesia-in-data | beranda.webp | 12 |
| compression-lab | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | compression-lab | how-software-works | arithmetic.webp | 4 |
| congestion-lab | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | tcp-congestion | how-software-works | landing-page.webp | 6 |
| congklak | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | congklak | science-and-play | papan-permainan.webp | 6 |
| cubiq | lab | live | public | May – Sep 2026 → 2026-05 / 2026-09 | cubiq | science-and-play | practice-timer.webp | 7 |
| daily-taqwa | government | internal | internal | Apr – Jun 2026 → 2026-04 / 2026-06 | daily-taqwa · public:false | — | beranda.webp | 4 |
| dashboard-sakti | government | unreleased + note | internal | Jun 2026 → 2026-06 / 2026-06 | — | — | overview.webp | 4 |
| doserx | lab | live | public | Jun – Sep 2026 → 2026-06 / 2026-09 | doserx | money-work-daily-life | beranda.webp | 6 |
| edutara | government | private + note | internal | Jun – Jul 2026 → 2026-06 / 2026-07 | — | — | null (cover) | 0 |
| ekiosk | government | internal | internal | Mar – Jul 2026 → 2026-03 / 2026-07 | ekiosk-cms (Backend) · public:false; ekiosk-frontend-cms (Frontend) · public:false | — | ekiosk-dashboard.webp | 7 |
| emonev | government | internal | internal | May – Jul 2026 → 2026-05 / 2026-07 | emonevp2e-backend (Backend) · public:false; emonevp2e-frontend (Frontend) · public:false | — | dashboard.webp | 7 |
| falak-visualizer | lab | live | public | Jul 2026 – present → 2026-07 / ongoing | falak-visualizer | culture-faith-language | beranda.webp | 9 |
| faraid-visualizer | lab | live | public | Jul – Sep 2026 → 2026-07 / 2026-09 | faraid-visualizer | money-work-daily-life | isi-data-harta.webp | 6 |
| field-atlas | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | field-atlas | science-and-play | beranda.webp | 8 |
| gempa-watch | lab | live | public | Jul – Sep 2026 → 2026-07 / 2026-09 | gempawatch | indonesia-in-data | beranda.webp | 10 |
| git-rebase-simulator | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | git-rebase-visualizer | how-software-works | beranda.webp | 4 |
| gizi-masakan | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | gizi-masakan | money-work-daily-life | beranda.webp | 5 |
| history-explorer | lab | live | public | Sep 2026 – present → 2026-09 / ongoing | history-explorer | culture-faith-language | beranda.webp | 8 |
| isolation-anomaly | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | isolation-anomaly | how-software-works | overview.webp | 6 |
| jdih | government | live | public | Mar – Jun 2026 → 2026-03 / 2026-06 | jdih-v2-backend (Backend) · public:false; jdih-v2-frontend (Frontend) · public:false | — | home.webp (unique hero, prepended) | 12 |
| jejak-penanaman | government | registration | registration | Apr – Jul 2026 → 2026-04 / 2026-07 | jejak-penanaman · public:false | — | event-detail.webp | 5 |
| kpr-simulator | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | kpr-simulator | money-work-daily-life | beranda.webp | 7 |
| language-lineage | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | language-lineage | culture-faith-language | beranda.webp | 6 |
| lantara | government | staging | public | Jun 2026 → 2026-06 / 2026-06 | lantara-v2 · public:false | — | beranda.webp | 10 |
| linkage | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | linkage | how-software-works | linkage.webp | 3 |
| lontara | lab | live | public | Jul – Aug 2026 → 2026-07 / 2026-08 | lontara | culture-faith-language | beranda.webp | 5 |
| mind-reader | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | mind-reader | science-and-play | beranda.webp | 9 |
| mixed-traffic-simulator | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | mixed-traffic-simulator | indonesia-in-data | phantom-jam.webp | 7 |
| montara | government | private + note | internal | May – Jul 2026 → 2026-05 / 2026-07 | — | — | null (cover) | 0 |
| morfologi-kota | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | morfologi-kota | indonesia-in-data | lokasi.webp | 4 |
| myers-visualizer | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | myers-visualizer | how-software-works | beranda.webp | 5 |
| nusantara-languages | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | nusantara-languages | indonesia-in-data | beranda.webp | 6 |
| oracle | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | oracle | how-software-works | beranda.webp | 6 |
| periodic-lens | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | periodic-lens | science-and-play | explore-category.webp | 7 |
| pola-hujan | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | pola-hujan | indonesia-in-data | beranda.webp | 7 |
| query-planner | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | query-planner | how-software-works | beranda.webp | 6 |
| quranlytics | lab | unreleased + note | public | Jun – Jul 2026 → 2026-06 / 2026-07 | quranlytics | culture-faith-language | beranda.webp | 16 |
| raft-simulator | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | raft-simulator | how-software-works | beranda.webp | 4 |
| rumah-adat-nusantara | lab | live | public | Aug–Sep 2026 → 2026-08 / 2026-09 | rumah-adat-nusantara | culture-faith-language | beranda.webp | 7 |
| sanad | lab | unreleased + note | public | Jun 2026 → 2026-06 / 2026-06 | sanad | culture-faith-language | dashboard.webp | 13 |
| scimotion | lab | live | public | Jun – Jul 2026 → 2026-06 / 2026-07 | — | science-and-play | explore.webp | 7 |
| seat-allocation | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | seat-allocation | indonesia-in-data | ruang-sidang.webp | 8 |
| selapan | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | selapan | culture-faith-language | beranda.webp | 7 |
| sketch-lab | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | sketch-lab | how-software-works | hyperloglog.webp | 7 |
| spectrogram | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | spectrogram | science-and-play | beranda.webp | 4 |
| sports-codex | lab | live | public | Sep 2026 → 2026-09 / 2026-09 | ruleset | science-and-play | beranda.webp | 6 |
| stemmer-visualizer | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | stemmer-visualizer | how-software-works | beranda.webp | 7 |
| tanggal-merah | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | tanggal-merah | money-work-daily-life | beranda.webp | 4 |
| terbilang | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | terbilang | money-work-daily-life | beranda.webp | 5 |
| tide-analysis | lab | live | public | Aug 2026 → 2026-08 / 2026-08 | tide-analysis | indonesia-in-data | beranda.webp | 5 |
| wa-scrum-bot | lab | internal + note | internal | Jun 2026 → 2026-06 / 2026-06 | wa-scrum-bot · public:false | money-work-daily-life | null (cover) | 0 |
| zero-shadow-day | lab | live | public | Aug – Sep 2026 → 2026-08 / 2026-09 | zero-shadow-day | indonesia-in-data | beranda.webp | 9 |

Topic counts: indonesia-in-data 9, how-software-works 11, money-work-daily-life 9, culture-faith-language 9, science-and-play 9 (47 lab). Every `andifathulms/*` repo is `public: true`. `.git` suffixes are stripped (daily-taqwa, jdih). All 57 keep `problemShape`, `tagline`, `glance`, `skills`, `categoryTags`, `role`, `metrics`, `id` and `source` unchanged; `techStack` changes only for aliases (D3.js → D3 in climate-watch, falak-visualizer, language-lineage; D3 (d3-shape) → D3 in field-atlas; Web Worker → Web Workers in mixed-traffic-simulator). Every screen's caption is seeded from its old file name in both languages; real EN/ID captions are written by the intake (Task 16) or the case-study phase. Daily Taqwa's `beranda.webp` also gets the exhibit crop `preview {x: 265, y: 330, w: 866}` and EN/ID `alt` text from the design spec. Government `headline`/`outcome`: Aksara `"result"`/`"result"`, eKiosk 1/1, E-Monev 2/0, JDIH 1/1, Lantara 0/1, all others 0/0.

Showcase seeds (`content/showcase.json`, DESIGN-SPEC §9.2): `work` = daily-taqwa, aksara, lantara, ekiosk, emonev, jdih, jejak-penanaman, dashboard-sakti, montara, edutara (Daily Taqwa first so the strongest people number opens the register). `homePreview` = daily-taqwa. `selected` = climate-watch, falak-visualizer, nusantara-languages, aksara, jdih, lantara, scimotion, doserx, anatomi-rupiah, quranlytics, gempa-watch, zero-shadow-day, pola-hujan, cubiq.

Consequences to report in the PR: /work and the home flagship now open with Daily Taqwa instead of Aksara. The CV's "selected lab" list becomes the first 8 lab entries of `selected` (climate-watch, falak-visualizer, nusantara-languages, scimotion, doserx, anatomi-rupiah, quranlytics, gempa-watch); today it is the first 8 featured lab projects by `order`, which includes cubiq and not anatomi-rupiah. To keep cubiq, the owner moves it up in `selected`.

---

## Commit plan

Each commit leaves the site building and rendering. Run `npm run build` before each commit.

1. **Types, adapter, cover, consumers** (Tasks 1–9): `content/taxonomy.json`, `content/stack.json`, `content/showcase.json`, the new pure modules, the v1→v2 adapter, the rewritten loader, message keys, `PrivateCover`, `HoverPrefetchLink`, and every consumer switched to v2 fields. v1 manifests are still on disk; the adapter converts them in memory.
2. **Codemod** (Task 10): run `scripts/migrate-v2.mjs`, move the template.
3. **Media** (Tasks 11–12): `scripts/media.mjs`, `node scripts/media.mjs --all`, the new `check-assets.mjs`.
4. **Share images and search index** (Tasks 13–14).
5. **Content gate** (Task 15): `scripts/check-content.mjs` in `prebuild`, `package.json` scripts, `.gitignore`.
6. **Intake v3** (Task 16): EXPORT_PROMPT, check-context, check-intake, SKILL.md, README.
7. **Remove v1 paths** (Task 17): delete the adapter's v1 branch, `scripts/migrate-v2.mjs`, and the last v1 fallbacks.

---

## Task 1 — Topics (`content/taxonomy.json`, `lib/topics.ts`)

**What.** A second browse axis for the lab: five topics, each with a label and a one-line blurb in EN and ID, plus one line per problem shape for the home lab map (DESIGN-SPEC §9.2). The data lives in `content/taxonomy.json` so scripts can read it; `lib/topics.ts` gives components typed access. Both are small and client-safe, so no next-intl namespace is needed for topic labels.

**Where.** New files `content/taxonomy.json` and `lib/topics.ts`.

**How.** `content/taxonomy.json`:

```json
{
  "topics": [
    {
      "key": "indonesia-in-data",
      "en": "Indonesia in data",
      "id": "Indonesia dalam data",
      "blurb": {
        "en": "Climate, earthquakes, rainfall, languages and cities, computed from public data you can check.",
        "id": "Iklim, gempa, curah hujan, bahasa, dan kota, dihitung dari data publik yang bisa diperiksa."
      }
    },
    {
      "key": "how-software-works",
      "en": "How software works",
      "id": "Cara kerja perangkat lunak",
      "blurb": {
        "en": "Interactive replays of what databases, networks and version control do inside.",
        "id": "Tayangan interaktif tentang apa yang terjadi di dalam database, jaringan, dan version control."
      }
    },
    {
      "key": "money-work-daily-life",
      "en": "Money, work and daily life",
      "id": "Uang, kerja, dan keseharian",
      "blurb": {
        "en": "Mortgages, banknotes, QRIS payments, drug doses, inheritance shares and public holidays, worked out step by step.",
        "id": "KPR, uang kertas, pembayaran QRIS, dosis obat, pembagian waris, dan hari libur, dihitung langkah demi langkah."
      }
    },
    {
      "key": "culture-faith-language",
      "en": "Culture, faith and language",
      "id": "Budaya, iman, dan bahasa",
      "blurb": {
        "en": "Calendars, scripts, instruments, traditional houses and hadith chains, read with their sources beside them.",
        "id": "Kalender, aksara, alat musik, rumah adat, dan sanad hadis, dibaca bersama sumbernya."
      }
    },
    {
      "key": "science-and-play",
      "en": "Science and play",
      "id": "Sains dan permainan",
      "blurb": {
        "en": "Physics, chemistry, sound, the map of the sciences, sports rules and a few games for the browser.",
        "id": "Fisika, kimia, bunyi, peta ilmu pengetahuan, aturan olahraga, dan beberapa game untuk browser."
      }
    }
  ],
  "shapeDesc": {
    "workflow": {
      "en": "Tools that move a task between people and keep the record.",
      "id": "Alat yang memindahkan tugas antarorang dan menyimpan catatannya."
    },
    "data": {
      "en": "Public data turned into maps and charts anyone can check.",
      "id": "Data publik yang diolah menjadi peta dan grafik yang bisa diperiksa siapa saja."
    },
    "tool": {
      "en": "Calculators and converters for everyday questions: dates, doses, mortgages, numbers in words.",
      "id": "Kalkulator dan pengonversi untuk pertanyaan sehari-hari: tanggal, dosis obat, KPR, angka jadi kata."
    },
    "explainer": {
      "en": "Interactive walk-throughs of how something works, from Git to rainfall.",
      "id": "Penjelasan interaktif tentang cara kerja sesuatu, dari Git sampai curah hujan."
    },
    "game": {
      "en": "Games you can play in the browser.",
      "id": "Game yang bisa dimainkan di browser."
    }
  }
}
```

`lib/topics.ts`:

```ts
/**
 * Lab topics: what a project is about, across problem shapes. A lab project
 * has 1–2 (the first is its shelf on /lab); government systems have none.
 * The data lives in content/taxonomy.json (labels, one-line blurbs, and the
 * problem-shape descriptions for the home lab map) so scripts can read it
 * too. Pure and small: safe for client components.
 */
import taxonomy from '../content/taxonomy.json';
import type { ProblemShape } from './shapes';

export type TopicKey =
  | 'indonesia-in-data'
  | 'how-software-works'
  | 'money-work-daily-life'
  | 'culture-faith-language'
  | 'science-and-play';

export interface Topic {
  key: TopicKey;
  en: string;
  id: string;
  blurb: { en: string; id: string };
}

/** In shelf order. */
export const TOPICS = taxonomy.topics as Topic[];
export const TOPIC_KEYS: TopicKey[] = TOPICS.map((t) => t.key);
/** One line per problem shape, for the home lab map. */
export const SHAPE_DESC = taxonomy.shapeDesc as Record<ProblemShape, { en: string; id: string }>;

export function isTopicKey(value: string): value is TopicKey {
  return (TOPIC_KEYS as string[]).includes(value);
}

export function topicLabel(key: TopicKey, locale: string): string {
  const topic = TOPICS.find((t) => t.key === key)!;
  return locale === 'id' ? topic.id : topic.en;
}

export function topicBlurb(key: TopicKey, locale: string): string {
  const topic = TOPICS.find((t) => t.key === key)!;
  return locale === 'id' ? topic.blurb.id : topic.blurb.en;
}
```

Membership is written into each lab manifest's `topics` by the codemod (Task 10): **indonesia-in-data** climate-watch, gempa-watch, pola-hujan, nusantara-languages, zero-shadow-day, tide-analysis, morfologi-kota, mixed-traffic-simulator, seat-allocation · **how-software-works** raft-simulator, git-rebase-simulator, myers-visualizer, query-planner, sketch-lab, isolation-anomaly, congestion-lab, compression-lab, linkage, oracle, stemmer-visualizer · **money-work-daily-life** doserx, anatomi-rupiah, anatomi-qris, kpr-simulator, faraid-visualizer, gizi-masakan, terbilang, tanggal-merah, wa-scrum-bot · **culture-faith-language** falak-visualizer, lontara, rumah-adat-nusantara, angklung-simulator, selapan, quranlytics, sanad, language-lineage, history-explorer · **science-and-play** scimotion, periodic-lens, spectrogram, field-atlas, sports-codex, cubiq, chipfire, congklak, mind-reader. One topic each; the owner may add a second later.

**Acceptance.** `npx tsc --noEmit --incremental false` passes (`resolveJsonModule` is already on in `tsconfig.json`); `node -e "console.log(require('./content/taxonomy.json').topics.length)"` prints `5`.

## Task 2 — Folio pattern and brand colours (`lib/folio.ts`, `lib/brand-colors.ts`)

**What.** The folio-mark geometry (the four L-brackets of the logo) and a slug hash, shared by `PrivateCover` (HTML/SVG) and the share-image route (next/og, which can't read CSS variables). `lib/brand-colors.ts` mirrors the Kertas hex values for next/og only; `check-content` fails the build if it drifts from `app/globals.css`.

**Where.** New files `lib/folio.ts`, `lib/brand-colors.ts`.

**How.** `lib/folio.ts`:

```ts
/**
 * The folio mark: the four corner brackets of the AFM logo, read as a
 * printer's crop marks. One 120-unit tile; arms 12, inset 10. Pure.
 */
export const FOLIO_TILE = 120;
export const FOLIO_PATH = 'M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12V98';

/** FNV-1a, 32-bit. Stable across builds and platforms. */
export function slugHash(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Where a project's pattern starts inside its tile, so no two covers line up. */
export function folioOffset(slug: string, tile: number): { x: number; y: number } {
  const h = slugHash(slug);
  return { x: h % tile, y: (h >>> 16) % tile };
}

/**
 * A standalone SVG of folio marks filling width × height, for next/og (which
 * takes images, not CSS). Stroke colour and opacity are explicit because an
 * <img> can't inherit currentColor.
 */
export function folioSvg({
  width,
  height,
  tile,
  slug,
  color,
  opacity,
}: {
  width: number;
  height: number;
  tile: number;
  slug: string;
  color: string;
  opacity: number;
}): string {
  const s = tile / FOLIO_TILE;
  const { x: ox, y: oy } = folioOffset(slug, tile);
  let d = '';
  for (let y = oy - tile; y < height; y += tile) {
    for (let x = ox - tile; x < width; x += tile) {
      const p = (n: number) => +(n * s).toFixed(2);
      d +=
        `M${x + p(10)} ${y + p(22)}V${y + p(10)}h${p(12)}` +
        `M${x + p(98)} ${y + p(10)}h${p(12)}v${p(12)}` +
        `M${x + p(10)} ${y + p(98)}v${p(12)}h${p(12)}` +
        `M${x + p(98)} ${y + p(110)}h${p(12)}V${y + p(98)}`;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.25" stroke-linecap="square"/></svg>`
  );
}
```

`lib/brand-colors.ts`:

```ts
/**
 * Kertas palette as hex, for next/og only (app/og/[file]/route.tsx), which
 * can't read CSS variables. Components use Tailwind token classes, never these.
 * scripts/check-content.mjs fails the build if a value here differs from the
 * matching --color-<kebab-name> in the @theme block of app/globals.css.
 */
export const BRAND = {
  paper: '#F3F3F0',
  sheet: '#FFFFFF',
  band: '#16191C',
  line: '#D5D7D2',
  lineBand: '#343A3F',
  ink: '#111416',
  muted: '#4D5458',
  subtle: '#5E666A',
  bandText: '#F3F3F0',
  bandMuted: '#B4B9BB',
  bandSubtle: '#9AA0A3',
  gov: '#8E2A3B',
  lab: '#0B6A61',
} as const;
```

**Acceptance.** `node -e "require('child_process')"` is irrelevant here; run `npx tsc --noEmit --incremental false`. After Task 15 exists, `node scripts/check-content.mjs` reports `brand colours match app/globals.css`.

## Task 3 — Canonical stack names and curation

**What.** `content/stack.json` maps spelling variants to one name, so stack counts stop splitting (D3 is in 7 projects, not 3 + 3 + 1). `content/showcase.json` replaces `order`, `featured` and `FEATURED_ORDER` (DESIGN-SPEC §9.2).

**Where.** New files `content/stack.json`, `content/showcase.json`.

**How.** `content/stack.json`:

```json
{
  "aliases": {
    "D3.js": "D3",
    "D3 (d3-shape)": "D3",
    "Web Worker": "Web Workers"
  }
}
```

`content/showcase.json`:

```json
{
  "work": [
    "daily-taqwa",
    "aksara",
    "lantara",
    "ekiosk",
    "emonev",
    "jdih",
    "jejak-penanaman",
    "dashboard-sakti",
    "montara",
    "edutara"
  ],
  "homePreview": "daily-taqwa",
  "selected": [
    "climate-watch",
    "falak-visualizer",
    "nusantara-languages",
    "aksara",
    "jdih",
    "lantara",
    "scimotion",
    "doserx",
    "anatomi-rupiah",
    "quranlytics",
    "gempa-watch",
    "zero-shadow-day",
    "pola-hujan",
    "cubiq"
  ]
}
```

Meaning, used by `lib/content.ts` (Task 6):

- `work`: government systems in /work and register order. Government projects not listed follow, newest first.
- `homePreview`: the register row whose screen the home preview plate shows first (must be in `work`). Read by the home phase; this phase only validates it.
- `selected`: the best work, ranked, both tracks. About shows `selected[0..3]`; the CV shows the first 8 lab entries; lab shelves put selected items first in rank order, then the rest newest first.
- Featuring a project = inserting one line. Nothing is renumbered.

**Acceptance.** Both files parse: `node -e "for (const f of ['content/stack.json','content/showcase.json']) JSON.parse(require('fs').readFileSync(f,'utf8'))"`.

## Task 4 — Manifest types and the v1→v2 adapter (`lib/manifest.ts`)

**What.** The v2 types, the derived `Project` type that components read, and `normalizeManifest()`, which turns a v1 file into v2 in memory so the site renders the same before and after the codemod.

**Where.** New file `lib/manifest.ts`. Pure: no `fs`, no `next-intl`.

**How.**

```ts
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
```

**Acceptance.** `npx tsc --noEmit --incremental false` reports nothing new in `lib/manifest.ts`.

## Task 5 — One status vocabulary, dates and the card type (`lib/project.ts`)

**What.** Replace the whole file. It stays client-safe (no `fs`). It holds `statusOf()` (the only place status is decided), `STATUS_LABELS`, `metricOf()` (resolves `headline`/`outcome`), `formatTimeframe()`, the newest-first sort, and the `CardDTO` type (DESIGN-SPEC §5.1, plus the fields today's cards still read). `toCardDTO()` itself lives in `lib/content.ts` (Task 6), as the spec says.

**Where.** `lib/project.ts` (replace the entire file).

**How.**

```ts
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
```

`isLive()` is gone. Every former caller uses `statusOf(p).live` (server) or `dto.live` (client). `yearOf()` now reads `dates`.

**Acceptance.** `npx tsc --noEmit --incremental false` reports errors only in files Tasks 6–9 change (they still use v1 fields). Don't commit until Task 9 is done.

## Task 6 — The loader (`lib/content.ts`)

**What.** Replace the whole file. It reads `meta.json` through `normalizeManifest()`, applies canonical stack names, resolves media URLs (v2 `screens/` or, for not-yet-migrated v1 data, `screenshots/` + `heroImage`), localizes (including `domain`, `problem`, `surfaces`, `statusNote`), and orders projects with `content/showcase.json` and newest-first. It exposes `toCardDTO(p, locale)`, `getProjectSummaries()`, `getPortfolioStats()` with per-bucket counts, and `getOgHeroPath()`.

**Where.** `lib/content.ts` (replace the entire file).

**How.**

```ts
import fs from 'fs';
import path from 'path';

import { PROBLEM_SHAPES, type ProblemShape } from './shapes';
import {
  normalizeManifest,
  type LegacyMedia,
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
const IMAGE_EXT = /\.(webp|png|jpe?g)$/i;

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

function readManifest(slug: string): { manifest: ManifestV2; legacy: LegacyMedia | null } | null {
  return cached(`manifest:${slug}`, () => {
    const file = path.join(PROJECTS_DIR, slug, 'meta.json');
    if (!fs.existsSync(file)) return null;
    const { manifest, legacy } = normalizeManifest(JSON.parse(fs.readFileSync(file, 'utf-8')), slug);
    const seen = new Set<string>();
    manifest.techStack = manifest.techStack.map(canonicalTech).filter((t) => !seen.has(t) && seen.add(t));
    return { manifest, legacy };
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
function resolveGallery(m: ManifestV2, legacy: LegacyMedia | null, l: 'en' | 'id'): ResolvedScreen[] {
  if (legacy) {
    // v1 data: screenshots/ sorted by leading number, caption from filename.
    const dir = path.join(IMAGES_DIR, m.slug, 'screenshots');
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => IMAGE_EXT.test(f) && !f.startsWith('.'))
      .sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0) || a.localeCompare(b))
      .map((f) => {
        const caption = path.basename(f, path.extname(f)).replace(/^\d+[_\s-]+/, '');
        return {
          src: `/images/projects/${m.slug}/screenshots/${f}`,
          thumb: null,
          W: 1600,
          H: 1000,
          device: 'desktop' as const,
          caption,
          alt: caption,
          data: 'real' as const,
        };
      });
  }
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
    const { manifest: m, legacy } = read;
    const { id, statusNote, domain, problem, surfaces, manifest: _schema, ...base } = m;
    void _schema;
    const copy: LocalizedBlock = l === 'id' ? id : {};
    const hero = legacy
      ? legacy.heroImage
      : m.media.hero
        ? `/images/projects/${slug}/screens/${m.media.hero}`
        : null;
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
      thumb: hero && !legacy ? publicUrl(slug, 'thumb.webp') : null,
      thumbSm: hero && !legacy ? publicUrl(slug, 'thumb-sm.webp') : null,
      thumbLg: hero && !legacy ? publicUrl(slug, 'thumb-lg.webp') : null,
      previewSrc: m.media.preview ? publicUrl(slug, m.media.preview) : null,
      poster: m.media.preview ? publicUrl(slug, 'preview.poster.webp') : null,
      gallery: resolveGallery(m, legacy, l),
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

/** The first 3 government systems (showcase.work order) that have a hero image. */
export function getHeroProjects(locale?: string): Project[] {
  return getTrackProjects('government', locale)
    .filter((p) => p.hero)
    .slice(0, 3);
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
```

Removed: `localizeProject` (folded into `resolveProject`), `getFeaturedProjects` and `FEATURED_ORDER` (use `getSelectedProjects`), every `status !== 'placeholder'` filter (the loader skips `_` folders), `isLive`. Client components never call this module; they receive `CardDTO[]` from server pages.

## Task 7 — New message keys

**What.** The status words, the cover's two lines, the walkthrough link, the screen-data notes and labelled repo links (strings from DESIGN-SPEC §11 where it defines them). EN and ID always together. `status` and `cover` are new top-level namespaces; `cover` is read by `PrivateCover`, which also renders inside client trees, so Task 9 adds it to `CLIENT_NAMESPACES`.

**Where.** `messages/en.json`, `messages/id.json`.

**How.** In `messages/en.json`, directly before the line `  "a11y": {`, insert:

```json
  "status": {
    "live": "Live",
    "registration": "Open registration",
    "internal": "Login required",
    "staging": "Staging",
    "unreleased": "Not released yet",
    "private": "Private"
  },
  "cover": {
    "label": "Internal system, Otorita IKN",
    "note": "Screens stay internal"
  },
```

In `messages/id.json`, directly before `  "a11y": {`, insert:

```json
  "status": {
    "live": "Live",
    "registration": "Pendaftaran terbuka",
    "internal": "Perlu login",
    "staging": "Staging",
    "unreleased": "Belum dirilis",
    "private": "Privat"
  },
  "cover": {
    "label": "Sistem internal, Otorita IKN",
    "note": "Layar tetap internal"
  },
```

In `messages/en.json`, inside `"case_study"`, directly after `    "access_internal": "Login required",` insert:

```json
    "walkthrough": "Ask for a walkthrough",
    "walkthrough_subject": "Walkthrough: {title}",
    "status_note_label": "Status",
    "screen_demo": "Demo data",
    "screen_blurred": "Names and IDs blurred",
    "view_repo": "{label} on GitHub",
```

In `messages/id.json`, inside `"case_study"`, directly after `    "access_internal": "Perlu login",` insert:

```json
    "walkthrough": "Minta penjelasan langsung",
    "walkthrough_subject": "Penjelasan sistem: {title}",
    "status_note_label": "Status",
    "screen_demo": "Data contoh",
    "screen_blurred": "Nama dan NIP disamarkan",
    "view_repo": "Kode {label} di GitHub",
```

The `status` words must stay identical to `STATUS_LABELS` in `lib/project.ts`; `check-content` (Task 15) enforces it. `cover.label` mentions Otorita IKN because every project without screens today was built there (WA Daily Scrum Bot for an OIKN team); a future non-OIKN private project needs a second label, added then.

**Acceptance.** Key parity:

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?f(v,p+k+'.'):[p+k]);const e=new Set(f(require('./messages/en.json'))),i=new Set(f(require('./messages/id.json')));console.log([...e].filter(k=>!i.has(k)),[...i].filter(k=>!e.has(k)))"
```

prints `[] []`.

## Task 8 — `PrivateCover` and `HoverPrefetchLink`

### 8.1 PrivateCover

**What.** The generated cover for projects with no screens (Montara, Edutara, WA Daily Scrum Bot today; any future confidential system), per DESIGN-SPEC §5.4. Drawn from manifest data with tokens and an inline SVG pattern: no image file, no fake UI, no "CONFIDENTIAL", no blurred screenshot, no AFM wordmark. It uses `useTranslations('cover')` and no other hook, so it renders in server pages and inside client trees alike.

Layout inside a 16:9 field (or filling its parent's frame with `fill`):

- ground `bg-band`; folio marks in `text-band-text` at 14% opacity, only in the text-free top-right field (40% wide, 60% tall), pattern origin offset by `folioOffset(slug, 96)` so no two covers line up
- top: 8 px track square (`bg-gov` / `bg-lab`), lock, `cover.label`, in `text-label text-band-muted`
- bottom of the middle row, max 60% wide (clear of the pattern): the product icon or a monogram tile (1 px `border-control-band`), the title in `font-heading` (400; 300 once the cover is ≥ 36rem wide), and `domain` in `text-small text-band-muted`
- bottom, over a `border-line-band` hairline: the countable fact (`outcome`: value in `font-heading`, label in `text-band-muted`), then lock + `cover.note` in `text-band-subtle`, and, only where the cover is not inside a link, the "Ask for a walkthrough" mailto
- under 22rem container width the icon, domain and bottom block hide; under 16rem the label hides; `size="mono"` is the band square with the first letter only (thumbnail size)
- square corners, no shadow, no gradient, nothing moves; `role="img"` with one `aria-label` sentence, children `aria-hidden` (when a walkthrough link is present the role is dropped so the link stays reachable)

**Where.** New file `components/PrivateCover.tsx`.

**How.**

```tsx
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { FOLIO_PATH, FOLIO_TILE, folioOffset } from '@/lib/folio';
import type { CardDTO } from '@/lib/project';

export interface PrivateCoverProps {
  project: Pick<CardDTO, 'slug' | 'title' | 'track' | 'icon' | 'domain' | 'coverFact'>;
  /** lg: case-study hero · md: cards, rows, dossier, preview pane · mono: thumbnail-size monogram. */
  size?: 'lg' | 'md' | 'mono';
  /** Fill the parent frame (absolute inset-0) instead of drawing its own 16:9 box. */
  fill?: boolean;
  /** Only where the cover is not inside another link. */
  walkthrough?: { href: string; label: string };
  /** Keeps SVG pattern ids unique when one page shows the same project twice. */
  instance?: string;
}

const TILE = 96;

function Lock() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className="h-3 w-3 shrink-0">
      <rect x="2.5" y="6" width="9" height="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * The generated cover for a project with no screens to show (DESIGN-SPEC §5.4).
 * Facts come from the manifest; no fake UI, no blurred screenshot, no
 * "CONFIDENTIAL". Folio marks sit only in the text-free top-right field
 * (40% × 60%), offset by a hash of the slug so no two covers line up.
 * Works in server and client trees (needs the "cover" namespace client-side).
 */
export default function PrivateCover({ project, size = 'md', fill = false, walkthrough, instance = 'a' }: PrivateCoverProps) {
  const t = useTranslations('cover');
  const monogram = Array.from(project.title.trim())[0]?.toUpperCase() ?? '·';
  const frame = fill ? 'absolute inset-0' : size === 'mono' ? 'relative aspect-square w-full' : 'relative aspect-video w-full';

  if (size === 'mono') {
    return (
      <span aria-hidden="true" className={`${frame} flex items-center justify-center bg-band font-heading text-[1.5rem] leading-none text-band-text`}>
        {monogram}
      </span>
    );
  }

  const { x, y } = folioOffset(project.slug, TILE);
  const patternId = `folio-${project.slug}-${instance}`;
  const scale = TILE / FOLIO_TILE;
  const fact = project.coverFact;
  const label = t('label');
  const note = t('note');
  const ariaLabel = [project.title, label, fact ? `${fact.value} ${fact.label}` : null, note].filter(Boolean).join('. ');

  return (
    <div
      role={walkthrough ? undefined : 'img'}
      aria-label={walkthrough ? undefined : `${ariaLabel}.`}
      className={`@container isolate overflow-hidden bg-band text-band-text ${frame}`}
    >
      <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute right-0 top-0 -z-10 h-[60%] w-[40%] text-band-text opacity-[0.14]">
        <defs>
          <pattern id={patternId} x={x} y={y} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
            <path d={FOLIO_PATH} transform={`scale(${scale})`} fill="none" stroke="currentColor" strokeWidth={1.25 / scale} strokeLinecap="square" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <div className="absolute inset-0 grid grid-rows-[auto_1fr_auto] p-[clamp(1rem,0.5rem+1.6vw,1.75rem)]">
        <div aria-hidden="true" className="flex items-center gap-2 text-label text-band-muted @max-[16rem]:hidden">
          <span className={`h-2 w-2 shrink-0 ${project.track === 'government' ? 'bg-gov' : 'bg-lab'}`} />
          <Lock />
          {label}
        </div>

        <div aria-hidden="true" className="flex max-w-[60%] items-end gap-3 self-end @max-[16rem]:max-w-none">
          {project.icon ? (
            <Image src={project.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 border border-control-band object-cover @max-[22rem]:hidden" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-control-band font-heading text-[1.25rem] leading-none @max-[22rem]:hidden">
              {monogram}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-heading text-[clamp(1.75rem,8cqi,3.5rem)] font-normal leading-none @[36rem]:font-light">{project.title}</p>
            {project.domain && <p className="mt-2 text-small text-band-muted @max-[22rem]:hidden">{project.domain}</p>}
          </div>
        </div>

        <div className="mt-4 border-t border-line-band pt-3.5 @max-[22rem]:hidden">
          {fact && (
            <p aria-hidden="true" className="flex items-baseline gap-3">
              <span className="font-heading text-[clamp(1.5rem,6cqi,2.5rem)] leading-none tabular-nums">{fact.value}</span>
              <span className="text-label text-band-muted">{fact.label}</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p aria-hidden="true" className="flex items-center gap-2 whitespace-nowrap text-label text-band-subtle">
              <Lock />
              {note}
            </p>
            {walkthrough && (
              <a
                href={walkthrough.href}
                className="inline-flex min-h-touch items-center border border-control-band px-4 text-small text-band-text transition-colors hover:border-band-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-text"
              >
                {walkthrough.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
```

Container-query units (`cqi`) resolve against the nearest *ancestor* container, so the type that uses them sits inside the `@container` element, never on it.

**Acceptance.** Rendered on the built site after Task 10 (the codemod deletes the old `cover.svg`; until then Montara and Edutara still show it): `/en/work/montara/` shows the cover with "Internal system, Otorita IKN", "Montara", "Construction monitoring", "8 role-gated dashboards with CSV and PDF export", "Screens stay internal" and an "Ask for a walkthrough" link opening `mailto:` with subject "Walkthrough: Montara". `/id/work/montara/` shows "Sistem internal, Otorita IKN", "Pemantauan konstruksi", the Indonesian metric label, "Layar tetap internal" and "Minta penjelasan langsung" with subject "Penjelasan sistem: Montara". At 390 px the cover keeps 16:9, no text sits on the pattern field, and the link is at least 44 px tall. Montara's and Edutara's patterns start at different offsets.

### 8.2 HoverPrefetchLink

**What.** Every in-viewport `<Link>` prefetches its page data. Scrolling `/en/lab/` fired 264 fetches (1.94 MB). This link prefetches only after the pointer enters it, it gets focus, or it is touched.

**Where.** New file `components/HoverPrefetchLink.tsx`.

**How.**

```tsx
'use client';

import { useState, type ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';

type Props = Omit<ComponentProps<typeof Link>, 'prefetch'>;

/**
 * A locale-aware Link that prefetches on intent (pointer over it, focus,
 * touch) instead of on sight. Use it for every card grid, list, register row
 * and map link; keep the default Link for the header nav. prefetch={false}
 * alone would also disable hover prefetch, so the prop flips to null (the
 * default) once intent shows. Pattern:
 * node_modules/next/dist/docs/01-app/02-guides/prefetching.md.
 */
export default function HoverPrefetchLink({ onPointerEnter, onFocus, onTouchStart, ...props }: Props) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onPointerEnter={(e) => {
        setActive(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setActive(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setActive(true);
        onTouchStart?.(e);
      }}
    />
  );
}
```

**Acceptance.** After Task 9, a full scroll of `/en/lab/` on the built site makes at most 30 requests for `*.txt` (RSC) files (today 264). Verify with the snippet in Task 9.

## Task 9 — Switch every consumer to v2

**What.** Components and pages stop reading `heroImage`, `previewImages`, `status`, `liveIsStaging`, `githubUrl`, `featured`, `order`, `isLive` and `categoryTags`-as-track. Client components get `CardDTO`s. Anchor every edit on the quoted code. If `01-foundations` changed a `className` inside a quoted block, keep your branch's `className` and change only the logic shown. These components are rebuilt later in the redesign; this task only keeps them working on v2 data.

**9.1 `app/sitemap.ts`.** Replace `import { getAllProjects } from '@/lib/content';` with `import { getAllProjectSlugs } from '@/lib/content';`, and replace

```ts
  const projectPaths = getAllProjects()
    .filter((p) => p.status !== 'placeholder')
    .map((p) => `/work/${p.slug}`);
```

with

```ts
  const projectPaths = getAllProjectSlugs().map((slug) => `/work/${slug}`);
```

**9.2 `app/[locale]/layout.tsx`.**

- Replace `import { getAllProjects, trackOf } from '@/lib/content';` with `import { getProjectSummaries } from '@/lib/content';`.
- Replace `const CLIENT_NAMESPACES = ['nav', 'a11y', 'work', 'case_study', 'palette'] as const;` with `const CLIENT_NAMESPACES = ['nav', 'a11y', 'work', 'case_study', 'palette', 'cover'] as const;`, and in the comment above it add the line `  //   cover       PrivateCover (inside lab cards)`.
- Replace the palette block

```ts
  const paletteProjects = getAllProjects(locale)
    .filter((p) => p.status !== 'placeholder')
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      tagline: p.tagline,
      track: trackOf(p),
      terms: [...p.techStack, ...(p.skills ?? []), ...p.categoryTags].join(' ').toLowerCase(),
    }));
```

with

```ts
  const paletteProjects = getProjectSummaries(locale).map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    terms: p.terms,
  }));
```

(Task 14 removes this block entirely.)

**9.3 `app/[locale]/page.tsx` (home).**

- In the `@/lib/content` import list add `getHeroProjects,` and `toCardDTO,`.
- Replace

```ts
    projects: lab
      .filter((p) => p.problemShape === shape)
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))),
```

with

```ts
    // getTrackProjects('lab') already puts showcase.selected first, then newest.
    projects: lab.filter((p) => p.problemShape === shape).map((p) => toCardDTO(p, locale)),
```

- Replace `collage={government.filter((p) => p.status !== 'private').slice(0, 3)}` with `collage={getHeroProjects(locale)}`.

**9.4 `app/[locale]/work/page.tsx`.** No change: it already reads `getTrackProjects('government', locale)`, which now follows `showcase.work`.

**9.5 `app/[locale]/lab/page.tsx`.** Replace `import { getAllProjects, getTrackProjects } from '@/lib/content';` with `import { getProjectSummaries, getTrackProjects } from '@/lib/content';`, and `const projects = getAllProjects(locale).filter((p) => p.status !== 'placeholder');` with `const projects = getProjectSummaries(locale);`.

**9.6 `app/[locale]/about/page.tsx`.** Replace `getFeaturedProjects` with `getSelectedProjects` in the import, and `const featured = getFeaturedProjects(4, locale);` with `const featured = getSelectedProjects(locale).slice(0, 4);`.

**9.7 `app/[locale]/cv/page.tsx`.** Add `getSelectedProjects,` to the `@/lib/content` import. Replace `const selectedLab = lab.filter((p) => p.featured).slice(0, 8);` with `const selectedLab = getSelectedProjects(locale, 'lab').slice(0, 8);`.

**9.8 `app/[locale]/work/[slug]/page.tsx`.**

- In the `@/lib/content` import remove `getProjectScreenshots,` and `trackOf,`, and add `toCardDTO,`. Add `import PrivateCover from '@/components/PrivateCover';`.
- Replace `const slugs = getAllProjectSlugs().filter((slug) => getProjectMeta(slug)?.status !== 'placeholder');` (from phase 0) with `const slugs = getAllProjectSlugs();`.
- Replace `image: project.heroImage || '/og.png',` with `image: project.hero || '/og.png',` (Task 13 replaces it again).
- Replace `const screenshots = getProjectScreenshots(slug);` with `const screenshots = project.gallery;`, `const track = trackOf(project);` with `const track = project.track;`, and `const heroSrc = project.heroImage || screenshots[0]?.src;` with `const heroSrc = project.hero;`.
- Replace the hero block, from `{heroSrc && (` through its closing `)}` (the block that wraps `<ViewTransition name={`shot-${project.slug}`} …>`), with:

```tsx
          <ViewTransition name={`shot-${project.slug}`} share="morph" default="none">
            {heroSrc ? (
              <div className="relative aspect-[16/10] overflow-hidden rounded-media border border-line-strong bg-deck">
                <Image
                  src={heroSrc}
                  alt={t('screenshots')}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 660px"
                  className="object-cover object-top"
                />
              </div>
            ) : (
              <PrivateCover
                project={toCardDTO(project, locale)}
                size="lg"
                instance="hero"
                walkthrough={
                  project.release === 'private' ||
                  project.release === 'unreleased' ||
                  (project.release === 'internal' && !project.liveUrl)
                    ? {
                        href: `mailto:${CONTACT.email}?subject=${encodeURIComponent(
                          t('walkthrough_subject', { title: project.title })
                        )}`,
                        label: t('walkthrough'),
                      }
                    : undefined
                }
              />
            )}
          </ViewTransition>
```

(`t` is this page's `case_study` translator; keep your branch's frame `className` on the image `div`.)

**9.9 `components/ProjectCard.tsx`.**

- Replace `import { Link } from '@/i18n/navigation';` with `import HoverPrefetchLink from './HoverPrefetchLink';` and add `import PrivateCover from './PrivateCover';`.
- Replace `import type { ProjectMeta } from '@/lib/content';` and `import { isLive, trackOf, yearOf } from '@/lib/project';` with `import type { CardDTO } from '@/lib/project';`.
- Replace `project: ProjectMeta;` with `project: CardDTO;`.
- Replace `const year = yearOf(project);` with `const year = project.year;` and `const isPrivate = project.status === 'private';` with `const isPrivate = project.isPrivate;`.
- Replace the opening `<Link href={`/work/${project.slug}`}` with `<HoverPrefetchLink href={`/work/${project.slug}`}` and its closing `</Link>` with `</HoverPrefetchLink>`.
- Replace

```tsx
          <CardPreview
            hero={project.heroImage}
            images={project.previewImages ?? []}
            alt={project.title}
            sizes={CARD_SIZES}
          />
          {isLive(project) && (
```

with

```tsx
          {project.thumb ? (
            <CardPreview hero={project.thumb} images={project.previewThumbs} alt={project.title} sizes={CARD_SIZES} />
          ) : (
            <PrivateCover project={project} size="md" fill instance="card" />
          )}
          {project.live && (
```

- Replace `<TrackMark track={trackOf(project)} />` with `<TrackMark track={project.track} />` and `{project.techStack.slice(0, 3).join(' · ')}` with `{project.stackTop3.join(' · ')}`.

**9.10 `components/LabShelf.tsx`.** Replace `import type { ProjectMeta } from '@/lib/content';` with `import type { CardDTO } from '@/lib/project';` and `projects: ProjectMeta[];` with `projects: CardDTO[];`.

**9.11 `components/WorkGallery.tsx`.**

- Replace the two imports `import { isLive, trackOf } from '@/lib/project';` and `import type { ProjectMeta } from '@/lib/content';` with `import type { CardDTO } from '@/lib/project';`, and add `import HoverPrefetchLink from './HoverPrefetchLink';`.
- Replace every `ProjectMeta` with `CardDTO` (9 occurrences once the import is gone), every `isLive(p)` with `p.live` (5), every `trackOf(p)` with `p.track` (4), and every `p.heroImage` with `p.thumbSm` (2); `trackOf(project)` with `project.track` (1). Leave `p.timeframe` as it is: `CardDTO` has `timeframe` too.
- In `matchesQuery`, replace everything after its first line (`if (terms.length === 0) return true;`) — the `const haystack = [ … ].join(' ').toLowerCase();` statement and the `return` — with:

```ts
  const haystack = `${project.title} ${project.tagline} ${project.terms}`.toLowerCase();
  return terms.every((term) => haystack.includes(term));
```

- Delete the line `  const tc = useTranslations('case_study');` and replace the local `statusOf` function with:

```ts
  const statusOf = (p: CardDTO) =>
    p.live
      ? { text: p.statusLabel, tone: 'live' }
      : { text: p.statusLabel, tone: 'muted', lock: p.release === 'internal' || p.release === 'private' };
```

- Replace the list row's `<Link href={`/work/${p.slug}`}` with `<HoverPrefetchLink href={`/work/${p.slug}`}` (and its closing tag). If `Link` is then unused, remove its import.

**9.12 `components/FlagshipRow.tsx`.**

- Replace `import { isLive } from '@/lib/project';` with `import { statusOf } from '@/lib/project';`, and add `import { useLocale } from 'next-intl';`, `import { toCardDTO } from '@/lib/content';` and `import PrivateCover from './PrivateCover';`.
- Replace the status chain

```ts
  const status = isLive(project)
    ? project.access === 'internal'
      ? { text: labels.internal, lock: true }
      : { text: labels.live, pill: true }
    : project.liveIsStaging
      ? { text: labels.staging }
      : project.status === 'private'
        ? { text: labels.private, lock: true }
        : null;
```

with

```ts
  const locale = useLocale();
  const s = statusOf(project, locale);
  const status = { text: s.label, pill: s.live, lock: s.glyph === 'lock' };
```

- In the row's image link, replace `{project.heroImage && (` with `{project.hero ? (`, `src={project.heroImage}` with `src={project.hero}`, and the block's closing `)}` (directly before `</Link>`) with:

```tsx
          ) : (
            <PrivateCover project={toCardDTO(project, locale)} size="md" fill instance="row" />
          )}
```

- In `FlagshipMini`, add `const locale = useLocale();` as its first line, replace `{project.heroImage && (` with `{project.hero ? (`, `src={project.heroImage}` with `src={project.thumbSm ?? project.hero}`, and the closing `)}` before `</span>` with:

```tsx
        ) : (
          <PrivateCover project={toCardDTO(project, locale)} size="mono" fill instance="mini" />
        )}
```

(The `labels.live/staging/private/internal` props stay accepted but unused; the page that rebuilds the register removes them.)

**9.13 `components/AtAGlance.tsx`.**

- Replace `import { useTranslations } from 'next-intl';` with `import { useLocale, useTranslations } from 'next-intl';` and add `import { statusOf } from '@/lib/project';`.
- Replace `const isPrivate = project.status === 'private';` with:

```ts
  const locale = useLocale();
  const isPrivate = project.release === 'private';
  const status = statusOf(project, locale);
```

- In `rows`, after `{ label: t('result'), value: project.glance?.result },` add `{ label: t('status_note_label'), value: project.statusNote ?? undefined },`.
- Replace the condition `{project.liveUrl &&` with `{status.url &&`, `(project.liveIsStaging ? (` with `(status.urlKind === 'staging' ? (`, and both `href={project.liveUrl}` with `href={status.url}`.
- Replace the whole `{Array.isArray(project.githubUrl) ? … : project.githubUrl && ( … )}` expression with (keep the link `className` your branch has):

```tsx
            {project.repos
              .filter((repo) => repo.public)
              .map((repo) => (
                <a
                  key={repo.url}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-text-muted border border-edge min-h-touch inline-flex items-center px-3 py-1.5 rounded-control hover:border-edge-strong transition-colors"
                >
                  {repo.label
                    ? t('view_repo', { label: locale === 'id' ? repo.label.id : repo.label.en })
                    : t('view_github')}{' '}
                  ↗
                </a>
              ))}
```

**9.14 `components/Hero.tsx`.** Replace `{p.heroImage && (` with `{p.hero && (` and `src={p.heroImage}` with `src={p.hero}`.

**9.15 `components/ScreenshotGallery.tsx`.**

- In the grid `<Image`, replace `src={shot.src}` with `src={shot.thumb ?? shot.src}`, `width={800}` with `width={shot.device === 'mobile' ? 360 : 800}` and `height={500}` with `height={shot.device === 'mobile' ? 780 : 450}`.
- Inside the grid `<figcaption …>`, after `{shot.caption}` add:

```tsx
                {shot.data !== 'real' && (
                  <span className="block text-text-subtle">
                    {t(shot.data === 'demo' ? 'screen_demo' : 'screen_blurred')}
                  </span>
                )}
```

- Replace `alt={screenshots[activeIndex].caption}` with `alt={screenshots[activeIndex].alt}`.

**Acceptance (commit 1).**

- `npx tsc --noEmit --incremental false` and `npm run lint` pass.
- `grep -rn --exclude=manifest.ts "heroImage\|previewImages\|liveIsStaging\|githubUrl\|isLive\|getFeaturedProjects\|FEATURED_ORDER\|\.featured\|\.order\b" app components lib` prints nothing (`lib/manifest.ts` keeps the v1 adapter until Task 17).
- `npm run build` passes; still 57 case studies per locale.
- `/en/` home: the hero stat says 47 live (was 51). The flagship row and /work now open with Daily Taqwa (`showcase.work`). Within each lab shape tab and /lab group, cards run selected first (showcase rank), then newest first. WA Daily Scrum Bot's card shows the cover. Status words come from `statusOf`: eKiosk "Login required", Lantara "Staging", Dashboard SAKTI "Awaiting Ministry credentials", Quranlytics "Not online yet, source open" (EN) / "Belum online, kode terbuka" (ID). thdoikn repos no longer show a GitHub button (visibility unconfirmed). Stack lists show D3 and Web Workers once each. Nothing else looks different.
- `/en/work/lantara/` still offers the staging link; `/en/work/ekiosk/` shows no "(1)/(2)" buttons.
- RSC prefetch count (built site):

```bash
# The repo's own Playwright (08 Part A; `npx playwright install chromium` once). Run from the repo root.
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); let n = 0;
  p.on("request", (r) => { if (/\.txt(\?|$)/.test(r.url())) n++; });
  await p.goto("http://127.0.0.1:4173/en/lab/");
  for (let y = 0; y < 30000; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
  console.log("rsc fetches:", n); await b.close();
})();'
```

Expected `rsc fetches:` ≤ 30.

**Commit 1:** `refactor(content): manifest v2 types, one status vocabulary and card DTOs`

## Task 10 — The codemod (`scripts/migrate-v2.mjs`)

**What.** Rewrite all 57 manifests to v2 and move the media to the v2 layout in one run, using `git mv`/`git rm` so history follows the files. It implements Reference C exactly, including the `release` overrides, the six status notes, and the government `domain`/`problem`/`headline`/`outcome` drafted for the redesign (the owner approves them in the PR; every number in a `problem` line is already in that project's case study). It never re-encodes an image.

**Where.** New file `scripts/migrate-v2.mjs` (deleted in Task 17). Writes `content/projects/*/meta.json`, moves `public/images/projects/*/screenshots/*` → `screens/*`, deletes duplicate `hero.webp` and both `cover.svg`.

**How.**

```js
#!/usr/bin/env node
/**
 * One-shot codemod: meta.json v1 → v2, and screenshots/ → screens/.
 * docs/redesign/02-content-model.md, Task 10. Run once on a clean tree:
 *   node scripts/migrate-v2.mjs --dry   # print the plan, change nothing
 *   node scripts/migrate-v2.mjs         # do it (git mv / git rm)
 * Then: npm run media -- --all
 * Deleted in Task 17.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');
const DRY = process.argv.includes('--dry');

// Lab topic per project (keys from content/taxonomy.json).
const TOPICS = {
  'indonesia-in-data': ['climate-watch', 'gempa-watch', 'pola-hujan', 'nusantara-languages', 'zero-shadow-day', 'tide-analysis', 'morfologi-kota', 'mixed-traffic-simulator', 'seat-allocation'],
  'how-software-works': ['raft-simulator', 'git-rebase-simulator', 'myers-visualizer', 'query-planner', 'sketch-lab', 'isolation-anomaly', 'congestion-lab', 'compression-lab', 'linkage', 'oracle', 'stemmer-visualizer'],
  'money-work-daily-life': ['doserx', 'anatomi-rupiah', 'anatomi-qris', 'kpr-simulator', 'faraid-visualizer', 'gizi-masakan', 'terbilang', 'tanggal-merah', 'wa-scrum-bot'],
  'culture-faith-language': ['falak-visualizer', 'lontara', 'rumah-adat-nusantara', 'angklung-simulator', 'selapan', 'quranlytics', 'sanad', 'language-lineage', 'history-explorer'],
  'science-and-play': ['scimotion', 'periodic-lens', 'spectrogram', 'field-atlas', 'sports-codex', 'cubiq', 'chipfire', 'congklak', 'mind-reader'],
};
const TOPIC_OF = Object.fromEntries(Object.entries(TOPICS).flatMap(([k, slugs]) => slugs.map((s) => [s, k])));

// Day precision and launch dates from the 19 portfolio-context/v2 fact sheets.
const DATES = {
  aksara: { start: '2026-07-06', end: 'ongoing', launched: null },
  'anatomi-rupiah': { start: '2026-08-13', end: '2026-09-26', launched: null },
  'climate-watch': { start: '2026-07-03', end: '2026-09-28', launched: null },
  cubiq: { start: '2026-05-03', end: '2026-09-28', launched: '2026-09-28' },
  doserx: { start: '2026-06-20', end: '2026-09-27', launched: null },
  'falak-visualizer': { start: '2026-07-05', end: 'ongoing', launched: null },
  'faraid-visualizer': { start: '2026-07-04', end: '2026-09-28', launched: null },
  'field-atlas': { start: '2026-09-23', end: '2026-09-27', launched: null },
  'gempa-watch': { start: '2026-07-01', end: '2026-09-27', launched: '2026-08-04' },
  'history-explorer': { start: '2026-09-03', end: 'ongoing', launched: null },
  'language-lineage': { start: '2026-09-23', end: '2026-09-27', launched: null },
  'mind-reader': { start: '2026-09-04', end: '2026-09-26', launched: null },
  'mixed-traffic-simulator': { start: '2026-09-02', end: '2026-09-28', launched: null },
  'morfologi-kota': { start: '2026-08-20', end: '2026-09-27', launched: null },
  'nusantara-languages': { start: '2026-08-12', end: '2026-09-27', launched: null },
  'periodic-lens': { start: '2026-08-20', end: '2026-09-29', launched: null },
  'pola-hujan': { start: '2026-08-17', end: '2026-09-29', launched: null },
  'sports-codex': { start: '2026-09-05', end: '2026-09-27', launched: null },
  'zero-shadow-day': { start: '2026-08-13', end: '2026-09-28', launched: null },
};
const SOLO = new Set(Object.keys(DATES)); // every v2 fact sheet says "team: solo"

// release overrides (DESIGN-SPEC §9.1): everything else is derived from v1.
const RELEASE = { 'dashboard-sakti': 'unreleased', 'wa-scrum-bot': 'internal' };
const ACCESS = { montara: 'internal', edutara: 'internal', 'wa-scrum-bot': 'internal' };
const STATUS_NOTES = {
  'dashboard-sakti': { en: 'Awaiting Ministry credentials', id: 'Menunggu kredensial Kemenkeu' },
  montara: { en: 'Private, awaiting launch', id: 'Privat, menunggu peluncuran' },
  edutara: { en: 'Private, switch-over pending', id: 'Privat, peralihan tertunda' },
  quranlytics: { en: 'Not online yet, source open', id: 'Belum online, kode terbuka' },
  sanad: { en: 'Not online yet, source open', id: 'Belum online, kode terbuka' },
  'wa-scrum-bot': { en: 'Team tool, no public link', id: 'Alat tim, tanpa tautan publik' },
};
// Government-only fields: drafts from the redesign (wf2/final/tools/build.cjs
// EXTRA), for the owner to approve. headline/outcome: an index into metrics,
// or "result" for glance.result.
const GOV = {
  aksara: {
    domain: { en: 'Knowledge library', id: 'Perpustakaan pengetahuan' },
    problem: { en: 'Knowledge from ten Eselon-1 units sat in a system with no search, so staff asked colleagues for files over chat.', id: 'Pengetahuan dari sepuluh unit Eselon-1 tersimpan di sistem tanpa pencarian, jadi staf meminta file ke rekan lewat chat.' },
    headline: 'result', outcome: 'result',
  },
  'daily-taqwa': {
    domain: { en: 'Attendance at Masjid Negara', id: 'Presensi di Masjid Negara' },
    problem: { en: 'Paper sign-in sheets could be filled in afterwards, and a simple web check-in could be faked from outside the mosque.', id: 'Daftar hadir kertas bisa diisi belakangan, dan presensi web sederhana bisa dipalsukan dari luar masjid.' },
    headline: 0, outcome: 0,
  },
  lantara: {
    domain: { en: 'Permit engine', id: 'Mesin perizinan' },
    problem: { en: 'Otorita IKN issues permits in 31 regulated sectors, and in most government systems a developer hardcodes every permit type.', id: 'Otorita IKN menerbitkan izin di 31 sektor yang diatur, dan di kebanyakan sistem pemerintah setiap jenis izin di-hardcode oleh developer.' },
    headline: 0, outcome: 1,
  },
  ekiosk: {
    domain: { en: 'Kiosks and live bus tracking', id: 'Kios dan pelacakan bus live' },
    problem: { en: 'Changing what a kiosk showed meant touching the device, and the old bus service kept no history and no arrival times.', id: 'Mengubah isi kios berarti menyentuh perangkatnya, dan layanan bus lama tidak menyimpan riwayat maupun waktu kedatangan.' },
    headline: 1, outcome: 1,
  },
  emonev: {
    domain: { en: 'Development monitoring', id: 'Pemantauan pembangunan' },
    problem: { en: 'Dozens of work units report progress every quarter, and those reports were assembled by hand with no single view.', id: 'Puluhan unit kerja melaporkan progres setiap triwulan, dan laporannya disusun manual tanpa satu tampilan bersama.' },
    headline: 2, outcome: 0,
  },
  jdih: {
    domain: { en: 'Legal documents', id: 'Dokumen hukum' },
    problem: { en: 'OIKN’s own regulations sat in email threads and on local drives, so the public had no way to find them.', id: 'Peraturan OIKN tersimpan di utas email dan drive lokal, sehingga publik tidak punya cara untuk menemukannya.' },
    headline: 1, outcome: 1,
  },
  'jejak-penanaman': {
    domain: { en: 'Tree-planting check-in', id: 'Absen penanaman pohon' },
    problem: { en: 'Tree-planting attendance lived on paper forms and spreadsheets, and nobody could tell whether a participant was on site.', id: 'Absen penanaman pohon dicatat di formulir kertas dan spreadsheet, dan tidak ada yang bisa memastikan peserta hadir di lokasi.' },
    headline: 0, outcome: 0,
  },
  'dashboard-sakti': {
    domain: { en: 'Budget data pipeline', id: 'Pipeline data anggaran' },
    problem: { en: 'Figures for six budget units meant logging into SAKTI, downloading an Excel file per unit and stitching them by hand.', id: 'Angka enam satker didapat dengan masuk ke SAKTI, mengunduh Excel per satker, lalu menggabungkannya manual.' },
    headline: 0, outcome: 0,
  },
  montara: {
    domain: { en: 'Construction monitoring', id: 'Pemantauan konstruksi' },
    problem: { en: 'Many contractors build Nusantara at once, and their progress reports moved through spreadsheets and email with no record of approvals.', id: 'Banyak kontraktor membangun Nusantara bersamaan, dan laporan progresnya beredar lewat spreadsheet dan email tanpa catatan persetujuan.' },
    headline: 0, outcome: 0,
  },
  edutara: {
    domain: { en: 'Learning platform', id: 'Platform pembelajaran' },
    problem: { en: 'The old training platform had no automated tests, so every change risked breaking mandatory training for its users.', id: 'Platform pelatihan lama tidak punya tes otomatis, jadi setiap perubahan berisiko merusak pelatihan wajib penggunanya.' },
    headline: 0, outcome: 0,
  },
};
// Extra screen fields already drafted (DESIGN-SPEC): the exhibit crop and alt text.
const SCREEN_EXTRA = {
  'daily-taqwa': {
    'beranda.webp': {
      preview: { x: 265, y: 330, w: 866 },
      alt: {
        en: 'Daily Taqwa web portal: the banner that sends check-ins to the mobile app, above the day’s prayer windows at Masjid Negara IKN in WITA',
        id: 'Portal web Daily Taqwa: banner yang mengarahkan presensi ke aplikasi mobile, di atas jendela waktu salat hari itu di Masjid Negara IKN dalam WITA',
      },
    },
  },
};
const CAPTIONS = {
  jdih: { 'home.webp': { en: 'Public home page with document search', id: 'Beranda publik dengan pencarian dokumen' } },
};
const ALIASES = JSON.parse(readFileSync(join(ROOT, 'content/stack.json'), 'utf8')).aliases;
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const KEY_ORDER = ['manifest', 'slug', 'title', 'track', 'problemShape', 'topics', 'tagline', 'glance', 'skills', 'categoryTags', 'techStack', 'role', 'team', 'dates', 'release', 'statusNote', 'access', 'liveUrl', 'stagingUrl', 'repos', 'domain', 'problem', 'headline', 'outcome', 'metrics', 'media', 'id', 'source'];

const log = (...a) => console.log(...a);
const git = (...args) => (DRY ? log('  git', args.join(' ')) : execFileSync('git', args, { cwd: ROOT, stdio: 'inherit' }));
const md5 = (f) => createHash('md5').update(readFileSync(f)).digest('hex');
const kebab = (s) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function imageSize(file) {
  const buf = readFileSync(file);
  if (buf.toString('ascii', 12, 16) === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (buf.toString('ascii', 12, 16) === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
  if (buf.toString('ascii', 12, 16) === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (buf[0] === 0x89) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  throw new Error(`can't read the size of ${file}`);
}

function parseTimeframe(tf) {
  const t = tf.replace(/\s*[–-]\s*/g, ' – ').trim();
  const m = /^([A-Z][a-z]{2})(?: (\d{4}))?(?: – ([A-Z][a-z]{2}|present)(?: (\d{4}))?)?$/.exec(t);
  if (!m) throw new Error(`unreadable timeframe "${tf}"`);
  const [, m1, y1, m2, y2] = m;
  if (!m2) return { start: `${y1}-${MONTHS[m1]}`, end: `${y1}-${MONTHS[m1]}`, launched: null };
  if (m2 === 'present') return { start: `${y1}-${MONTHS[m1]}`, end: 'ongoing', launched: null };
  return { start: `${y1 ?? y2}-${MONTHS[m1]}`, end: `${y2}-${MONTHS[m2]}`, launched: null };
}

function releaseOf(slug, v1) {
  if (RELEASE[slug]) return RELEASE[slug];
  if (v1.status === 'private') return 'private';
  if (v1.liveIsStaging) return 'staging';
  if (v1.liveUrl && v1.access === 'internal') return 'internal';
  if (v1.liveUrl && v1.access === 'registration') return 'registration';
  if (v1.liveUrl) return 'live';
  return 'unreleased';
}

function reposOf(githubUrl) {
  const urls = githubUrl == null ? [] : Array.isArray(githubUrl) ? githubUrl : [githubUrl];
  return urls.map((raw) => {
    const url = raw.replace(/\.git$/, '');
    const repo = { url };
    if (urls.length > 1) {
      repo.label = /front/i.test(url.split('/').pop()) ? { en: 'Frontend', id: 'Frontend' } : { en: 'Backend', id: 'Backend' };
    }
    repo.public = !/github\.com\/thdoikn\//.test(url);
    return repo;
  });
}

function migrateMedia(slug, v1) {
  const dir = join(IMAGES, slug);
  const shotsDir = join(dir, 'screenshots');
  const screensDir = join(dir, 'screens');
  const files = existsSync(shotsDir)
    ? readdirSync(shotsDir)
        .filter((f) => /\.(webp|png|jpe?g)$/i.test(f))
        .sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0) || a.localeCompare(b))
    : [];
  if (files.length && !DRY) mkdirSync(screensDir, { recursive: true });

  const used = new Set();
  const byHash = new Map();
  const screens = [];
  for (const f of files) {
    const base = f.replace(/\.[a-z]+$/i, '').replace(/^\d+[_\s-]+/, '').trim();
    const stem = kebab(base) || 'screen';
    let name = stem;
    for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
    used.add(name);
    const file = `${name}${extname(f).toLowerCase()}`;
    const src = join(shotsDir, f);
    const [width, height] = imageSize(src);
    byHash.set(md5(src), file);
    screens.push({
      file,
      device: height > width ? 'mobile' : 'desktop',
      W: width,
      H: height,
      caption: CAPTIONS[slug]?.[file] ?? { en: base, id: base },
      ...(SCREEN_EXTRA[slug]?.[file] ?? {}),
    });
    git('mv', src, join(screensDir, file));
  }

  let hero = null;
  const heroFile = join(dir, 'hero.webp');
  if (existsSync(heroFile)) {
    const match = v1.heroImage ? byHash.get(md5(heroFile)) : undefined;
    if (match) {
      hero = match;
      git('rm', '-q', heroFile);
    } else if (v1.heroImage) {
      let name = 'home';
      for (let n = 2; used.has(name); n++) name = `home-${n}`;
      const file = `${name}.webp`;
      const [width, height] = imageSize(heroFile);
      if (!DRY) mkdirSync(screensDir, { recursive: true });
      screens.unshift({
        file,
        device: height > width ? 'mobile' : 'desktop',
        W: width,
        H: height,
        caption: CAPTIONS[slug]?.[file] ?? { en: 'Home', id: 'Beranda' },
      });
      git('mv', heroFile, join(screensDir, file));
      hero = file;
    } else {
      git('rm', '-q', heroFile);
    }
  }
  const cover = join(dir, 'cover.svg');
  if (existsSync(cover)) git('rm', '-q', cover);
  if (!DRY && existsSync(shotsDir)) rmSync(shotsDir, { recursive: true, force: true }); // only .DS_Store can be left

  // v1 heroImage "" (wa-scrum-bot after phase 0) or cover.svg → no hero.
  if (!hero && v1.heroImage && !v1.heroImage.endsWith('.svg') && screens.length) {
    hero = (screens.find((s) => s.device === 'desktop') ?? screens[0]).file;
  }
  return { hero, focus: '50% 0%', screens, preview: null, privacyReviewed: null };
}

function build(slug, v1, media) {
  const release = releaseOf(slug, v1);
  const track = v1.categoryTags.includes('Government') ? 'government' : 'lab';
  if (track === 'lab' && !TOPIC_OF[slug]) throw new Error(`${slug}: no topic in the TOPICS table`);
  if (track === 'government' && !GOV[slug]) throw new Error(`${slug}: no domain/problem in the GOV table`);
  const seen = new Set();
  const out = {
    manifest: 2,
    slug,
    title: v1.title,
    track,
    problemShape: v1.problemShape,
    topics: track === 'lab' ? [TOPIC_OF[slug]] : [],
    tagline: v1.tagline,
    glance: v1.glance,
    skills: v1.skills,
    categoryTags: v1.categoryTags,
    techStack: v1.techStack.map((t) => ALIASES[t] ?? t).filter((t) => !seen.has(t) && seen.add(t)),
    role: v1.role,
    team: SOLO.has(slug) ? 1 : undefined,
    dates: DATES[slug] ?? parseTimeframe(v1.timeframe),
    release,
    statusNote: STATUS_NOTES[slug],
    access: ACCESS[slug] ?? v1.access ?? 'public',
    liveUrl: release === 'staging' ? null : v1.liveUrl ?? null,
    stagingUrl: release === 'staging' ? v1.liveUrl : null,
    repos: reposOf(v1.githubUrl),
    ...(track === 'government' ? GOV[slug] : {}),
    metrics: v1.metrics,
    media,
    id: v1.id,
    source: v1.source,
  };
  const ordered = {};
  for (const k of KEY_ORDER) if (out[k] !== undefined) ordered[k] = out[k];
  return ordered;
}

let count = 0;
for (const slug of readdirSync(PROJECTS).sort()) {
  if (slug.startsWith('_')) continue;
  const metaPath = join(PROJECTS, slug, 'meta.json');
  if (!existsSync(metaPath)) continue;
  const v1 = JSON.parse(readFileSync(metaPath, 'utf8'));
  if (v1.manifest === 2) {
    log(`${slug}: already v2, skipped`);
    continue;
  }
  log(`${slug}`);
  const v2 = build(slug, v1, migrateMedia(slug, v1));
  log(`  ${v2.track} · ${v2.release} · ${v2.dates.start}→${v2.dates.end} · hero ${v2.media.hero} · ${v2.media.screens.length} screens`);
  if (!DRY) writeFileSync(metaPath, JSON.stringify(v2, null, 2) + '\n');
  count++;
}
log(`\n${DRY ? 'Would migrate' : 'Migrated'} ${count} manifests.${DRY ? '' : ' Next: npm run media -- --all'}`);
```

Run order:

```bash
git status --short                   # must be clean
node scripts/migrate-v2.mjs --dry | tee /tmp/migrate-plan.txt
# Compare the plan with Reference C: release, dates, hero, screen counts. Stop on any difference.
node scripts/migrate-v2.mjs
```

**Move the template.** The `_placeholder` folder becomes the intake template, outside `content/projects/`:

```bash
git mv content/projects/_placeholder docs/portfolio-intake/template
```

Then replace `docs/portfolio-intake/template/meta.json` with this v2 skeleton:

```json
{
  "manifest": 2,
  "slug": "example-project",
  "title": "Example Project",
  "track": "lab",
  "problemShape": "tool",
  "topics": ["money-work-daily-life"],
  "tagline": "One plain sentence: what it does and for whom, at most 18 words",
  "glance": {
    "for": "Who uses it, at most 12 words",
    "result": "Live at example.com, built solo in August 2026"
  },
  "skills": ["Skill a recruiter searches", "Second skill", "Third skill"],
  "categoryTags": ["Personal Project", "Web App"],
  "techStack": ["Next.js", "TypeScript"],
  "role": "Solo Developer",
  "team": 1,
  "dates": { "start": "2026-08-01", "end": "2026-08-31", "launched": null },
  "release": "live",
  "access": "public",
  "liveUrl": "https://example.com",
  "stagingUrl": null,
  "repos": [{ "url": "https://github.com/andifathulms/example-project", "public": true }],
  "metrics": [
    { "value": "12", "label": "things a non-engineer can picture" },
    { "value": "3", "label": "second countable outcome" }
  ],
  "media": {
    "hero": null,
    "focus": "50% 0%",
    "screens": [],
    "preview": null,
    "privacyReviewed": null
  },
  "id": {
    "tagline": "Satu kalimat: apa fungsinya dan untuk siapa, paling banyak 18 kata",
    "glance": { "for": "Siapa penggunanya", "result": "Sudah live di example.com, dibangun sendiri pada Agustus 2026" },
    "skills": ["Keahlian pertama", "Keahlian kedua", "Keahlian ketiga"],
    "metrics": [
      { "value": "12", "label": "hal yang bisa dibayangkan non-engineer" },
      { "value": "3", "label": "hasil terukur kedua" }
    ]
  }
}
```

and replace `docs/portfolio-intake/template/en.mdx` with

```mdx
# Example Project

## The problem
Who has the problem, what it costs them, what existed before. 80–130 words. No stack names.

## What I built
### The first decision, as a plain sentence
What I chose, why, and what it made possible. 50–100 words.

### The second decision, as a plain sentence
What I chose, why, and what it made possible.

### The third decision, as a plain sentence
What I chose, why, and what it made possible.

## Result
Status words from the intake skill's table, who uses it, the scale, and when it was built. 60–120 words.

## Under the hood
- Architecture, libraries and why, codebase counts, tests, deploy.
```

and `docs/portfolio-intake/template/id.mdx` with

```mdx
# Example Project

## Masalahnya
Siapa yang punya masalah, berapa ongkosnya, dan apa yang ada sebelumnya. 80–130 kata. Tanpa nama stack.

## Yang saya bangun
### Keputusan pertama, sebagai kalimat biasa
Apa yang saya pilih, alasannya, dan apa yang jadi mungkin. 50–100 kata.

### Keputusan kedua, sebagai kalimat biasa
Apa yang saya pilih, alasannya, dan apa yang jadi mungkin.

### Keputusan ketiga, sebagai kalimat biasa
Apa yang saya pilih, alasannya, dan apa yang jadi mungkin.

## Hasilnya
Kata status dari tabel di skill intake, siapa penggunanya, skalanya, dan kapan dibangun. 60–120 kata.

## Di balik layar
- Arsitektur, library dan alasannya, jumlah kode, tes, deploy.
```

**Acceptance.**

- `node -e "const fs=require('fs');let n=0;for(const s of fs.readdirSync('content/projects')){const f='content/projects/'+s+'/meta.json';if(fs.existsSync(f)){const m=JSON.parse(fs.readFileSync(f));if(m.manifest!==2)throw s;n++}}console.log(n)"` prints `57`.
- `find public/images/projects -name screenshots -o -name hero.webp -o -name cover.svg` prints nothing.
- `find public/images/projects -path '*/screens/*' -name '*.webp' | wc -l` prints `371`: 380 screenshots today, minus the 10 phase 0 removed, plus JDIH's unique hero (the sum of the "screens" column in Reference C). Report any difference before committing.
- `git status` shows renames (`R`), not delete + add, for the screens.
- `npm run build` passes. At this point thumbs don't exist yet, so cards load the full hero (as today); that's fixed in Task 11.
- Spot-check `content/projects/jdih/meta.json`: `media.hero` is `home.webp`, the first screen; repos have Backend/Frontend labels and `public: false`; `headline` and `outcome` are 1; `domain` is Legal documents / Dokumen hukum. `content/projects/dashboard-sakti/meta.json` has `release: "unreleased"` and the `statusNote`. `content/projects/wa-scrum-bot/meta.json` has `release: "internal"`, `liveUrl: null`, `media.hero: null`, `topics: ["money-work-daily-life"]`. `content/projects/daily-taqwa/meta.json` has the `preview` crop and `alt` on `beranda.webp`.

**Commit 2:** `refactor(content): migrate all manifests to v2 and screens/ (codemod)`

## Task 11 — The media script (`scripts/media.mjs`)

**What.** One local command turns raw captures into everything the site needs and merges the facts it can measure (`file`, `device`, `W`, `H`, default `hero`) into `meta.json`. It never writes captions, `decision`, `data` or `privacyReviewed`. It uses `sharp` (installed with `next` as an optional dependency; not added to `package.json`) and, for clips, `ffmpeg`. It is never run by `prebuild` or CI.

**Where.** New file `scripts/media.mjs`; `package.json` script `"media": "node scripts/media.mjs"` (added in Task 15 with the other script changes; add it now if you want to run `npm run media`, otherwise call `node scripts/media.mjs`).

**How.**

```js
#!/usr/bin/env node
/**
 * Local media pipeline. Run it on your own machine; never in prebuild or CI.
 *
 *   npm run media -- <slug>            take in content/projects/<slug>/_incoming/, then derive
 *   npm run media -- <slug> --derive   only regenerate thumbs and og-hero.jpg from screens/
 *   npm run media -- --all             --derive for every project
 *
 * _incoming/ (git-ignored) may hold:
 *   NN-what-it-shows.png   screens, in display order (desktop 2560×1600, mobile 780×1688)
 *   icon.svg | icon.png    the product's own mark, ≥ 256 px
 *   preview.mov | .mp4     a 6–10 s clip of one interaction
 *
 * Writes public/images/projects/<slug>/{screens/*.webp, screens/*.thumb.webp,
 * thumb.webp, thumb-sm.webp, thumb-lg.webp, icon.webp, preview.mp4,
 * preview.poster.webp} and content/projects/<slug>/og-hero.jpg.
 * Merges file/device/W/H and a default hero into meta.json.
 * Never writes captions, decision, data or privacyReviewed: people do that.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('✕ sharp is not available. It installs with next; run `npm install` and retry.');
  process.exit(1);
}

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');

// [width, height, max KB]
const SIZE = {
  thumb: [800, 450, 48],
  thumbSm: [240, 135, 12],
  thumbLg: [960, 540, 60],
  screenThumbDesktop: [800, 450, 48],
  screenThumbMobile: [360, 780, 30],
  ogHero: [960, 540, 90],
  poster: [960, 540, 60],
};
const DESKTOP = { maxWidth: 1600, maxKB: 180 };
const MOBILE = { width: 780, maxHeight: 1800, maxKB: 120 };
const PREVIEW_MAX_KB = 800;

const rel = (p) => relative(ROOT, p);
const kebab = (s) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const readMeta = (slug) => JSON.parse(readFileSync(join(PROJECTS, slug, 'meta.json'), 'utf8'));
const writeMeta = (slug, meta) => writeFileSync(join(PROJECTS, slug, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
const remove = (f) => existsSync(f) && unlinkSync(f);

/** Encode, stepping quality down until the file fits its budget. */
async function encode(make, out, maxKB, qualities, format = 'webp') {
  let buf;
  for (const q of qualities) {
    const p = make();
    buf = await (format === 'jpeg' ? p.jpeg({ quality: q, mozjpeg: true }) : p.webp({ quality: q, effort: 6 })).toBuffer();
    if (buf.length <= maxKB * 1024) break;
  }
  writeFileSync(out, buf);
  const kb = Math.round(buf.length / 1024);
  if (buf.length > maxKB * 1024) console.warn(`  ! ${rel(out)} is ${kb} KB, over ${maxKB} KB at the lowest quality`);
  else console.log(`  ✓ ${rel(out)} ${kb} KB`);
}

/** A cover-crop of src to w×h around focus ("x% y%"), as a pipeline factory. */
async function cropper(src, w, h, focus = '50% 0%') {
  const { width, height } = await sharp(src).metadata();
  const [fx = 0.5, fy = 0] = focus.trim().split(/\s+/).map((v) => Math.min(1, Math.max(0, parseFloat(v) / 100)));
  const scale = Math.max(w / width, h / height);
  const rw = Math.max(w, Math.round(width * scale));
  const rh = Math.max(h, Math.round(height * scale));
  const left = Math.round((rw - w) * fx);
  const top = Math.round((rh - h) * fy);
  return () => sharp(src).resize(rw, rh, { fit: 'fill' }).extract({ left, top, width: w, height: h });
}

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
}

async function ingest(slug, meta) {
  const inc = join(PROJECTS, slug, '_incoming');
  if (!existsSync(inc)) {
    console.log(`  no ${rel(inc)}/ — nothing to take in`);
    return;
  }
  const dir = join(IMAGES, slug);
  const screensDir = join(dir, 'screens');
  mkdirSync(screensDir, { recursive: true });

  const shots = readdirSync(inc)
    .filter((f) => /^\d+[-_ ].+\.(png|jpe?g|webp)$/i.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
  for (const f of shots) {
    const src = join(inc, f);
    const { width, height } = await sharp(src).metadata();
    const device = height > width ? 'mobile' : 'desktop';
    const file = `${kebab(f.replace(/\.[a-z]+$/i, '').replace(/^\d+[-_ ]+/, '')) || 'screen'}.webp`;
    const out = join(screensDir, file);
    if (device === 'desktop') {
      await encode(() => sharp(src).resize({ width: Math.min(DESKTOP.maxWidth, width), withoutEnlargement: true }), out, DESKTOP.maxKB, [80, 74, 68, 62]);
    } else {
      const h = Math.round((height * MOBILE.width) / width);
      await encode(
        () => {
          const p = sharp(src).resize({ width: MOBILE.width });
          return h > MOBILE.maxHeight ? p.extract({ left: 0, top: 0, width: MOBILE.width, height: MOBILE.maxHeight }) : p;
        },
        out,
        MOBILE.maxKB,
        [78, 72, 66, 60]
      );
    }
    const m = await sharp(out).metadata();
    const entry = { file, device, W: m.width, H: m.height };
    const existing = meta.media.screens.find((s) => s.file === file);
    if (existing) Object.assign(existing, entry);
    else meta.media.screens.push({ ...entry, caption: { en: '', id: '' }, data: 'real' });
  }

  const icon = ['svg', 'png', 'jpg', 'jpeg', 'webp'].map((e) => join(inc, `icon.${e}`)).find(existsSync);
  if (icon) {
    await encode(() => sharp(icon, { density: 384 }).resize(128, 128, { fit: 'cover' }), join(dir, 'icon.webp'), 12, [82, 76, 70]);
    for (const e of ['svg', 'png', 'jpg', 'jpeg']) {
      // getProjectIcon() prefers svg/png over webp, so a leftover would win.
      if (existsSync(join(dir, `icon.${e}`))) console.warn(`  ! delete ${rel(join(dir, `icon.${e}`))}; icon.webp replaces it`);
    }
  }

  const clip = ['mov', 'mp4', 'webm', 'm4v'].map((e) => join(inc, `preview.${e}`)).find(existsSync);
  if (clip) {
    try {
      execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    } catch {
      console.error('  ✕ ffmpeg not found (brew install ffmpeg); skipped the preview clip');
      return;
    }
    const out = join(dir, 'preview.mp4');
    for (const crf of [30, 34, 38]) {
      ffmpeg(['-i', clip, '-t', '10', '-an', '-vf', 'scale=960:540:force_original_aspect_ratio=increase,crop=960:540,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
      if (statSync(out).size <= PREVIEW_MAX_KB * 1024) break;
    }
    console.log(`  ✓ ${rel(out)} ${Math.round(statSync(out).size / 1024)} KB`);
    const png = join(tmpdir(), `${slug}-poster.png`);
    ffmpeg(['-ss', '0.5', '-i', out, '-frames:v', '1', png]);
    await encode(() => sharp(png).resize(960, 540, { fit: 'cover' }), join(dir, 'preview.poster.webp'), SIZE.poster[2], [75, 68, 60]);
    meta.media.preview = 'preview.mp4';
  }
}

async function derive(slug, meta) {
  const media = meta.media;
  const dir = join(IMAGES, slug);
  for (const s of media.screens) {
    const src = join(dir, 'screens', s.file);
    if (!existsSync(src)) {
      console.warn(`  ! ${rel(src)} is listed in meta.json but missing`);
      continue;
    }
    const [w, h, kb] = s.device === 'mobile' ? SIZE.screenThumbMobile : SIZE.screenThumbDesktop;
    await encode(await cropper(src, w, h, '50% 0%'), join(dir, 'screens', s.file.replace(/\.(webp|png|jpe?g)$/i, '.thumb.webp')), kb, [72, 64, 56, 48]);
  }
  if (!media.hero && media.screens.length) {
    media.hero = (media.screens.find((s) => s.device === 'desktop') ?? media.screens[0]).file;
    console.log(`  · media.hero set to ${media.hero} (first desktop screen); change it in meta.json if another screen is stronger`);
  }
  const outs = { 'thumb.webp': SIZE.thumb, 'thumb-sm.webp': SIZE.thumbSm, 'thumb-lg.webp': SIZE.thumbLg };
  const ogHero = join(PROJECTS, slug, 'og-hero.jpg');
  if (media.hero) {
    const src = join(dir, 'screens', media.hero);
    for (const [name, [w, h, kb]] of Object.entries(outs)) {
      await encode(await cropper(src, w, h, media.focus ?? '50% 0%'), join(dir, name), kb, [72, 64, 56, 48]);
    }
    const [w, h, kb] = SIZE.ogHero;
    await encode(await cropper(src, w, h, media.focus ?? '50% 0%'), ogHero, kb, [80, 72, 64], 'jpeg');
  } else {
    for (const name of Object.keys(outs)) remove(join(dir, name));
    remove(ogHero);
  }
}

async function run(slug, { take }) {
  if (!existsSync(join(PROJECTS, slug, 'meta.json'))) {
    console.error(`✕ content/projects/${slug}/meta.json not found`);
    process.exitCode = 1;
    return;
  }
  console.log(`\n${slug}`);
  const meta = readMeta(slug);
  if (meta.manifest !== 2) {
    console.error('  ✕ meta.json is not manifest v2; run the v2 migration first');
    process.exitCode = 1;
    return;
  }
  meta.media ??= { hero: null, focus: '50% 0%', screens: [], preview: null, privacyReviewed: null };
  meta.media.screens ??= [];
  if (take) await ingest(slug, meta);
  await derive(slug, meta);
  writeMeta(slug, meta);
  const blank = meta.media.screens.filter((s) => !s.caption?.en || !s.caption?.id).map((s) => s.file);
  if (blank.length) console.log(`  → write EN and ID captions for: ${blank.join(', ')}`);
}

const args = process.argv.slice(2);
if (args[0] === '--all') {
  const slugs = readdirSync(PROJECTS).filter((s) => !s.startsWith('_') && existsSync(join(PROJECTS, s, 'meta.json'))).sort();
  for (const slug of slugs) await run(slug, { take: false });
} else if (args[0] && !args[0].startsWith('--')) {
  await run(args[0], { take: !args.includes('--derive') });
} else {
  console.log('usage: npm run media -- <slug> [--derive] | --all');
  process.exit(2);
}
```

Then generate every derived file once:

```bash
node scripts/media.mjs --all 2>&1 | tee /tmp/media-all.txt
grep '!' /tmp/media-all.txt     # must print nothing
```

Takes a few minutes (371 screen thumbs, 3 hero sizes × 54 projects, 54 JPEGs).

**Acceptance.**

- Every project with `media.hero` has `thumb.webp` (800×450), `thumb-sm.webp` (240×135), `thumb-lg.webp` (960×540) and `content/projects/<slug>/og-hero.jpg` (960×540); every screen has `<name>.thumb.webp`. Montara, Edutara and WA Daily Scrum Bot have none of these.
- `du -ch public/images/projects/*/thumb.webp | tail -1` reports about 1 MB for 54 files (measured estimate 1,027 KB).
- `/en/lab/` on the built site loads about 1 MB of project images after a full scroll (was 2.9 MB). Measure with the Playwright snippet from Task 9, summing `response.headers()['content-length']` for `/images/projects/` URLs.

## Task 12 — Asset budgets (`scripts/check-assets.mjs`)

**What.** Replace the whole script so the build fails on any file outside Reference B: exact sizes for thumbs, ceilings for screens, the clip, the poster and `og-hero.jpg`, and a warning when the lab's card thumbs add up to more than 1.6 MB. Plain Node, no dependencies.

**Where.** `scripts/check-assets.mjs` (replace the entire file).

**How.**

```js
#!/usr/bin/env node
/**
 * Fails the build when a project asset breaks its budget
 * (docs/redesign/02-content-model.md, Reference B).
 *
 * images.unoptimized is required for static export, so whatever is committed
 * ships byte-for-byte. Thumbs must be exact sizes; screens, clips and posters
 * have ceilings. Generate everything with `npm run media -- <slug>`.
 * Vanilla Node: dimensions come from the file headers.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const IMAGES = join(ROOT, 'public/images/projects');
const CONTENT = join(ROOT, 'content/projects');

const BUDGET = {
  icon: { maxW: 256, maxH: 256, maxKB: 12, what: 'icon (renders 28–56 px)' },
  thumb: { exact: [800, 450], maxKB: 48, what: 'card thumb' },
  thumbSm: { exact: [240, 135], maxKB: 12, what: 'small thumb' },
  thumbLg: { exact: [960, 540], maxKB: 60, what: 'large thumb' },
  screenDesktop: { maxW: 1600, maxH: 1600, maxKB: 180, what: 'desktop screen' },
  screenMobile: { maxW: 800, maxH: 1800, maxKB: 120, what: 'mobile screen' },
  screenThumbDesktop: { exact: [800, 450], maxKB: 48, what: 'desktop screen thumb' },
  screenThumbMobile: { exact: [360, 780], maxKB: 30, what: 'mobile screen thumb' },
  poster: { exact: [960, 540], maxKB: 60, what: 'preview poster' },
  preview: { maxKB: 800, what: 'preview clip' },
  ogHero: { exact: [960, 540], maxKB: 90, what: 'share-image input' },
  legacy: { maxW: 1920, maxH: 1920, maxKB: 220, what: 'legacy screenshot/hero (migrate it)' },
};
const LAB_THUMBS_WARN_KB = 1600;

function pngSize(buf) {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}
function webpSize(buf) {
  const fourcc = buf.toString('ascii', 12, 16);
  if (fourcc === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (fourcc === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
  }
  if (fourcc === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  return null;
}
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
function dimensions(file) {
  const buf = readFileSync(file);
  if (/\.png$/i.test(file)) return pngSize(buf);
  if (/\.webp$/i.test(file)) return webpSize(buf);
  if (/\.jpe?g$/i.test(file)) return jpegSize(buf);
  return null;
}

function kindOf(rel, dim) {
  const portrait = dim && dim[1] > dim[0];
  if (/^content\/projects\/[^/]+\/og-hero\.jpg$/.test(rel)) return 'ogHero';
  if (/\/icon\.(webp|png|jpe?g)$/i.test(rel)) return 'icon';
  if (/\/thumb\.webp$/.test(rel)) return 'thumb';
  if (/\/thumb-sm\.webp$/.test(rel)) return 'thumbSm';
  if (/\/thumb-lg\.webp$/.test(rel)) return 'thumbLg';
  if (/\/preview\.poster\.webp$/.test(rel)) return 'poster';
  if (/\/preview\.mp4$/.test(rel)) return 'preview';
  if (/\/screens\/[^/]+\.thumb\.webp$/.test(rel)) return portrait ? 'screenThumbMobile' : 'screenThumbDesktop';
  if (/\/screens\/[^/]+\.(webp|png|jpe?g)$/i.test(rel)) return portrait ? 'screenMobile' : 'screenDesktop';
  if (/\/screenshots\//.test(rel) || /\/hero\.(webp|png|jpe?g)$/i.test(rel)) return 'legacy';
  return null;
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(IMAGES);
if (existsSync(CONTENT)) {
  for (const slug of readdirSync(CONTENT)) {
    const og = join(CONTENT, slug, 'og-hero.jpg');
    if (existsSync(og)) files.push(og);
  }
}

const problems = [];
const warnings = [];
let checked = 0;
let labThumbsKB = 0;

for (const file of files) {
  const rel = relative(ROOT, file);
  if (/\.svg$/i.test(rel)) continue; // vector: no pixel budget
  const dim = /\.(png|jpe?g|webp)$/i.test(rel) ? dimensions(file) : null;
  const kind = kindOf(rel, dim);
  if (!kind) continue;
  checked++;
  const b = BUDGET[kind];
  const kb = Math.round(statSync(file).size / 1024);

  if (kind === 'legacy') warnings.push(`${rel}: ${b.what}`);
  if (b.exact && dim && (dim[0] !== b.exact[0] || dim[1] !== b.exact[1])) {
    problems.push(`${rel}\n    ${dim[0]}×${dim[1]}; a ${b.what} must be exactly ${b.exact[0]}×${b.exact[1]}`);
  } else if (b.maxW && dim && (dim[0] > b.maxW || dim[1] > b.maxH)) {
    problems.push(`${rel}\n    ${dim[0]}×${dim[1]} exceeds ${b.maxW}×${b.maxH} for a ${b.what}`);
  } else if (kb > b.maxKB) {
    problems.push(`${rel}\n    ${kb} KB exceeds ${b.maxKB} KB for a ${b.what}`);
  }

  if (kind === 'thumb') {
    const slug = rel.split('/')[3];
    const metaFile = join(CONTENT, slug, 'meta.json');
    if (existsSync(metaFile) && JSON.parse(readFileSync(metaFile, 'utf8')).track === 'lab') labThumbsKB += kb;
  }
}

if (labThumbsKB > LAB_THUMBS_WARN_KB) {
  warnings.push(`lab card thumbs total ${labThumbsKB} KB (> ${LAB_THUMBS_WARN_KB} KB): /lab must lazy-load below the fold`);
}
for (const w of warnings) console.warn(`  warn · ${w}`);

if (problems.length) {
  console.error(`\n✗ ${problems.length} project asset(s) over budget:\n`);
  for (const p of problems) console.error(`  ${p}\n`);
  console.error(
    '  Static export ships these byte-for-byte (images.unoptimized).\n' +
      '  Fix: put the original in content/projects/<slug>/_incoming/ and run\n' +
      '       npm run media -- <slug>\n' +
      '  getProjectIcon() resolves svg -> png -> webp: delete a leftover icon.png.\n'
  );
  process.exit(1);
}

console.log(`✓ ${checked} project assets within budget`);
```

**Acceptance.** `node scripts/check-assets.mjs` prints `✓ … project assets within budget` and no `legacy` warning. Copy one screen over a thumb (`cp public/images/projects/aksara/screens/beranda.webp public/images/projects/aksara/thumb.webp`) and the script fails with "must be exactly 800×450"; restore with `git checkout -- public/images/projects/aksara/thumb.webp` (or re-run `node scripts/media.mjs aksara --derive`).

**Commit 3:** `feat(media): generated thumbs and share inputs, with budgets the build enforces`

## Task 13 — Per-project share images (`app/og/[file]/route.tsx`)

**What.** Every case study gets its own 1200×630 PNG per locale at `/og/<slug>-en.png` and `/og/<slug>-id.png`, drawn at build time with `next/og`. (DESIGN-SPEC §8 lists `<slug>.png`; this phase writes one per locale, named like the spec's `home-en.png`/`home-id.png`, so Indonesian pages share an Indonesian card.) Projects with a hero show it (from `og-hero.jpg`, because next/og can't read WebP) inside folio crop marks; projects without one show the cover. Today Montara and Edutara advertise an SVG (which LinkedIn, WhatsApp and X don't render) and every other case study a 1600×913 WebP declared as 1200×630.

Not `opengraph-image.tsx`: under static export it writes a file with no extension, which GitHub Pages serves with the wrong content type. A force-static route handler with `generateStaticParams` writes `out/og/<slug>.<locale>.png` (verified in a probe build).

**Where.** New file `app/og/[file]/route.tsx`; edit `app/[locale]/work/[slug]/page.tsx`.

**How.** `app/og/[file]/route.tsx`:

```tsx
import fs from 'fs';
import { ImageResponse } from 'next/og';
import { routing } from '@/i18n/routing';
import { getAllProjectSlugs, getOgHeroPath, getProject, toCardDTO } from '@/lib/content';
import { BRAND } from '@/lib/brand-colors';
import { folioSvg } from '@/lib/folio';

export const dynamic = 'force-static';

// Share images render outside next-intl, so their few words live here, in
// both languages. Keep them identical to cover.label / cover.note in messages.
const COPY = {
  en: {
    government: 'Government system · Otorita IKN',
    lab: 'Independent lab project',
    coverLabel: 'Internal system, Otorita IKN',
    coverNote: 'Screens stay internal',
    byline: 'Andi Fathul Mukminin · andifathulms.github.io',
  },
  id: {
    government: 'Sistem pemerintahan · Otorita IKN',
    lab: 'Proyek lab independen',
    coverLabel: 'Sistem internal, Otorita IKN',
    coverNote: 'Layar tetap internal',
    byline: 'Andi Fathul Mukminin · andifathulms.github.io',
  },
} as const;

/** One PNG per project and locale: /og/<slug>-en.png, /og/<slug>-id.png. */
export function generateStaticParams() {
  return getAllProjectSlugs().flatMap((slug) => routing.locales.map((locale) => ({ file: `${slug}-${locale}.png` })));
}

const W = 504; // plate width; height is 16:9
const H = 284;

/**
 * Four folio brackets around the plate, inside a frame padded by INSET. Each
 * arm is a filled bar, returned as a plain array: next/og dropped bars that
 * came wrapped in a fragment component.
 */
const INSET = 16;
function cropMarks() {
  const arm = 18;
  const t = 2;
  const bars: Record<string, number>[] = [
    { top: 0, left: 0, width: arm, height: t },
    { top: 0, left: 0, width: t, height: arm },
    { top: 0, right: 0, width: arm, height: t },
    { top: 0, right: 0, width: t, height: arm },
    { bottom: 0, left: 0, width: arm, height: t },
    { bottom: 0, left: 0, width: t, height: arm },
    { bottom: 0, right: 0, width: arm, height: t },
    { bottom: 0, right: 0, width: t, height: arm },
  ];
  return bars.map((style, i) => (
    <div key={i} style={{ position: 'absolute', display: 'flex', background: BRAND.ink, ...style }} />
  ));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^(.+)-(en|id)\.png$/.exec(file);
  if (!match) return new Response('Not found', { status: 404 });
  const slug = match[1];
  const locale = match[2] as 'en' | 'id';
  const project = getProject(slug, locale);
  if (!project) return new Response('Not found', { status: 404 });

  const copy = COPY[locale];
  const card = toCardDTO(project, locale);
  const mark = project.track === 'government' ? BRAND.gov : BRAND.lab;
  const heroPath = project.hero ? getOgHeroPath(slug) : null;
  const hero = heroPath ? `data:image/jpeg;base64,${fs.readFileSync(heroPath).toString('base64')}` : null;
  const fact = card.coverFact;
  const tagline = project.tagline.length > 150 ? `${project.tagline.slice(0, 147).trimEnd()}…` : project.tagline;
  const pattern = `data:image/svg+xml;base64,${Buffer.from(
    folioSvg({ width: 208, height: 175, tile: 72, slug, color: BRAND.bandText, opacity: 0.14 })
  ).toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: BRAND.paper, padding: 64, gap: 40 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 496, height: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 22, color: BRAND.muted }}>
            <div style={{ display: 'flex', width: 12, height: 12, background: mark }} />
            {project.track === 'government' ? copy.government : copy.lab}
          </div>
          <div style={{ display: 'flex', marginTop: 36, fontSize: 64, lineHeight: 1.05, color: BRAND.ink }}>{project.title}</div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 26, lineHeight: 1.35, color: BRAND.muted }}>{tagline}</div>
          <div style={{ display: 'flex', marginTop: 'auto', fontSize: 20, color: BRAND.subtle }}>{copy.byline}</div>
        </div>

        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: W + 2 * INSET,
            height: H + 2 * INSET,
            padding: INSET,
            alignSelf: 'center',
          }}
        >
          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero} alt="" width={W} height={H} style={{ border: `1px solid ${BRAND.line}` }} />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                width: W,
                height: H,
                background: BRAND.band,
                padding: 28,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pattern} alt="" width={208} height={175} style={{ position: 'absolute', top: 0, right: 0 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 18, color: BRAND.bandMuted }}>
                <div style={{ display: 'flex', width: 10, height: 10, background: mark }} />
                {copy.coverLabel}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', borderTop: `1px solid ${BRAND.lineBand}`, paddingTop: 16 }}>
                {fact && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                    <div style={{ display: 'flex', fontSize: 52, lineHeight: 1, color: BRAND.bandText }}>{fact.value}</div>
                    <div style={{ display: 'flex', fontSize: 20, color: BRAND.bandMuted, maxWidth: 300 }}>{fact.label}</div>
                  </div>
                )}
                <div style={{ display: 'flex', marginTop: 10, fontSize: 17, color: BRAND.bandSubtle }}>{copy.coverNote}</div>
              </div>
            </div>
          )}
          {cropMarks()}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
```

The bundled default font of `next/og` is used (no `fonts` option). Keep inputs PNG/JPEG/SVG: a WebP data URL fails the whole build. The crop marks are filled bars returned as a plain array: in testing, next/og dropped border-only boxes that came wrapped in a fragment component.

In `app/[locale]/work/[slug]/page.tsx`, replace `image: project.hero || '/og.png',` with:

```ts
    // Per-project share card, generated at build time by app/og/[file]/route.tsx.
    image: `/og/${slug}-${locale}.png`,
```

**Acceptance.**

- `ls out/og/*.png | wc -l` prints `114` (57 × 2).
- `file out/og/montara-en.png` reports `PNG image data, 1200 x 630`.
- Open `out/og/aksara-en.png`, `out/og/montara-id.png` and `out/og/wa-scrum-bot-en.png` with the Read tool: title, tagline and byline readable; Aksara shows its screenshot inside four crop marks (all four corners); Montara shows the dark cover with "Sistem internal, Otorita IKN", "8" and "Layar tetap internal"; nothing overlaps.
- `grep -o 'og:image" content="[^"]*' out/id/work/montara/index.html` prints `https://andifathulms.github.io/og/montara-id.png`.
- Each PNG is under 300 KB: `find out/og -size +300k` prints nothing.

## Task 14 — The ⌘K index as a static JSON route

**What.** The palette index (21K characters, ≈ 370 B per project) is serialised into every page through the Header props. Move it to `/<locale>/search-index.json`, a force-static route, fetched when the palette is first hovered, focused or opened. The Header keeps only the project count and the government slugs (for Phase 0's nav marking).

**Where.** New file `app/[locale]/search-index.json/route.ts`; edits in `app/[locale]/layout.tsx`, `components/Header.tsx`, `components/CommandPalette.tsx`.

**How.** `app/[locale]/search-index.json/route.ts`:

```ts
import { routing } from '@/i18n/routing';
import { getProjectSummaries } from '@/lib/content';
import type { PaletteProject } from '@/components/CommandPalette';

// Written to out/<locale>/search-index.json at build time. CommandPalette
// fetches it on first use instead of every page carrying the whole index.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const index: PaletteProject[] = getProjectSummaries(locale).map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    terms: p.terms,
  }));
  return Response.json(index);
}
```

`app/[locale]/layout.tsx`:

- Replace `import { getProjectSummaries } from '@/lib/content';` with `import { getAllProjectSlugs, getTrackProjects } from '@/lib/content';`.
- Replace the `paletteProjects` block from Task 9.2 with:

```ts
  // The palette fetches /<locale>/search-index.json on first use. The header
  // needs only the count (palette placeholder) and which case studies are
  // government systems (nav marking).
  const projectCount = getAllProjectSlugs().length;
  const govSlugs = getTrackProjects('government').map((p) => p.slug);
```

- Replace `<Header projects={paletteProjects} />` with `<Header projectCount={projectCount} govSlugs={govSlugs} />`.

`components/Header.tsx`:

- Replace `import CommandPalette, { type PaletteProject } from './CommandPalette';` with `import CommandPalette from './CommandPalette';`.
- Replace `export default function Header({ projects }: { projects: PaletteProject[] }) {` with `export default function Header({ projectCount, govSlugs }: { projectCount: number; govSlugs: string[] }) {`.
- Replace `const caseTrack = caseSlug ? projects.find((p) => p.slug === caseSlug)?.track : undefined;` with `const caseTrack = caseSlug ? (govSlugs.includes(caseSlug) ? 'government' : 'lab') : undefined;`.
- Replace `<CommandPalette projects={projects} pages={palettePages} />` with `<CommandPalette projectCount={projectCount} pages={palettePages} />`.

`components/CommandPalette.tsx`:

- Replace `import { useTranslations } from 'next-intl';` with `import { useLocale, useTranslations } from 'next-intl';`.
- Replace the props

```tsx
export default function CommandPalette({
  projects,
  pages,
}: {
  projects: PaletteProject[];
  pages: { href: string; label: string }[];
}) {
```

with

```tsx
export default function CommandPalette({
  projectCount,
  pages,
}: {
  projectCount: number;
  pages: { href: string; label: string }[];
}) {
```

- Directly after `const [active, setActive] = useState(0);` insert:

```tsx
  const locale = useLocale();
  // The index is a static file per locale (app/[locale]/search-index.json),
  // fetched on first hover, focus or open instead of riding along in every page.
  const [projects, setProjects] = useState<PaletteProject[]>([]);
  const requested = useRef(false);
  const loadIndex = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    fetch(`/${locale}/search-index.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PaletteProject[]) => setProjects(data))
      .catch(() => {
        requested.current = false;
      });
  }, [locale]);
```

- Replace the `open` callback

```tsx
  const open = useCallback(() => {
    setQuery('');
    setActive(0);
    dialog.current?.showModal();
    input.current?.focus();
  }, []);
```

with

```tsx
  const open = useCallback(() => {
    loadIndex();
    setQuery('');
    setActive(0);
    dialog.current?.showModal();
    input.current?.focus();
  }, [loadIndex]);
```

- On the trigger `<button`, after `onClick={open}` add `onMouseEnter={loadIndex}` and `onFocus={loadIndex}`.
- Replace `placeholder={t('placeholder', { count: projects.length })}` with `placeholder={t('placeholder', { count: projectCount })}`.

**Acceptance.**

- `out/en/search-index.json` and `out/id/search-index.json` exist; `node -e "console.log(require('./out/id/search-index.json').length)"` prints `57`, with Indonesian taglines.
- `grep -c '"terms"' out/en/about/index.html` prints `0` (the index is no longer in page HTML). `wc -c out/en/index.html` is at least 20,000 bytes smaller than the baseline you recorded.
- On the built site: press ⌘K on `/id/about/`, type "rupiah": Anatomi Rupiah appears; Enter opens `/id/work/anatomi-rupiah/`. The Network panel shows one request for `/id/search-index.json`, on hover or first open, not on page load.
- Nav marking from Phase 0 still works: `/en/work/cubiq/` marks Lab, `/en/work/aksara/` marks Work.

**Commit 4:** `feat(share): per-project share images and a static search index`

## Task 15 — The content gate (`scripts/check-content.mjs`), scripts and ignore rules

**What.** A plain-Node check that runs before every build and fails it on content the site can't render honestly: wrong schema or values, a `release` that contradicts the URLs, government systems without `domain`/`problem`, unlabelled multi-repo, unknown topics, missing captions or thumbs, crops outside their screen, screens without the owner's privacy sign-off on government or non-public projects, a broken `showcase.json`, status words that differ between `lib/project.ts` and `messages`, and brand colours that differ between `lib/brand-colors.ts` and `app/globals.css`. Warnings don't fail. It skips `_` folders.

**Where.** New file `scripts/check-content.mjs`; edit `package.json`, `.gitignore`.

**How.** `scripts/check-content.mjs`:

```js
#!/usr/bin/env node
/**
 * Content gate for manifest v2 (docs/redesign/02-content-model.md).
 * Runs in prebuild. Errors fail the build; warnings print.
 *
 *   node scripts/check-content.mjs              every project
 *   node scripts/check-content.mjs <slug> …     only those
 *   node scripts/check-content.mjs --verbose    list every warning
 *
 * Plain Node, no dependencies.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');
const args = process.argv.slice(2);
const VERBOSE = args.includes('--verbose');
const only = args.filter((a) => !a.startsWith('--'));

// Government projects that had screens before the privacy gate existed. They
// only warn until the owner signs each one off (OWNER-INPUTS.md, A3) by
// setting media.privacyReviewed; then remove the slug from this list. Every
// other project with screens errors without a sign-off.
const PRIVACY_PENDING = new Set(['aksara', 'daily-taqwa', 'dashboard-sakti', 'ekiosk', 'emonev', 'jdih', 'jejak-penanaman', 'lantara']);

const ENUM = {
  track: ['government', 'lab'],
  problemShape: ['workflow', 'data', 'explainer', 'tool', 'game'],
  release: ['live', 'registration', 'internal', 'staging', 'unreleased', 'private'],
  access: ['public', 'internal', 'registration'],
  device: ['desktop', 'mobile'],
  data: ['real', 'demo', 'blurred'],
};
const TOPICS = JSON.parse(readFileSync(join(ROOT, 'content/taxonomy.json'), 'utf8')).topics.map((t) => t.key);
const ALIASES = existsSync(join(ROOT, 'content/stack.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'content/stack.json'), 'utf8')).aliases ?? {}
  : {};
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;

function imageSize(file) {
  const buf = readFileSync(file);
  const fourcc = buf.toString('ascii', 12, 16);
  if (fourcc === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (fourcc === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
  }
  if (fourcc === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (buf[0] === 0x89) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  return null;
}

/** Number of ### headings under "## What I built" / "## Yang saya bangun". */
function decisionCount(mdx, heading) {
  const re = new RegExp(`^##\\s+${heading}\\s*$([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, 'm');
  const body = re.exec(mdx)?.[1] ?? '';
  return (body.match(/^###\s+/gm) ?? []).length;
}

const slugs = readdirSync(PROJECTS)
  .filter((f) => !f.startsWith('_') && statSync(join(PROJECTS, f)).isDirectory())
  .filter((f) => only.length === 0 || only.includes(f))
  .sort();

const report = [];
const iconHashes = new Map();
let captionTwins = 0;
const manifests = new Map();

for (const slug of slugs) {
  const errors = [];
  const warnings = [];
  const metaFile = join(PROJECTS, slug, 'meta.json');
  if (!existsSync(metaFile)) {
    report.push({ slug, errors: ['meta.json missing'], warnings });
    continue;
  }
  let m;
  try {
    m = JSON.parse(readFileSync(metaFile, 'utf8'));
  } catch (e) {
    report.push({ slug, errors: [`meta.json is not valid JSON: ${e.message}`], warnings });
    continue;
  }
  manifests.set(slug, m);

  if (m.manifest !== 2) errors.push('"manifest" must be 2 (run the v2 migration)');
  if (m.slug !== slug) errors.push(`slug "${m.slug}" doesn't match the folder`);
  for (const key of ['title', 'tagline', 'role']) if (!m[key]) errors.push(`"${key}" is missing`);
  for (const [key, allowed] of Object.entries({ track: ENUM.track, problemShape: ENUM.problemShape, release: ENUM.release, access: ENUM.access })) {
    if (!allowed.includes(m[key])) errors.push(`${key} "${m[key]}" is not one of ${allowed.join(' | ')}`);
  }
  if (!m.glance?.for || !m.glance?.result) errors.push('glance.for and glance.result are required');
  if (!Array.isArray(m.skills) || m.skills.length < 3 || m.skills.length > 4) errors.push('skills needs 3–4 entries');
  if (!Array.isArray(m.techStack) || m.techStack.length === 0) errors.push('techStack is empty');
  else if (m.techStack.length > 10) warnings.push(`techStack has ${m.techStack.length} entries (max 10)`);
  for (const t of m.techStack ?? []) if (ALIASES[t]) warnings.push(`techStack "${t}" is an alias; write "${ALIASES[t]}"`);
  if (m.team !== undefined && !(Number.isInteger(m.team) && m.team >= 1)) errors.push('team must be an integer ≥ 1');

  // Topics
  if (!Array.isArray(m.topics)) errors.push('topics must be an array');
  else {
    for (const t of m.topics) if (!TOPICS.includes(t)) errors.push(`unknown topic "${t}" (content/taxonomy.json has ${TOPICS.join(', ')})`);
    if (m.topics.length > 2) errors.push('at most 2 topics');
    if (m.track === 'lab' && m.topics.length === 0) errors.push('a lab project needs 1–2 topics');
    if (m.track === 'government' && m.topics.length) warnings.push('government projects take no topics');
  }

  // Dates
  const d = m.dates ?? {};
  const isDate = (v) => MONTH.test(v) || DAY.test(v);
  if (!isDate(d.start)) errors.push('dates.start must be YYYY-MM or YYYY-MM-DD');
  if (d.end !== 'ongoing' && !isDate(d.end)) errors.push('dates.end must be YYYY-MM, YYYY-MM-DD or "ongoing"');
  if (isDate(d.start) && isDate(d.end) && d.end.slice(0, 7) < d.start.slice(0, 7)) errors.push('dates.end is before dates.start');
  if (d.launched != null && !DAY.test(d.launched)) errors.push('dates.launched must be YYYY-MM-DD or null');

  // Release vs URLs
  const url = (v) => v === null || /^https?:\/\//.test(String(v));
  if (!url(m.liveUrl)) errors.push('liveUrl must be a URL or null');
  if (!url(m.stagingUrl ?? null)) errors.push('stagingUrl must be a URL or null');
  if (['live', 'registration'].includes(m.release) && !m.liveUrl) errors.push(`release "${m.release}" needs a liveUrl`);
  if (m.release === 'staging' && !m.stagingUrl) errors.push('release "staging" needs a stagingUrl');
  if (['private', 'staging'].includes(m.release) && m.liveUrl) errors.push(`release "${m.release}" must have liveUrl null`);
  if (m.release === 'live' && m.access === 'internal') errors.push('a login-only URL is release "internal", not "live"');
  if (m.release === 'registration' && m.access !== 'registration') errors.push('release "registration" needs access "registration"');
  if (m.statusNote && (!m.statusNote.en || !m.statusNote.id)) errors.push('statusNote needs en and id');
  if (m.statusNote && Math.max(words(m.statusNote.en), words(m.statusNote.id)) > 6) warnings.push('statusNote is longer than 6 words');

  // Government fields: what the register, dossier and share image print.
  const ref = (v) => v === undefined || v === 'result' || (Number.isInteger(v) && v >= 0 && v < (m.metrics?.length ?? 0));
  if (m.track === 'government') {
    if (!m.domain?.en || !m.domain?.id) errors.push('government projects need domain {en, id}');
    else if (Math.max(words(m.domain.en), words(m.domain.id)) > 5) warnings.push('domain is longer than 4 words');
    if (!m.problem?.en || !m.problem?.id) errors.push('government projects need problem {en, id}');
    else if (Math.max(words(m.problem.en), words(m.problem.id)) > 26) warnings.push('problem is longer than 24 words');
  }
  if (!ref(m.headline)) errors.push(`headline ${JSON.stringify(m.headline)} must be "result" or an index into metrics`);
  if (!ref(m.outcome)) errors.push(`outcome ${JSON.stringify(m.outcome)} must be "result" or an index into metrics`);
  if (m.outcomeIsReal !== undefined && typeof m.outcomeIsReal !== 'boolean') errors.push('outcomeIsReal must be true or false');
  for (const s of m.surfaces ?? []) if (!s.name?.en || !s.name?.id || !s.what?.en || !s.what?.id) errors.push('surfaces[] need name and what in en and id');

  // Repos
  if (!Array.isArray(m.repos)) errors.push('repos must be an array');
  else {
    for (const r of m.repos) {
      if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(r.url ?? '')) errors.push(`repo URL "${r.url}" must be https://github.com/<owner>/<name> without .git`);
      if (typeof r.public !== 'boolean') errors.push(`repo ${r.url}: "public" must be true or false`);
      if (m.repos.length > 1 && (!r.label?.en || !r.label?.id)) errors.push(`repo ${r.url}: a label {en, id} is required when there are 2+ repos`);
    }
  }

  // Copy
  if (!m.id?.tagline || !m.id?.glance || !m.id?.skills || !m.id?.metrics) errors.push('id needs tagline, glance, skills and metrics');
  if ((m.metrics?.length ?? 0) < 2 || (m.metrics?.length ?? 0) > 4) errors.push('metrics needs 2–4 entries');
  if ((m.id?.metrics?.length ?? 0) !== (m.metrics?.length ?? 0)) errors.push('id.metrics must have as many entries as metrics');

  // Media
  const media = m.media ?? {};
  const screens = Array.isArray(media.screens) ? media.screens : [];
  if (!Array.isArray(media.screens)) errors.push('media.screens must be an array');
  const dir = join(IMAGES, slug);
  const enMdx = existsSync(join(PROJECTS, slug, 'en.mdx')) ? readFileSync(join(PROJECTS, slug, 'en.mdx'), 'utf8') : '';
  const idMdx = existsSync(join(PROJECTS, slug, 'id.mdx')) ? readFileSync(join(PROJECTS, slug, 'id.mdx'), 'utf8') : '';
  if (!enMdx || !idMdx) errors.push('en.mdx and id.mdx are both required');
  const decisions = Math.min(decisionCount(enMdx, 'What I built'), decisionCount(idMdx, 'Yang saya bangun'));
  const listed = new Set();
  for (const s of screens) {
    listed.add(s.file);
    const file = join(dir, 'screens', s.file ?? '');
    if (!s.file || !existsSync(file)) {
      errors.push(`screen "${s.file}" is listed but public/images/projects/${slug}/screens/${s.file} doesn't exist`);
      continue;
    }
    const thumb = file.replace(/\.(webp|png|jpe?g)$/i, '.thumb.webp');
    if (!existsSync(thumb)) errors.push(`screen ${s.file} has no thumb (npm run media -- ${slug} --derive)`);
    const size = imageSize(file);
    if (size && (size[0] !== s.W || size[1] !== s.H)) errors.push(`screen ${s.file} is ${size[0]}×${size[1]}, meta.json says ${s.W}×${s.H}`);
    if (!ENUM.device.includes(s.device)) errors.push(`screen ${s.file}: device "${s.device}"`);
    else if (size && (s.device === 'mobile') !== size[1] > size[0]) errors.push(`screen ${s.file}: device "${s.device}" doesn't match its orientation`);
    if (!s.caption?.en || !s.caption?.id) errors.push(`screen ${s.file}: caption needs en and id`);
    else {
      if (Math.max(words(s.caption.en), words(s.caption.id)) > 12) warnings.push(`screen ${s.file}: caption over 12 words`);
      if (/[.。]$/.test(s.caption.en) || /[.。]$/.test(s.caption.id)) warnings.push(`screen ${s.file}: caption ends with a full stop`);
      if (s.caption.en === s.caption.id) captionTwins++;
    }
    if (s.alt && (!s.alt.en || !s.alt.id)) errors.push(`screen ${s.file}: alt needs en and id`);
    if (s.translation !== undefined && (typeof s.translation !== 'string' || !s.translation.trim())) errors.push(`screen ${s.file}: translation must be a non-empty English string`);
    else if (s.translation && words(s.translation) > 40) warnings.push(`screen ${s.file}: translation over 40 words`);
    if (s.data !== undefined && !ENUM.data.includes(s.data)) errors.push(`screen ${s.file}: data "${s.data}"`);
    if (s.decision !== undefined && !(Number.isInteger(s.decision) && s.decision >= 1 && s.decision <= decisions)) {
      errors.push(`screen ${s.file}: decision ${s.decision} but the case study has ${decisions} "###" decisions in both languages`);
    }
    const inside = (x, y, w, h) =>
      [x, y, w, h].every((n) => Number.isFinite(n) && n >= 0) && w > 0 && h > 0 && x + w <= s.W && y + h <= s.H;
    if (s.preview && !inside(s.preview.x, s.preview.y, s.preview.w, Math.round((s.preview.w * 9) / 16))) {
      errors.push(`screen ${s.file}: preview {x, y, w} must be a 16:9 crop inside ${s.W}×${s.H} (pixels)`);
    }
    if (s.detail && !inside(s.detail.x, s.detail.y, s.detail.w, s.detail.h)) {
      errors.push(`screen ${s.file}: detail {x, y, w, h} must be inside ${s.W}×${s.H} (pixels)`);
    }
  }
  if (existsSync(join(dir, 'screens'))) {
    for (const f of readdirSync(join(dir, 'screens'))) {
      if (f.startsWith('.') || f.endsWith('.thumb.webp')) continue;
      if (!listed.has(f)) warnings.push(`screens/${f} is not listed in media.screens (it won't show)`);
    }
  }
  if (media.hero != null) {
    const hero = screens.find((s) => s.file === media.hero);
    if (!hero) errors.push(`media.hero "${media.hero}" is not one of media.screens`);
    else if (hero.device === 'mobile' && screens.some((s) => s.device === 'desktop')) warnings.push('media.hero is a mobile screen; a desktop screen crops better into 16:9 thumbs');
    for (const f of ['thumb.webp', 'thumb-sm.webp', 'thumb-lg.webp']) {
      if (!existsSync(join(dir, f))) errors.push(`${f} is missing (npm run media -- ${slug} --derive)`);
    }
    if (!existsSync(join(PROJECTS, slug, 'og-hero.jpg'))) errors.push(`content/projects/${slug}/og-hero.jpg is missing (npm run media -- ${slug} --derive)`);
  } else if (screens.length) {
    warnings.push('media.hero is null although screens exist: cards will show the generated cover');
  }
  if (media.focus !== undefined && !/^\d{1,3}% \d{1,3}%$/.test(media.focus)) errors.push('media.focus must look like "50% 0%"');
  if (media.preview) {
    if (!existsSync(join(dir, media.preview))) errors.push(`media.preview ${media.preview} is missing`);
    if (!existsSync(join(dir, 'preview.poster.webp'))) errors.push('preview.poster.webp is missing');
  }
  if (media.privacyReviewed != null && !DAY.test(media.privacyReviewed)) errors.push('media.privacyReviewed must be YYYY-MM-DD or null');

  // Privacy gate: screens of government or non-public systems need the owner's sign-off.
  const sensitive = m.track === 'government' || m.access !== 'public';
  if (sensitive && screens.length && !media.privacyReviewed) {
    const msg = 'screens of a government or non-public system need media.privacyReviewed (the owner looks at every screen first)';
    if (PRIVACY_PENDING.has(slug)) warnings.push(`${msg}; pending first review`);
    else errors.push(msg);
  }
  if (screens.some((s) => s.data === 'real') && sensitive && media.privacyReviewed) {
    // Nothing to check by machine; the sign-off is the owner's statement.
  }

  // Icons shared between projects (the OIKN emblem on 7 systems).
  const icon = ['webp', 'png', 'svg'].map((e) => join(dir, `icon.${e}`)).find(existsSync);
  if (icon) {
    const h = createHash('md5').update(readFileSync(icon)).digest('hex');
    iconHashes.set(h, [...(iconHashes.get(h) ?? []), slug]);
  }

  report.push({ slug, errors, warnings });
}

// Cross-project checks
const global = { errors: [], warnings: [] };
for (const [, group] of iconHashes) {
  if (group.length > 1) global.warnings.push(`${group.join(', ')} share one icon file; give each product its own mark, or delete icon.webp to get a monogram`);
}
const showcaseFile = join(ROOT, 'content/showcase.json');
if (only.length === 0) {
  if (!existsSync(showcaseFile)) global.errors.push('content/showcase.json is missing');
  else {
    const sc = JSON.parse(readFileSync(showcaseFile, 'utf8'));
    for (const key of ['work', 'selected']) {
      const list = sc[key] ?? [];
      if (!Array.isArray(list)) {
        global.errors.push(`showcase.${key} must be an array`);
        continue;
      }
      if (new Set(list).size !== list.length) global.errors.push(`showcase.${key} lists a slug twice`);
      for (const s of list) if (!manifests.has(s)) global.errors.push(`showcase.${key}: "${s}" is not a project`);
    }
    for (const s of sc.work ?? []) if (manifests.get(s)?.track !== 'government') global.errors.push(`showcase.work: "${s}" is not a government project`);
    for (const [s, m] of manifests) if (m.track === 'government' && !(sc.work ?? []).includes(s)) global.warnings.push(`showcase.work doesn't list "${s}" (it will sort after the listed ones)`);
    if (sc.homePreview != null && !(sc.work ?? []).includes(sc.homePreview)) global.errors.push(`showcase.homePreview "${sc.homePreview}" must be one of showcase.work`);
  }

  // The status words in lib/project.ts and messages/*.json must agree.
  const project = readFileSync(join(ROOT, 'lib/project.ts'), 'utf8');
  for (const locale of ['en', 'id']) {
    const msgs = JSON.parse(readFileSync(join(ROOT, `messages/${locale}.json`), 'utf8')).status ?? {};
    for (const [, key, en, id] of project.matchAll(/^\s+(\w+): \{ en: '([^']*)', id: '([^']*)' \},$/gm)) {
      const want = locale === 'en' ? en : id;
      if (msgs[key] !== want) global.errors.push(`messages/${locale}.json status.${key} is "${msgs[key]}", lib/project.ts STATUS_LABELS says "${want}"`);
    }
  }

  // lib/brand-colors.ts mirrors @theme for next/og.
  const brand = readFileSync(join(ROOT, 'lib/brand-colors.ts'), 'utf8');
  const css = readFileSync(join(ROOT, 'app/globals.css'), 'utf8');
  let mismatches = 0;
  for (const [, name, hex] of brand.matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)) {
    const token = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const m = new RegExp(`--color-${token}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
    if (!m || m[1].toLowerCase() !== hex.toLowerCase()) {
      global.errors.push(`lib/brand-colors.ts: ${name} ${hex} ≠ --color-${token} ${m ? m[1] : '(missing)'} in app/globals.css`);
      mismatches++;
    }
  }
  if (!mismatches) console.log('✓ brand colours match app/globals.css');
}
if (captionTwins) global.warnings.push(`${captionTwins} screen captions are identical in EN and ID (seeded from file names); the intake or case-study pass writes real ones`);

// Output
let errorCount = global.errors.length;
let warnCount = global.warnings.length;
for (const { slug, errors, warnings } of report) {
  errorCount += errors.length;
  warnCount += warnings.length;
  if (errors.length || (VERBOSE && warnings.length)) {
    console.log(`\n${slug}  ${errors.length ? '✕' : '✓'}`);
    for (const e of errors) console.log(`  error · ${e}`);
    if (VERBOSE) for (const w of warnings) console.log(`  warn  · ${w}`);
  }
}
for (const e of global.errors) console.log(`  error · ${e}`);
for (const w of global.warnings) console.log(`  warn  · ${w}`);
if (!VERBOSE && warnCount > global.warnings.length) console.log(`  (${warnCount - global.warnings.length} project warnings; --verbose lists them)`);
console.log(`${errorCount ? '✕' : '✓'} ${report.length} projects checked, ${errorCount} errors, ${warnCount} warnings`);
process.exit(errorCount ? 1 : 0);
```

`package.json` — in `"scripts"` replace

```json
    "prebuild": "node scripts/check-assets.mjs && node scripts/voice-lint.mjs --summary",
```

with

```json
    "prebuild": "node scripts/check-assets.mjs && node scripts/check-content.mjs && node scripts/voice-lint.mjs --summary",
```

and after `"check:intake": "node scripts/check-intake.mjs"` add (with a comma on the previous line):

```json
    "check:content": "node scripts/check-content.mjs",
    "media": "node scripts/media.mjs"
```

Do not add `sharp` to `package.json`: it already installs with `next`, and the build never needs it.

`.gitignore` — replace the whole block

```gitignore
# Project source reference docs — not rendered on the public site
content/projects/*/PRD.md
content/projects/*/CLAUDE.md
content/projects/*/PORTFOLIO_CONTEXT.md
content/projects/*/PRODUCT.md
content/projects/*/AGENTS.md
content/projects/*/*.md
```

with

```gitignore
# Project folders: only the published copy and the share-image input are
# tracked. Fact sheets, source docs and _incoming/ captures stay local.
content/projects/*/*
!content/projects/*/meta.json
!content/projects/*/en.mdx
!content/projects/*/id.mdx
!content/projects/*/og-hero.jpg
```

**Acceptance.**

- `node scripts/check-content.mjs` exits 0. Expected output: `✓ brand colours match app/globals.css`, warnings for the 8 government projects pending privacy review, one warning that 7 projects share an icon file (aksara, dashboard-sakti, edutara, emonev, jdih, lantara, montara), the caption-twins count, and `✓ 57 projects checked, 0 errors`.
- Break it on purpose, one at a time, and see the build fail, then revert: set `"topics": ["food"]` on pola-hujan; delete `public/images/projects/aksara/thumb.webp`; give ekiosk's first repo no label; delete `domain` from lantara; change `status.live` in `messages/id.json`; remove `dashboard-sakti` from `PRIVACY_PENDING` (error: privacyReviewed missing).
- `git status --ignored content/projects | head` shows `PORTFOLIO_CONTEXT.md` files as ignored and `og-hero.jpg` as tracked.
- `npm run build` runs all three prebuild checks and passes.

**Commit 5:** `feat(content): a content gate in prebuild and an allow-list for project folders`

## Task 16 — Intake v3: export prompt, validators, skill

**What.** The fact pipeline learns images, topics, repos and placement. Schema `portfolio-context/v3` adds `topics`, a `repos` list, and a Screens table with device, EN/ID captions, the decision each screen proves and a personal-data column; `check-context.mjs` validates it (v2 is still accepted); `check-intake.mjs` reads v2 manifests and checks captions; the skill runs the media script, writes captions, places new government work, and never signs off privacy.

### 16.1 `docs/portfolio-intake/EXPORT_PROMPT.md` (replace the entire file)

````markdown
# Portfolio context export prompt

Paste everything between the two `=====` lines into a Claude Code session
opened **in the project's own repository** (not in afmstudio). It writes a
`PORTFOLIO_CONTEXT.md` in schema `portfolio-context/v3` and hands it to the
portfolio. Then run `/portfolio-intake <slug>` in the afmstudio repo.

This file is the format's source of truth. `scripts/check-context.mjs`
validates against it and `.claude/skills/portfolio-intake/SKILL.md` consumes
it. If you change the format, change all three and bump the schema version.

=====

You are writing a fact sheet about THIS repository for my portfolio site
(andifathulms.github.io). A second session will turn it into a case study, so
your job is facts, not prose. Be exact, be complete, and never invent.

## What to produce

One file, `PORTFOLIO_CONTEXT.md`, at the root of this repository, in exactly
the format below. Then copy it to
`/Users/andifathulmukminin/Documents/Project/afmstudio/content/projects/<slug>/PORTFOLIO_CONTEXT.md`
(overwrite any existing file there).

To find `<slug>`:

1. Search by repository first. Run
   `grep -l '"repo": "<owner/name>"' /Users/andifathulmukminin/Documents/Project/afmstudio/content/projects/*/meta.json`
   with this repo's `owner/name`. One match: that folder is the slug.
2. Otherwise list the folders in
   `/Users/andifathulmukminin/Documents/Project/afmstudio/content/projects/` and
   read each `meta.json` `title`. Products get renamed (`sports-codex` is now
   "Ruleset", `morfologi-kota` is "Bentuk Kota"), so a near match on the old
   name counts. If none matches, this is a new project: use a short kebab-case
   slug of the product name and create the folder. If two could match, stop
   and ask me.

## How to gather the facts

- Read the README, PRD, CLAUDE.md, docs, changelogs, and the code.
- Dates come from git: `git log --reverse --format=%ad --date=short | head -1`
  for the start, the latest meaningful commit for the end. Use "ongoing" only
  if work is clearly continuing.
- Counts come from commands you actually run: tests (run the suite or count
  test cases), endpoints, models, routes, records in the dataset, commits
  (`git rev-list --count HEAD`). Record the command in the Source column.
- Users, scale and adoption numbers come only from the repo's own docs or
  data. If a number exists only in a planning document (PRD target, not
  measured), mark it as a target.
- Live status: check the deploy config and README. If you can't tell whether
  a URL is production, staging, or down, say so in section 9. The status in
  the frontmatter and the words in sections 3 and 9 must agree.
- `launched` is the date the production URL first served real users, only if
  the repo records it (a release note, a deploy tag, a changelog entry). If it
  doesn't, write `null`. Never use the first commit date as a launch date.
- Where two sources disagree (e.g. an old CLAUDE.md vs the code), the code and
  git win. Write the disagreement in section 8.
- Topics (lab projects only): pick 1, at most 2, from this list, by what the
  project is about. Government systems take `[]`.
  - `indonesia-in-data`: climate, earthquakes, rainfall, tides, languages, cities, elections
  - `how-software-works`: databases, networks, version control, cryptography
  - `money-work-daily-life`: mortgages, banknotes, payments, drug doses, inheritance, holidays, the working day
  - `culture-faith-language`: calendars, scripts, instruments, traditional houses, sacred texts, history
  - `science-and-play`: physics, chemistry, sound, the sciences, sport rules, games

## Hard rules

1. Never write secrets or anything that identifies internal infrastructure:
   no passwords, tokens, API keys, private keys, internal IPs or hostnames,
   database names, staff names, NIK/NIP numbers, or client-confidential terms.
   If such things exist, describe the category in section 9 without the value.
2. No marketing words: no "robust, seamless, premium, powerful, cutting-edge,
   honest, genuine, deliberately". State what it does and let numbers speak.
3. First person ("I") for what I decided or built. If others worked on it,
   say exactly which parts were mine.
4. Every number in section 5 has a source. No source, no number.
5. Keep the headings exactly as written, in this order, including the
   numbers. Write "None." under a section that has nothing.
6. Screens never show anyone else's personal data: names, NIP/NIK, phone
   numbers, emails, faces, or other people's messages. Capture with demo data
   or blur those parts first. Mark every row of section 10 honestly; a row
   marked `present` stops the intake.

## The format

```markdown
---
schema: portfolio-context/v3
slug: <slug>
title: <product name as shown to users>
generated: <today, YYYY-MM-DD>
repo: <owner/name, or "private">
track: <government | lab>
problemShape: <workflow | data | explainer | tool | game>
topics: [<1–2 topic keys for lab; [] for government>]
status: <live | staging | internal | private | unreleased>
liveUrl: <production URL, or null; may be null for internal tools such as bots>
stagingUrl: <staging URL, or null>
access: <public | internal | registration>
repos:
  - url: <https://github.com/owner/name, without .git>
    label: <Backend | Frontend | App | …; required when there is more than one repo>
    public: <true | false>
role: <e.g. Solo developer, Fullstack developer, Backend developer>
team: <solo | team of N>
timeframe:
  start: <YYYY-MM-DD>
  end: <YYYY-MM-DD or ongoing>
launched: <YYYY-MM-DD the production URL first served users, or null>
techStack: [<most important first, max 10, product names as usually written>]
---

## 1. Summary

One or two plain sentences: what it is and who it's for. No stack names.

## 2. Audience and problem

Who uses it, what they were doing before, what that cost them, and any hard
constraint (legal, regulatory, cultural, data availability). 80–200 words.

## 3. My role

What I owned, from requirements to deployment. If there was a team, who
did what. 30–120 words.

## 4. Decisions

3 to 6 decisions, each in this shape:

### Decision: <the decision as a plain sentence>

- Why: <the reason, the constraint that forced it>
- Alternatives: <what else was considered, if known>
- Result: <what it made possible or prevented>
- Evidence: <file paths, commit hashes, or docs that show it>

## 5. Outcomes

| Metric | Value | Kind | Source |
| --- | --- | --- | --- |
| <what is counted, lowercase> | <number> | <impact / scale / effort / target> | <command, file, or doc> |

Kinds, strictly:

- impact = what changed for the people who use it (time saved, manual steps
  removed, errors caught, access granted, labels verified, cost avoided).
- scale = the size of what it serves, in things a non-engineer can picture:
  people, organisations, units, documents, records, places, cities, sectors,
  drugs, languages, years of data. Name what the number counts precisely:
  "units the system files documents under" is not "units using the system".
  Usage (users, staff, visitors) only from real usage data.
- effort = anything about the codebase or the work: apps, modules, models,
  tables, endpoints, viewsets, routes, components, files, migrations, seed
  rows, lines, tests, commits, days. These are always effort, even when large.
- target = planned or designed-for, not measured.

Give at least 3 impact or scale rows if the repo supports them. If it has
fewer, write one line under the table: "Only N user-facing figures exist."
Include effort rows too (they go in the technical section on the site).

## 6. Limits and next steps

Only what the repo itself states: known gaps, TODOs, deferred features,
data limits. Bullet list. "None stated." if there are none. This section is
never published; it stops the site from calling unfinished work finished. Check
each item against the code before listing it.

## 7. Technical detail

Everything an engineer would want: architecture, notable libraries and why,
data model size, tricky bugs and fixes, performance numbers, test setup,
deploy. Bullet list. Code identifiers allowed here.

## 8. Corrections

Claims in older docs (README, PRD, CLAUDE.md, an older PORTFOLIO_CONTEXT, or
the current case study on the site) that are now wrong, with the correct
value and source. "None." if none.

## 9. Publishing notes

What must not be published, described by category only (e.g. "internal
hostnames exist; do not name them"), and anything about status you couldn't
verify. "None." if none.

## 10. Screens

3 to 8 screens that best show the product, in the order the case study should
show them.

| # | Route or view | Device | Caption (EN) | Caption (ID) | Decision | Personal data |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | <route, URL or view name> | <desktop | mobile> | <what it shows, ≤ 12 words, no full stop> | <the same in Indonesian> | <number of the section 4 decision it proves, or -> | <none | demo | blurred | present> |

- Device: `mobile` only for phone-first products, captured at 390×844.
- Captions state what is on screen ("Permit catalogue filtered by sector"), not
  a judgement. A number only if section 5 has it.
- Decision: the decision's position in section 4 (first decision = 1).
- Personal data: `none` (no people's data on screen), `demo` (made-up data),
  `blurred` (real data, blurred before capture), `present` (real personal data
  visible: fix it before handing over).
```

## Capture (optional, when the app runs locally with demo data)

If you can run this app locally with demo or seed data, capture the section 10
rows. Desktop at 1280×800 CSS pixels and device scale factor 2 (a 2560×1600
PNG); mobile at 390×844, scale 2 (780×1688). No browser chrome, cursor, dev
tools or cookie banner. Name each file `NN-what-it-shows.png` (NN = the row
number, two digits) and write it to
`/Users/andifathulmukminin/Documents/Project/afmstudio/content/projects/<slug>/_incoming/`.
With Playwright:

```js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3000/<route>');
  await p.screenshot({ path: '<afmstudio>/content/projects/<slug>/_incoming/01-<what-it-shows>.png' });
  await b.close();
})();
```

Never capture real people's data. If the only running copy has real data,
skip this step and say so in your reply.

When you're done, reply with: the slug, the path you copied the file to,
which screens you captured (or why not), and any questions from section 9
that I need to answer.

=====
````

### 16.2 `scripts/check-context.mjs`

Edits, each anchored on the existing code:

- Header comment: replace `Validates PORTFOLIO_CONTEXT.md files against schema portfolio-context/v2` with `Validates PORTFOLIO_CONTEXT.md files against schema portfolio-context/v3 (v2 still accepted)`.
- Replace `const SCHEMA = 'portfolio-context/v2';` with:

```js
const SCHEMAS = ['portfolio-context/v2', 'portfolio-context/v3'];
const TOPIC_KEYS = JSON.parse(readFileSync(join(ROOT, 'content/taxonomy.json'), 'utf8')).topics.map((t) => t.key);
const DEVICES = ['desktop', 'mobile'];
const PERSONAL = ['none', 'demo', 'blurred', 'present'];
```

- Replace

```js
  if (fm.schema !== SCHEMA) {
    errors.push(`schema is "${fm.schema ?? 'missing'}", expected "${SCHEMA}" (older contexts need re-export)`);
    return { errors, warnings, data: fm };
  }
```

with

```js
  if (!SCHEMAS.includes(fm.schema)) {
    errors.push(`schema is "${fm.schema ?? 'missing'}", expected ${SCHEMAS.join(' or ')} (older contexts need re-export)`);
    return { errors, warnings, data: fm };
  }
  const v3 = fm.schema === 'portfolio-context/v3';
  if (!v3) warnings.push('schema v2: no topics, repos or screens table; re-export with v3 when convenient');
```

- Replace

```js
  for (const key of ['liveUrl', 'stagingUrl', 'githubUrl']) {
    if (!url(fm[key])) errors.push(`frontmatter: ${key} must be a URL or null`);
  }
  if (['live', 'internal'].includes(fm.status) && !fm.liveUrl) errors.push(`frontmatter: status "${fm.status}" needs a liveUrl`);
```

with

```js
  for (const key of v3 ? ['liveUrl', 'stagingUrl'] : ['liveUrl', 'stagingUrl', 'githubUrl']) {
    if (!url(fm[key])) errors.push(`frontmatter: ${key} must be a URL or null`);
  }
  // v3: an internal tool (a bot) may have no URL at all.
  const needsUrl = v3 ? ['live'] : ['live', 'internal'];
  if (needsUrl.includes(fm.status) && !fm.liveUrl) errors.push(`frontmatter: status "${fm.status}" needs a liveUrl`);
  if (v3) {
    if (!Array.isArray(fm.topics)) errors.push('frontmatter: topics must be a list ([] for government)');
    else {
      for (const t of fm.topics) if (!TOPIC_KEYS.includes(t)) errors.push(`frontmatter: topic "${t}" is not one of ${TOPIC_KEYS.join(', ')}`);
      if (fm.topics.length > 2) errors.push('frontmatter: at most 2 topics');
      if (fm.track === 'lab' && fm.topics.length === 0) errors.push('frontmatter: a lab project needs 1–2 topics');
      if (fm.track === 'government' && fm.topics.length) warnings.push('frontmatter: government projects take topics: []');
    }
    if (!Array.isArray(fm.repos)) errors.push('frontmatter: repos must be a list ([] if none)');
    else {
      for (const r of fm.repos) {
        if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(r?.url ?? '')) errors.push(`frontmatter: repo url "${r?.url}" must be https://github.com/owner/name without .git`);
        if (typeof r?.public !== 'boolean') errors.push(`frontmatter: repo ${r?.url}: public must be true or false`);
        if (fm.repos.length > 1 && !r?.label) errors.push(`frontmatter: repo ${r?.url}: label is required when there is more than one repo`);
      }
    }
  }
```

- After the line `if (decisions < 3 || decisions > 6) errors.push(…);` add:

```js
  if (v3) {
    const screenRows = section('10. Screens')
      .split('\n')
      .filter((l) => /^\|/.test(l.trim()) && !/^\|\s*-/.test(l.trim()) && !/^\|\s*#\s*\|/.test(l.trim()))
      .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    if (screenRows.length < 3 || screenRows.length > 8) errors.push(`section 10 has ${screenRows.length} screen rows (need 3–8)`);
    screenRows.forEach((cells, i) => {
      const n = i + 1;
      if (cells.length < 7) return errors.push(`section 10 row ${n} needs 7 columns`);
      const [, route, device, capEn, capId, decision, personal] = cells;
      if (!route) errors.push(`section 10 row ${n}: route or view is empty`);
      if (!DEVICES.includes(device)) errors.push(`section 10 row ${n}: device "${device}" is not desktop or mobile`);
      for (const [lang, cap] of [['EN', capEn], ['ID', capId]]) {
        if (!cap) errors.push(`section 10 row ${n}: caption (${lang}) is empty`);
        else if (cap.split(/\s+/).length > 12) warnings.push(`section 10 row ${n}: caption (${lang}) is over 12 words`);
      }
      if (decision !== '-' && !(Number.isInteger(Number(decision)) && Number(decision) >= 1 && Number(decision) <= decisions)) {
        errors.push(`section 10 row ${n}: decision "${decision}" must be "-" or 1–${decisions}`);
      }
      if (!PERSONAL.includes(personal)) errors.push(`section 10 row ${n}: personal data "${personal}" is not one of ${PERSONAL.join(' | ')}`);
      if (personal === 'present') errors.push(`section 10 row ${n} shows personal data: capture it with demo data or blur it first (hard rule 6)`);
    });
  }
```

- In `--pending`, replace `if (fm.schema !== SCHEMA) continue;` with `if (!SCHEMAS.includes(fm.schema)) continue;`.

### 16.3 `scripts/check-intake.mjs`

- In the header list, after the line for check 8, add:

```js
 *  9. repo      meta.source.repo equals the fact sheet's repo
 *  (1 also covers screen captions in both languages)
```

- Replace

```js
const claimText = [
  visible(en),
  meta.tagline,
  meta.glance?.for,
  meta.glance?.result,
  ...(meta.metrics ?? []).flatMap((m) => [m.value, m.label]),
].join('\n');
```

with

```js
const claimText = [
  visible(en),
  meta.tagline,
  meta.glance?.for,
  meta.glance?.result,
  ...(meta.metrics ?? []).flatMap((m) => [m.value, m.label]),
  ...(meta.media?.screens ?? []).flatMap((s) => [s.caption?.en, s.caption?.id, s.alt?.en, s.alt?.id]),
].filter(Boolean).join('\n');
```

- Replace

```js
  [fm.liveUrl, fm.stagingUrl, fm.githubUrl, meta.liveUrl, ...(Array.isArray(meta.githubUrl) ? meta.githubUrl : [meta.githubUrl])]
```

with

```js
  [
    fm.liveUrl,
    fm.stagingUrl,
    fm.githubUrl,
    ...(fm.repos ?? []).map((r) => r?.url),
    meta.liveUrl,
    meta.stagingUrl,
    ...(meta.repos ?? []).map((r) => r.url),
  ]
```

- Directly before the `// ---- 7. stack consistency (warning)` comment, add:

```js
// ---- 9. repo marker -----------------------------------------------------------

if (fm.repo && meta.source?.repo !== fm.repo) {
  errors.push(`meta.source.repo is "${meta.source?.repo}", fact sheet repo is "${fm.repo}"`);
}
```

### 16.4 `.claude/skills/portfolio-intake/SKILL.md`

- Frontmatter `description`: replace `(schema portfolio-context/v2)` with `(schema portfolio-context/v3; v2 accepted)` and `— meta.json, en.mdx and id.mdx —` with `— meta.json, en.mdx, id.mdx and its screens —`.
- Replace the sentence `Your output is three
files in the same folder: \`meta.json\`, \`en.mdx\`, \`id.mdx\`. Nothing else changes.` (it wraps across two lines) with:

```markdown
Your output is `meta.json`, `en.mdx` and `id.mdx` in that folder, the
project's images under `public/images/projects/<slug>/` plus
`content/projects/<slug>/og-hero.jpg` (all made by `npm run media`), and, for a
new government system only, one line appended to `content/showcase.json`.
Nothing else changes.
```

- In Step 2, after item 4, add:

```markdown
5. `content/showcase.json` — where government work and the selected list stand.
6. `ls content/projects/<slug>/_incoming/` — the owner's raw captures, icon and
   clip, if any. Never commit this folder (it is git-ignored).
```

- In Step 4, replace `Keep \`order\`, \`featured\`, \`heroImage\` and
  extra \`categoryTags\` unless the user asked otherwise.` with `Keep \`media.hero\`, \`media.focus\`, \`media.privacyReviewed\`, \`statusNote\`, \`topics\` and extra \`categoryTags\` unless the user asked otherwise.`
- Replace everything from the line `## Step 6 — meta.json mapping` down to (not including) `### Status words — use exactly these ideas, nothing stronger` with:

```markdown
## Step 6 — meta.json mapping (manifest v2)

| Field | Rule |
| --- | --- |
| `manifest` | `2` |
| `slug` | frontmatter `slug` (must equal the folder name) |
| `title` | fact sheet `title` |
| `track` | fact sheet `track`. STOP if it differs from the existing manifest. |
| `problemShape` | fact sheet |
| `topics` | v3: fact sheet `topics`. v2: propose one key from `content/taxonomy.json` by subject and say so in the report. Government: `[]`. Update: keep the existing value. |
| `tagline` | VOICE.md tagline formula, ≤ 18 words, no em-dash, no final full stop, no stack names. From section 1. Update: keep the old one unless it's contradicted. |
| `glance.for` | who uses it, ≤ 12 words, from section 2 |
| `glance.result` | the outcome as a fragment, ≤ 14 words, starting with the status word itself, never with "Is"/"It is": "Live at aksara.ikn.go.id, built solo since July 2026", "Internal to OIKN; login required". No codebase counts, no usage numbers without a people row. |
| `skills` | 3–4 recruiter-searchable skills from sections 4 and 7. Not library names. Update: keep unless wrong. |
| `categoryTags` | search keywords only. New lab: `["Personal Project", "Web App"]`. New government: `["Government", "Web App"]`. Keep extra tags. |
| `techStack` | fact sheet, same order, with names from `content/stack.json` `aliases` resolved (write "D3", never "D3.js") |
| `role` | fact sheet `role`, Title Case ("Solo Developer") |
| `team` | `solo` → `1`; `team of N` → `N` |
| `dates` | `start` and `end` exactly as the fact sheet's `timeframe` (`YYYY-MM-DD` or `"ongoing"`); `launched` = frontmatter `launched` (date or `null`) |
| `release` | frontmatter `status`, except: `live` with `access: internal` → `internal`; `live` with `access: registration` → `registration` |
| `statusNote` | leave as it is; never invent one. New projects: omit unless the owner gives one. |
| `access` | fact sheet |
| `liveUrl` | `live`/`internal` → `liveUrl` (may be `null` for an internal tool); otherwise `null` |
| `stagingUrl` | fact sheet `stagingUrl` (or `null`) |
| `repos` | v3: fact sheet `repos` as `[{ "url", "label": { "en", "id" }, "public" }]` (`label` only when 2+; "Backend"/"Frontend" read the same in both languages). v2: `githubUrl` → `[{ "url": <without .git>, "public": true }]`; `null` → `[]`. |
| `domain` | government only: what the system is, ≤ 4 words, `{en, id}`, from section 1 ("Permit engine" / "Mesin perizinan"). Update: keep. |
| `problem` | government only: the problem in one sentence, ≤ 24 words, `{en, id}`, from section 2; numbers only from the ledger. Update: keep unless contradicted. |
| `headline` | index of the metric a user would feel most (default `0`), or `"result"` when no metric fits and `glance.result` should be shown instead. Update: keep. |
| `outcome` | index of the "In numbers" metric; omit when it equals `headline`. Update: keep. |
| `metrics` | Step 5 |
| `media` | Step 6a |
| `id` | Indonesian `tagline`, `glance`, `skills`, `metrics` (same count, same values; values may use Indonesian number formatting) |
| `source` | `{ "schema": <frontmatter schema>, "generated": <frontmatter generated>, "repo": <frontmatter repo> }` |

Key order: `manifest, slug, title, track, problemShape, topics, tagline,
glance, skills, categoryTags, techStack, role, team, dates, release,
statusNote, access, liveUrl, stagingUrl, repos, domain, problem, headline,
outcome, surfaces, metrics, media, id, source`.
Two-space indent, UTF-8 (no `\u` escapes), trailing newline. Never write
`order`, `featured`, `heroImage`, `status`, `liveIsStaging`, `githubUrl` or
`timeframe`: they are v1 fields and the content check rejects them.

## Step 6a — Media and captions

1. If `_incoming/` has files, run `npm run media -- <slug>`. It converts the
   PNGs into `screens/*.webp`, makes every thumb and `og-hero.jpg`, converts
   the icon and the clip, and adds `file`, `device`, `width`, `height` to
   `media.screens` with empty captions. With no `_incoming/` and existing
   screens, skip to step 3.
2. Open every new file in `public/images/projects/<slug>/screens/` with the
   Read tool. If any shows a person's name (other than the owner's), an
   NIP/NIK, a phone number, an email, a face, or someone else's messages:
   STOP. List the files and ask the owner for demo-data or blurred captures.
   Never crop, blur or edit a screenshot yourself.
3. Write `caption {en, id}` for every screen: from section 10's caption columns
   (v3), or from what the screen visibly shows plus section 10's line (v2).
   ≤ 12 words, no final full stop, states what is on screen. A number only if
   it is in the ledger. Add `alt {en, id}` only when the caption isn't enough
   to describe the image.
4. Set `decision` from section 10's Decision column, as the position of the
   matching `###` under `## What I built` (keep the same order in en.mdx and
   id.mdx). Set `data`: `none` → `"real"`, `demo` → `"demo"`, `blurred` →
   `"blurred"`.
5. `media.hero`: keep the existing one. For a new project the media script
   picks the first desktop screen; if another screen shows the product
   better, set it and run `npm run media -- <slug> --derive`. Say which in
   the report.
6. Never set `media.privacyReviewed`. For a government or non-public project
   with screens, tell the owner the build fails until they look at every
   screen and set it to that day's date.
7. A new government system: append its slug to `work` in
   `content/showcase.json` and say so in the report. Never edit `selected` or
   `hero`, and never reorder `work`, unless the owner asks.
```

- In Step 9, replace item `3. \`node scripts/check-assets.mjs\`` with:

```markdown
3. `node scripts/check-assets.mjs && npm run check:content -- <slug>` — image
   budgets, captions in both languages, thumbs, decisions, the privacy gate.
```

- In Step 10, replace

```
git add content/projects/<slug>/meta.json content/projects/<slug>/en.mdx content/projects/<slug>/id.mdx
```

with

```
git add content/projects/<slug>/meta.json content/projects/<slug>/en.mdx content/projects/<slug>/id.mdx \
        content/projects/<slug>/og-hero.jpg public/images/projects/<slug>/
git add content/showcase.json   # only if Step 6a appended a government slug
```

and replace the line `One project per commit, only its three files:` with `One project per commit, only its own files:`.

- In "Never", add these bullets:

```markdown
- Set `media.privacyReviewed`, or publish a screen with someone else's
  personal data on it.
- Edit `showcase.selected` or `showcase.hero`, or reorder `showcase.work`,
  without the owner asking.
- Commit `_incoming/` or anything in it.
- Write v1 fields (`order`, `featured`, `heroImage`, `status`, `githubUrl`,
  `liveIsStaging`, `timeframe`).
```

### 16.5 `docs/portfolio-intake/README.md`

- In the table, replace the `EXPORT_PROMPT.md` row's text `Also the spec of schema \`portfolio-context/v2\`.` with `Also the spec of schema \`portfolio-context/v3\` (v2 still validates).`, and the `EXAMPLE.md` row's `A valid v2 context` with `A valid v2 context (v3 adds topics, repos and the screens table)`.
- Add rows:

```markdown
| `template/` | A v2 `meta.json` and VOICE.md-shaped `en.mdx`/`id.mdx` skeleton for a new project. |
| `../../scripts/media.mjs` | `npm run media -- <slug>`: turns `_incoming/` captures into screens, thumbs, icon, clip and `og-hero.jpg`. Local only. |
| `../../scripts/check-content.mjs` | Runs before every build: manifest v2 values, captions, thumbs, repos, topics, privacy sign-off, `showcase.json`. |
```

- Append this section at the end of the file:

```markdown
## What the owner hands over for a new project

See `docs/redesign/OWNER-INPUTS.md`, part B. In short: `PORTFOLIO_CONTEXT.md`
(v3, passing `npm run check:context -- <slug>`), 4–8 desktop PNGs at 2560×1600
and, for phone-first products, 2–4 mobile PNGs at 780×1688, named
`NN-what-it-shows.png`, in `content/projects/<slug>/_incoming/`; optionally an
icon (≥ 256 px) and a 6–10 s clip. Then `/portfolio-intake <slug>`.

## Asset sizes

| File | Size | Budget |
| --- | --- | --- |
| `icon.webp` | 128×128 | 12 KB |
| `thumb.webp` / `thumb-sm.webp` / `thumb-lg.webp` | 800×450 / 240×135 / 960×540 | 48 / 12 / 60 KB |
| `screens/<name>.webp` | desktop ≤ 1600 wide; mobile 780×≤ 1800 | 180 / 120 KB |
| `screens/<name>.thumb.webp` | 800×450 / 360×780 | 48 / 30 KB |
| `preview.mp4` + `preview.poster.webp` | 960×540, ≤ 10 s, no audio | 800 / 60 KB |
| `content/projects/<slug>/og-hero.jpg` | 960×540 | 90 KB |

`scripts/check-assets.mjs` fails the build on any of these.
```

**Acceptance.**

- `npm run check:context -- pola-hujan` still passes (v2, with one "re-export" warning).
- Write a throwaway v3 context to `/tmp/ctx-v3.md` (copy `docs/portfolio-intake/EXAMPLE.md`, change `schema` to v3, add `topics: [indonesia]`, replace `githubUrl` with a `repos:` list, and replace section 10 with a 3-row table), then `node scripts/check-context.mjs --file /tmp/ctx-v3.md` passes; change one row's personal data to `present` and it fails with "hard rule 6".
- `node scripts/check-intake.mjs pola-hujan --base HEAD` runs without a crash (it may report the missing `source.repo`; that's expected until the next intake).
- `grep -n "githubUrl\|heroImage\|order\b\|featured" .claude/skills/portfolio-intake/SKILL.md` shows only the "Never write" list.

**Commit 6:** `feat(intake): portfolio-context v3 with screens, topics and repos`

## Task 17 — Remove the v1 paths

**What.** Every manifest on disk is v2, so the in-memory adapter's v1 branch, the legacy media resolution and the codemod go.

**Where.** `lib/manifest.ts`, `lib/content.ts`, `scripts/check-assets.mjs`; delete `scripts/migrate-v2.mjs`.

**How.**

1. `git rm scripts/migrate-v2.mjs`.
2. In `lib/manifest.ts`, delete everything from the comment line `// v1 → v2, in memory. Deleted in commit 7 …` down to (not including) `function fail(`, i.e. `ManifestV1`, `LegacyMedia`, `MONTHS`, `parseTimeframe`, `releaseFromV1`, `reposFromV1`. Then in `normalizeManifest`:
   - change its return type to `{ manifest: ManifestV2; legacy: null }`;
   - replace everything after the closing `}` of the `if (r.manifest === 2) { … }` block (the `const v1 = …` part through the final `return`) with `fail(slug, 'not manifest v2 ("manifest": 2 is missing)');`.
3. In `lib/content.ts`:
   - remove `type LegacyMedia,` from the import, and change `readManifest`'s return type to `{ manifest: ManifestV2; legacy: null } | null`;
   - in `resolveGallery`, delete the `legacy` parameter and the whole `if (legacy) { … }` block; update its call to `resolveGallery(m, l)`;
   - in `resolveProject`, replace

```ts
    const hero = legacy
      ? legacy.heroImage
      : m.media.hero
        ? `/images/projects/${slug}/screens/${m.media.hero}`
        : null;
```

     with

```ts
    const hero = m.media.hero ? `/images/projects/${slug}/screens/${m.media.hero}` : null;
```

     and replace `hero && !legacy ?` with `hero ?` in the three `thumb*` lines; change `const { manifest: m, legacy } = read;` to `const { manifest: m } = read;`.
4. In `scripts/check-assets.mjs`, replace `if (kind === 'legacy') warnings.push(\`${rel}: ${b.what}\`);` with `if (kind === 'legacy') problems.push(\`${rel}\n    a ${b.what}: move it into screens/ with npm run media\`);`.

**Acceptance.**

- `grep -rn "legacy\|ManifestV1\|parseTimeframe\|heroImage\|liveIsStaging\|githubUrl" lib app components` prints nothing.
- `npx tsc --noEmit --incremental false`, `npm run lint` and `npm run build` pass.
- Writing `"manifest": 1` into any `meta.json` makes `npm run build` fail with a clear message (revert afterwards).

**Commit 7:** `refactor(content): drop the v1 manifest adapter and the codemod`

---

## Done when

- [ ] All 57 manifests are v2 and match Reference C (track, release, notes, dates, repos, topics, government fields, hero, screen counts).
- [ ] `content/showcase.json` drives /work order, About's selected work, the CV's lab list, lab shelf order and the home collage; `order`, `featured`, `FEATURED_ORDER` no longer exist anywhere.
- [ ] One `statusOf()` decides every label, glyph and count. Home says 47 live; Lantara says Staging; eKiosk, E-Monev and Daily Taqwa say Login required; Dashboard SAKTI, Montara, Edutara, Quranlytics, Sanad and WA Daily Scrum Bot show their status notes in EN and ID.
- [ ] Stack counts are canonical: About lists D3 once (7 projects) and Web Workers once (9).
- [ ] Montara, Edutara and WA Daily Scrum Bot show `PrivateCover` on cards, rows and the case-study hero, with "Ask for a walkthrough" on the case study; both `cover.svg` files are gone.
- [ ] Cards, rows and list views load `thumb*.webp`; `/en/lab/` image transfer after a full scroll is about 1 MB (was 2.9 MB); at most 30 RSC prefetches on a full `/en/lab/` scroll.
- [ ] `out/og/<slug>-en.png` and `-id.png` exist (114 files) and every case study's `og:image` points at its own.
- [ ] `out/<locale>/search-index.json` exists; no page HTML carries the palette index.
- [ ] `prebuild` runs `check-assets`, `check-content`, `voice-lint`; all pass; deliberately broken inputs fail them.
- [ ] Intake v3: EXPORT_PROMPT, check-context, check-intake, SKILL.md and README updated; v2 contexts still validate.
- [ ] `_placeholder` lives at `docs/portfolio-intake/template/` as a v2 template.
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass; EN/ID message keys in parity.

## Commits

On `redesign/02-content-model`, in this order:

```
refactor(content): manifest v2 types, one status vocabulary and card DTOs
refactor(content): migrate all manifests to v2 and screens/ (codemod)
feat(media): generated thumbs and share inputs, with budgets the build enforces
feat(share): per-project share images and a static search index
feat(content): a content gate in prebuild and an allow-list for project folders
feat(intake): portfolio-context v3 with screens, topics and repos
refactor(content): drop the v1 manifest adapter and the codemod
```

End each message with the attribution lines your session requires. Open one PR; the owner merges. In the PR description list: the status-count change (51 → 47 live) and the new status notes; Daily Taqwa now first on /work; the thdoikn repo links hidden until confirmed public; the CV lab-list change (cubiq out, anatomi-rupiah in); the government `domain`/`problem` drafts for the owner to approve; and that captions are seeded from file names until the case-study pass.

## Hand-off notes

- **What later phases read** (names match DESIGN-SPEC §5 and §9): `getTrackProjects('government')` (register and /work order), `getShowcase().homePreview`, `getProjectSummaries(locale)` and `toCardDTO(p, locale)` (the only data client components get), `statusOf(p, locale)` → `{key, bucket, glyph, label, word, note, live, url, urlKind}` (render `label`; there is no `labelKey` and no `work.status_*`) and `getPortfolioStats('government').buckets` (register summary: live, registration, internal, staging, waiting), `metricOf(p, p.headline)` / `metricOf(p, p.outcome)` (register number, "In numbers"), `project.domain`, `project.problem`, `project.surfaces`, `project.statusNote`, `project.timeframe`, `dates.launched` (only then "Live since"), `TOPICS`/`topicLabel`/`topicBlurb`/`SHAPE_DESC` from `lib/topics.ts` (lab shelves, home lab map), `getSelectedProjects()` and `selectedRank()` ("Start here"), `thumb`/`thumbSm`/`thumbLg` (cards, register thumbs, preview pane, dossier), `gallery[].preview` (exhibit crop), `gallery[].decision` and `gallery[].detail` (detail plates), `previewSrc`/`poster` (optional clips), and `PrivateCover` (sizes `lg`/`md`/`mono`; pass `walkthrough` only where it isn't inside a link). The exact shapes (`CardDTO` with `status`, `statusNote`, `coverFact`, `timeframe`, `dateKey`, `thumbLg`; `PrivateCoverProps`; the manifest fields `translation` and `outcomeIsReal`, whose values later phases write) are frozen in `docs/redesign/CONTRACTS.md` §3.
- **Use `HoverPrefetchLink`** for every new card grid, register row, map link and dossier link. Keep the plain `Link` for the header nav.
- **Never import `lib/content.ts` into a `'use client'` file** except for types. `PrivateCover` reads the `cover` namespace, which is now in `CLIENT_NAMESPACES`; later phases only append to the array (05 adds `lab`; see `CONTRACTS.md` §5).
- **Status words** exist twice on purpose: `STATUS_LABELS` in `lib/project.ts` (pure `statusOf`) and `messages/*/status` (next-intl). Change both; `check-content` fails the build if they differ.
- **Captions:** all 371 screens carry their old file name as both EN and ID caption (check-content counts them). The case-study phase, or each project's next intake, writes real captions and the `decision`, `preview` and `detail` crops.
- **Privacy sign-off:** when the owner returns OWNER-INPUTS A3, set `media.privacyReviewed` to the date given for each of the 8 government projects and delete those slugs from `PRIVACY_PENDING` in `scripts/check-content.mjs`. Once the set is empty, every project with sensitive screens is enforced.
- **Owner inputs that change data, not code:** thdoikn repo visibility (flip `public` to `true` per repo); icons for the 7 OIKN-emblem systems (`_incoming/icon.svg|png`, then `npm run media -- <slug>`; until then the shared emblem stays and check-content warns); demo-data screens for Montara/Edutara (`_incoming/` + `npm run media` + captions + `privacyReviewed`); preview clips (`_incoming/preview.mov`); the wa-scrum-bot track (to move it: `track: "government"`, `topics: []`, add `domain`/`problem`, append to `showcase.work`); approval or edits of the government `domain`/`problem` drafts.
- **Share images** use next/og's bundled sans. A later phase may add a Newsreader TTF (TTF/OTF/WOFF only, never WOFF2) via the `fonts` option, and the `home-en.png`/`home-id.png` cards in the same route (its `GET` must handle them before the project lookup).
- **Not done here:** `public/og.png` still hard-codes counts; `content/profile.json` (career, availability, time zone) belongs to the phase that builds the career record and contact page.
