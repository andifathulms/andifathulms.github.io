# Phase 5 — /work as a list and dossier, /lab as topic shelves

**Goal.** Replace the alternating feature rows on `/work` (5,902 px) with a ruled list of the ten government systems and a sticky dossier beside it that shows the hovered or focused system (≈ 2,000 px), and replace the one-grid lab gallery with "Start here", a one-line toolbar, five topic shelves and a list view for search (DESIGN-SPEC §5.8–5.10, §6.2, §6.3). Old `/lab` links keep working: the URL still holds the state, and every parameter the current `WorkGallery` writes is read or safely ignored.

- **Depends on:** `04-home` (merged; it brings `lib/use-swap.ts`, `SwapScope`, `MorphName`, `ExhibitPicture`, `lib/register.ts` (`exhibitOf`, `ExhibitImage`), `GovRegister` (`NARROW`), `PreviewPane` (`WIDE`) and the `home.register.*` keys), and through it `00`–`03`. From `02`: `statusOf`, `metricOf`, `CardDTO` (with `status`, `statusNote`, `coverFact`, `dateKey`, `timeframe`), `Project.domain`/`problem`, `PrivateCover`, `HoverPrefetchLink`, `lib/topics.ts`, `getPortfolioStats`, and the `cover.*`, `status.*` and `case_study.walkthrough*` keys. From `03`: `StatusMark`. From `01`: the `components/ui/*` primitives, including `PlateFrame`.
- **Contracts:** `docs/redesign/CONTRACTS.md` is frozen and wins over this file and DESIGN-SPEC on every shared name, prop and key. Every primitive is a **named** import (`import { Button } from '@/components/ui/Button'`); plates that wrap children are `PlateFrame`; covers are `PrivateCover project={dto}`; a status shows `status.label`; StatusMark is called `<StatusMark status={s.key} label={s.label} />`. There is no `lib/status.ts`, no `ProjectCover`, no `labelKey` and no `work.status_*` / `work.cover_*` key.
- **Branch:** `redesign/05-work-and-lab`
- **Files touched:**
  - new: `components/Dossier.tsx`, `components/WorkIndex.tsx`, `components/LabCard.tsx`, `components/LabBrowser.tsx`
  - rewritten: `app/[locale]/work/page.tsx`, `app/[locale]/lab/page.tsx`
  - edited: `app/[locale]/layout.tsx` (one word in `CLIENT_NAMESPACES`), `messages/en.json`, `messages/id.json`, `app/globals.css`
  - deleted: `components/WorkGallery.tsx`, `components/ProjectCard.tsx`, `components/CardPreview.tsx`, `components/StatusPill.tsx`, `components/FlagshipRow.tsx`
- **Size:** M–L (1.5–2 days). Three commits.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` and this file to the end. Then `docs/redesign/DESIGN-SPEC.md` §2.8 (plates), §5.8–5.10, §6.2, §6.3, §7.2 (`reflow`, `mark`), §7.3, §7.4, §10, and `docs/redesign/04-home.md` Tasks 3 and 4 (the shared helpers this phase reuses: `exhibitOf`, `ExhibitPicture`, `useSwap`, `SwapScope`, `MorphName`). The primitives' API is CONTRACTS §2, not 04.
2. Read the code you replace: `app/[locale]/work/page.tsx`, `app/[locale]/lab/page.tsx`, `components/WorkGallery.tsx` (its URL handling and cross-axis counts), `components/ProjectCard.tsx`. And the code you build on: `docs/redesign/CONTRACTS.md` (all of it), `lib/use-swap.ts`, `lib/register.ts`, `components/ExhibitPicture.tsx`, `components/GovRegister.tsx`, `components/PreviewPane.tsx`, `lib/topics.ts`, `lib/project.ts` (`CardDTO`, `statusOf`, `metricOf`), `components/PrivateCover.tsx`, `components/StatusMark.tsx`, `components/HoverPrefetchLink.tsx`, `components/ui/*`.
3. Read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` (type-keyed `enter`/`exit`/`update` maps, `default="none"`) and `…/01-app/02-guides/prefetching.md`.
4. Optional visual reference (outside the repo): `/private/tmp/claude-501/s/529416387435/scratchpad/wf2/final/mock/work.html`, `lab.html`, `kertas.css` and `…/final/shots/work-desktop-fold.png`, `lab-desktop-fold.png`.
5. `git switch main && git pull && git switch -c redesign/05-work-and-lab`.
6. Baseline (all must pass; save the output):

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

7. Confirm phases 02–04 are in. Each command must print what is listed; if one doesn't, stop and ask in the PR description:
   - `ls lib/use-swap.ts components/SwapScope.tsx components/MorphName.tsx components/ExhibitPicture.tsx lib/register.ts components/StatusMark.tsx components/PrivateCover.tsx components/HoverPrefetchLink.tsx components/ui/PlateFrame.tsx lib/topics.ts` lists ten files.
   - `ls lib/status.ts components/ProjectCover.tsx 2>&1 | grep -c "No such file"` prints `2` (neither exists; never create them).
   - `grep -n "dateKey\|statusNote\|coverFact\|status: ProjectStatus" lib/project.ts` shows all four inside `CardDTO`.
   - `grep -n "export function exhibitOf\|export interface ExhibitImage" lib/register.ts` prints two lines, and `grep -n "export default function ExhibitPicture" -A4 components/ExhibitPicture.tsx` shows the props `image`, `alt`, `priority` (this file calls it as `<ExhibitPicture image={…} alt={…} priority={…} />`).
   - `grep -n "export const NARROW" components/GovRegister.tsx` and `grep -n "export const WIDE" components/PreviewPane.tsx` print one line each.
   - `grep -c '"part_waiting"' messages/en.json messages/id.json` prints `1` for each file (04's `home.register.*` keys).
   - `grep -n "export default function StatusMark" -A3 components/StatusMark.tsx` shows `status`, `label`, `tone`, `className` (03's signature).

**Rules that bite here:** `LabBrowser` is a client component: it imports only types from `lib/content.ts`, reads only namespaces in `CLIENT_NAMESPACES` (this phase adds `lab`), and never imports `simple-icons`, `StackIcon` or `SocialLinks`. React view transitions only run for updates inside `startTransition`; a plain `setState` commits without one. `useSearchParams` is not used (see Task 5), so no Suspense boundary is needed. Every grid and list link is a `HoverPrefetchLink` (acceptance: ≤ 30 RSC fetches for a full `/lab` scroll).

**URL compatibility.** `WorkGallery` writes `?filter= &q= &shape= &live= &view=`. `TechStackChips` and `StackUsageList` link to `/lab?filter=all&q=<tech>`. The new `LabBrowser` reads and writes:

| Parameter | Old meaning | New behaviour |
| --- | --- | --- |
| `q` | search | unchanged (AND of terms, substring, over `CardDTO.terms`) |
| `filter` | `independent` (default) / `government` / `all` | kept as a hidden scope: `all` adds the government systems to the results (stack links from About and case studies keep finding them), `government` shows only them. No toolbar control; a removable note says government systems are included |
| `shape` | comma list of problem shapes | read once: the first valid value becomes `type`; never written again |
| `type` | — | one problem shape (`workflow`, `data`, `explainer`, `tool`, `game`) |
| `topic` | — | one topic key from `lib/topics.ts`; "Show all N" on a shelf writes it |
| `sort` | — | `az`; absent = newest first |
| `view` | `grid` (default) / `list` | `list` is kept; `grid` and absent mean shelves |
| `live` | "Live only" | ignored and dropped on the next write (DESIGN-SPEC §5.10 drops the axis) |

---

## Task 1 — Messages and the `lab` client namespace

### 1.1 `app/[locale]/layout.tsx`

Append `'lab'` to the end of the `CLIENT_NAMESPACES` array. Don't rewrite the array: after 02 it already reads `['nav', 'a11y', 'work', 'case_study', 'palette', 'cover']`, and it becomes `[…, 'cover', 'lab']`. Add this line to the comment above it that lists the readers:

```ts
  //   lab         LabBrowser                  (/lab)
```

### 1.2 New top-level `"lab"` namespace

Add as a top-level object (after `"work"`) — EN:

```json
  "lab": {
    "start_here": "Start here",
    "start_note": "Three to open first",
    "topics_nav": "Topics",
    "topic_count": "{count} projects",
    "show_all": "Show all {count}",
    "show_all_topics": "Show all topics",
    "also_in_topic": "Also in this topic: {list}",
    "and_more": "and {count} more",
    "search_placeholder": "Search {count} projects by name, topic or stack",
    "topic": "Topic",
    "type": "Type",
    "sort": "Sort",
    "all": "All",
    "sort_newest": "Newest",
    "sort_az": "A–Z",
    "view_shelves": "Shelves",
    "filters": "Filters",
    "close": "Close",
    "show_results": "Show {count} projects",
    "clear_filters": "Clear filters",
    "col_topic": "Topic",
    "gov_shelf": "Government systems",
    "gov_included": "Government systems included",
    "gov_remove": "Show lab projects only",
    "gov_link_title": "Looking for the government systems?"
  },
```

ID:

```json
  "lab": {
    "start_here": "Mulai dari sini",
    "start_note": "Tiga untuk dibuka lebih dulu",
    "topics_nav": "Topik",
    "topic_count": "{count} proyek",
    "show_all": "Tampilkan semua {count}",
    "show_all_topics": "Tampilkan semua topik",
    "also_in_topic": "Juga di topik ini: {list}",
    "and_more": "dan {count} lainnya",
    "search_placeholder": "Cari {count} proyek berdasarkan nama, topik, atau stack",
    "topic": "Topik",
    "type": "Jenis",
    "sort": "Urutkan",
    "all": "Semua",
    "sort_newest": "Terbaru",
    "sort_az": "A–Z",
    "view_shelves": "Rak",
    "filters": "Filter",
    "close": "Tutup",
    "show_results": "Tampilkan {count} proyek",
    "clear_filters": "Hapus filter",
    "col_topic": "Topik",
    "gov_shelf": "Sistem pemerintahan",
    "gov_included": "Termasuk sistem pemerintahan",
    "gov_remove": "Tampilkan proyek lab saja",
    "gov_link_title": "Mencari sistem pemerintahan?"
  },
```

### 1.3 `"work"` additions

After `"results_count"` add — EN:

```json
    "dossier_hint": "Point at a system, or tab through the list, to see its dossier. Each name opens the full case study.",
    "in_numbers": "In numbers",
    "list_label": "All {count} government systems",
```

ID:

```json
    "dossier_hint": "Arahkan ke sebuah sistem, atau tekan Tab di daftar, untuk melihat ringkasannya. Setiap nama membuka studi kasus lengkapnya.",
    "in_numbers": "Dalam angka",
    "list_label": "Semua {count} sistem pemerintahan",
```

### 1.4 `"case_study"` addition

If `case_study.private_line` doesn't exist yet, add after `"access_registration_hint"` — EN:

```json
    "private_line": "The screens hold staff data, so this case study describes them instead. I can walk you through the system in an interview.",
```

ID:

```json
    "private_line": "Layarnya memuat data pegawai, jadi studi kasus ini menjelaskannya dengan kata-kata. Saya bisa memandu Anda melihat sistemnya saat wawancara.",
```

The walkthrough button uses phase 2's `case_study.walkthrough` ("Ask for a walkthrough" / "Minta penjelasan langsung") and `case_study.walkthrough_subject` ("Walkthrough: {title}" / "Penjelasan sistem: {title}"), so the case-study hero, `PrivateCover` and the dossier send the same email. There are no `work.cover_*` keys: don't add them. `grep -n '"walkthrough_subject"' messages/en.json messages/id.json` prints one line per file before you start.

**Acceptance.** Key parity prints `[] []` (command in `04-home.md` Task 2).

---

## Task 2 — `components/Dossier.tsx` and `components/WorkIndex.tsx`

**What.** DESIGN-SPEC §5.8. A 12-column grid: the list in cols 1–6, the dossier column in cols 7–12. The dossier column has **`contain: size`**, so the grid row takes its height from the list only, and each dossier inside it is `absolute inset-0 overflow-y-auto`: the dossier is exactly as tall as the list and scrolls with it (no dead block). One dossier per system; only the active one is visible; the swap is phase 4's `useSwap` (80 ms intent, immediate on focus, decode, fade the new layer only). Hidden dossiers are `hidden`, so they are out of the accessibility tree and the tab order; the visible one's buttons follow the list in the tab order. Below 1024 px the dossier column is `display:none` and the list rows are links with 96 px thumbnails.

### 2.1 `components/Dossier.tsx`

```tsx
import ExhibitPicture from './ExhibitPicture';
import MorphName from './MorphName';
import PrivateCover, { type PrivateCoverProps } from './PrivateCover';
import StatusMark from './StatusMark';
import { Button } from './ui/Button';
import { PlateFrame } from './ui/PlateFrame';
import { WIDE } from './PreviewPane';
import type { ExhibitImage } from '@/lib/register';
import type { MetricView, StatusKey } from '@/lib/project';

export interface DossierItem {
  slug: string;
  title: string;
  domain: string;
  problem: string | null;
  timeframe: string;
  glance: { for: string; result: string };
  /** metricOf(p, p.outcome ?? p.headline): a figure (value + label) or a sentence (text). */
  outcome: MetricView | null;
  /** statusOf(p, locale).key and .label. */
  status: { key: StatusKey; label: string };
  isPrivate: boolean;
  image: ExhibitImage | null;
  thumbSm: string | null;
  /** toCardDTO(p, locale): PrivateCover reads slug, title, track, icon, domain and coverFact. */
  cover: PrivateCoverProps['project'];
  /** mailto: with the subject "Walkthrough: <title>", private systems only. */
  walkthroughHref: string | null;
}

export interface DossierLabels {
  for: string;
  result: string;
  inNumbers: string;
  status: string;
  read: string;
  walkthrough: string;
  privateLine: string;
}

export default function Dossier({ item, visible, labels }: { item: DossierItem; visible: boolean; labels: DossierLabels }) {
  // A figure only: Aksara's outcome is the result sentence (`text`), so it shows no "In numbers".
  const numbers = !item.isPrivate && item.outcome?.value ? item.outcome : null;
  return (
    <article
      data-layer={item.slug}
      hidden={!visible}
      aria-labelledby={`d-${item.slug}`}
      className="absolute inset-0 overflow-y-auto bg-paper px-3.5 pb-1 pt-3.5 [scrollbar-width:thin]"
    >
      <MorphName name={`shot-${item.slug}`} media={WIDE}>
        <PlateFrame variant="exhibit">
          {item.image ? (
            <ExhibitPicture image={item.image} alt={item.image.alt} priority={visible} />
          ) : (
            <PrivateCover project={item.cover} size="md" fill instance="dossier" />
          )}
        </PlateFrame>
      </MorphName>
      <h2 id={`d-${item.slug}`} className="mt-6 font-heading text-h3 text-ink">
        {item.title}
      </h2>
      <p className="mt-1 text-small text-muted">{item.domain}</p>
      {item.problem && <p className="mt-3.5 text-pretty text-body text-prose">{item.problem}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-x-(--col-gap) gap-y-3 border-t border-line pt-3.5">
        <div>
          <dt className="text-label font-medium text-subtle">{labels.for}</dt>
          <dd className="mt-1 text-small text-ink">{item.glance.for}</dd>
        </div>
        <div>
          <dt className="text-label font-medium text-subtle">{labels.result}</dt>
          <dd className="mt-1 text-small text-ink">{item.glance.result}</dd>
        </div>
        {numbers && (
          <div>
            <dt className="text-label font-medium text-subtle">{labels.inNumbers}</dt>
            <dd className="mt-1 text-small text-ink">
              <span className="mr-1.5 font-heading text-[1.375rem] leading-[1.1] tabular-nums">{numbers.value}</span>
              {numbers.label}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-label font-medium text-subtle">{labels.status}</dt>
          <dd className="mt-1">
            <StatusMark status={item.status.key} label={item.status.label} />
          </dd>
        </div>
      </dl>
      {item.isPrivate && <p className="mt-3.5 text-small text-muted">{labels.privateLine}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button href={`/work/${item.slug}`} variant="primary">
          {labels.read}
        </Button>
        {item.walkthroughHref && (
          <Button href={item.walkthroughHref} variant="secondary">
            {labels.walkthrough}
          </Button>
        )}
      </div>
    </article>
  );
}
```

The visible dossier's "Read the case study" is the page's one filled button (the others are `display:none`). The walkthrough `Button` sits outside any link, so the cover gets no `walkthrough` prop here (it would be a second copy of the same link).

### 2.2 `components/WorkIndex.tsx` (server component; behaviour comes from `SwapScope`)

```tsx
import Image from 'next/image';
import Dossier, { type DossierItem, type DossierLabels } from './Dossier';
import HoverPrefetchLink from './HoverPrefetchLink';
import MorphName from './MorphName';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import SwapScope from './SwapScope';
import { PlateFrame } from './ui/PlateFrame';
import { NARROW } from './GovRegister';

export default function WorkIndex({
  items,
  listLabel,
  hint,
  labels,
}: {
  items: DossierItem[];
  listLabel: string;
  hint: string;
  labels: DossierLabels;
}) {
  const activeSlug = items[0]?.slug ?? '';
  return (
    <SwapScope className="mt-5 grid grid-cols-12 gap-x-(--col-gap)">
      <div className="col-span-12 self-start lg:col-span-6 lg:min-h-[32rem]">
        <ol aria-label={listLabel} className="border-t border-ink">
          {items.map((item) => (
            <li
              key={item.slug}
              data-preview={item.slug}
              data-active={item.slug === activeSlug ? '' : undefined}
              className="row-tick group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 border-b border-line py-4 [grid-template-areas:'thumb_sys'_'thumb_stat'] hover:bg-sunk focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink lg:min-h-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:px-3 lg:py-2.5 lg:[grid-template-areas:'sys_stat'] lg:focus-within:bg-sunk lg:data-[active]:bg-sunk"
            >
              <div aria-hidden="true" className="[grid-area:thumb] lg:hidden">
                <MorphName name={`shot-${item.slug}`} media={NARROW}>
                  <PlateFrame variant="thumb">
                    {item.thumbSm ? (
                      <Image src={item.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                    ) : (
                      <PrivateCover project={item.cover} size="mono" fill instance="row" />
                    )}
                  </PlateFrame>
                </MorphName>
              </div>
              <div className="[grid-area:sys]">
                <HoverPrefetchLink
                  href={`/work/${item.slug}`}
                  className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
                >
                  {item.title}
                </HoverPrefetchLink>
                <small className="mt-0.5 block text-label text-muted">{item.domain}</small>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 [grid-area:stat] lg:flex-col lg:items-end lg:gap-0.5">
                <StatusMark status={item.status.key} label={item.status.label} />
                <span className="text-label text-subtle">{item.timeframe}</span>
              </div>
            </li>
          ))}
        </ol>
        <p className="hidden px-3 pt-3 text-label text-subtle lg:block">{hint}</p>
      </div>
      <div className="relative col-span-6 col-start-7 hidden [contain:size] lg:block">
        {items.map((item) => (
          <Dossier key={item.slug} item={item} visible={item.slug === activeSlug} labels={labels} />
        ))}
      </div>
    </SwapScope>
  );
}
```

`lg:min-h-[32rem]` is the guard from DESIGN-SPEC §13: if the list ever has fewer than four rows, the dossier still has room. With ten rows the list is ≈ 690 px.

**Acceptance (after Task 3).** At 1440 × 900 the dossier column's height equals the list's (`getBoundingClientRect().height` of `.col-start-7` = that of the list column, ± 1 px); a long dossier scrolls inside its own box; no white block remains below the list.

---

## Task 3 — Rewrite `app/[locale]/work/page.tsx`

Replace the whole file:

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import WorkIndex from '@/components/WorkIndex';
import type { DossierItem } from '@/components/Dossier';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getPortfolioStats, getTrackProjects, toCardDTO } from '@/lib/content';
import { metricOf, statusOf } from '@/lib/project';
import { exhibitOf } from '@/lib/register';
import { CONTACT, routeMetadata } from '@/lib/site';

/** Sentence order of the register summary; the same order the home register uses. */
const BUCKETS = ['live', 'registration', 'internal', 'staging', 'waiting'] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work' });
  const count = getTrackProjects('government').length;
  return routeMetadata({
    locale,
    path: '/work',
    title: t('title'),
    description: t('subtitle', { count }),
  });
}

/**
 * The government track as a register: a ruled list, and beside it the dossier
 * of the system under the pointer or keyboard focus. Most of these systems sit
 * behind a login, so this page and the case studies are the public record.
 */
export default async function WorkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'work' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tc = await getTranslations({ locale, namespace: 'case_study' });

  const projects = getTrackProjects('government', locale);
  const labCount = getTrackProjects('lab').length;

  const items: DossierItem[] = projects.map((p) => {
    const status = statusOf(p, locale);
    const isPrivate = status.key === 'private';
    return {
      slug: p.slug,
      title: p.title,
      domain: p.domain ?? '',
      problem: p.problem,
      timeframe: p.timeframe,
      glance: p.glance,
      outcome: metricOf(p, p.outcome ?? p.headline),
      // label is the statusNote in this locale when there is one, else the status word.
      status: { key: status.key, label: status.label },
      isPrivate,
      image: exhibitOf(p),
      thumbSm: p.thumbSm ?? p.thumb,
      // PrivateCover shows the DTO's coverFact (outcome → headline metric with a value, else metrics[0]).
      cover: toCardDTO(p, locale),
      walkthroughHref: isPrivate
        ? `mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('walkthrough_subject', { title: p.title }))}`
        : null,
    };
  });

  // The home register's sentence, from the same counts (CONTRACTS §3.2) and the same keys.
  const { buckets } = getPortfolioStats('government');
  const parts = BUCKETS.filter((b) => buckets[b] > 0).map((b) => th(`register.part_${b}`, { count: buckets[b] }));
  const list = new Intl.ListFormat(locale === 'id' ? 'id' : 'en', { style: 'long', type: 'conjunction' }).format(parts);
  const summary = `${th('register.total', { count: projects.length })} ${list}.`;
  const preloadSrc = items[0]?.image?.src;

  return (
    <>
      {preloadSrc && <link rel="preload" as="image" href={preloadSrc} media="(min-width: 1024px)" fetchPriority="high" />}
      <Container as="section" aria-labelledby="work-h" className="pt-[clamp(2rem,1.2rem+3vw,3.5rem)]">
        <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-4">
          <h1 id="work-h" className="col-span-12 font-heading text-display text-ink min-[900px]:col-span-6">
            {t('title')}
          </h1>
          <p className="col-span-12 pb-1.5 text-pretty text-body text-prose min-[900px]:col-span-6">
            {t('subtitle', { count: projects.length })}
          </p>
        </div>
        <p className="mt-6 text-small text-muted">{summary}</p>

        <WorkIndex
          items={items}
          listLabel={t('list_label', { count: projects.length })}
          hint={t('dossier_hint')}
          labels={{
            for: tc('for'),
            result: tc('result'),
            inNumbers: t('in_numbers'),
            status: t('col_status'),
            read: th('flagship.read'),
            walkthrough: tc('walkthrough'),
            privateLine: tc('private_line'),
          }}
        />

        <div className="mt-(--section) flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
          <div>
            <h2 className="font-heading text-h3 text-ink">{t('lab_link_title')}</h2>
            <p className="mt-1 max-w-[30rem] text-small text-muted">{t('lab_subtitle', { count: labCount })}</p>
          </div>
          <Button href="/lab" variant="secondary">
            {t('lab_link')}
          </Button>
        </div>
      </Container>
    </>
  );
}
```

The compact back cover under the page is phase 3's footer. `text-display` switches to Newsreader 300 by itself (01's media query), so the h1 carries no weight class: never write `font-light`.

**Acceptance.**

- `/en/work/` at 1440: masthead h1 "Government systems" (weight 300), deck with "10 systems I built…", the summary sentence identical to the home register's ("10 systems: 2 live, 1 with open registration, 3 behind the OIKN login, 1 on staging, and 3 waiting to launch."; ID "10 sistem: 2 live, 1 dengan pendaftaran terbuka, 3 di balik login OIKN, 1 di staging, dan 3 menunggu peluncuran."), the list starting with Daily Taqwa (active: sunk ground, 2 px ink rule), the Daily Taqwa dossier (cropped portal, "Attendance at Masjid Negara", the problem sentence, For / Result / In numbers "~2,000 OIKN employees served" / Status "Login required", "Read the case study").
- Hover Montara: the dossier shows its `PrivateCover` (size `md`), no "In numbers", the private line, "Read the case study" and "Ask for a walkthrough" (`mailto:officialandifathul@gmail.com?subject=Walkthrough%3A%20Montara`).
- Aksara's dossier has no "In numbers" (its outcome is the result sentence).
- `/id/work/` is fully Indonesian ("Dalam angka", "Minta penjelasan langsung", subject "Penjelasan sistem: Montara").
- At 390 px: no dossier, rows with thumbnails, each row opens its case study. Page height at 1440 ≤ 2,400 px including the back cover.

---

## Task 4 — `components/LabCard.tsx`

**What.** DESIGN-SPEC §5.9. A 16:9 card plate (`thumb.webp` 800 × 450, `object-position: top left`; `PrivateCover` size `md` when there is no screen), the title (`text-h4`; `text-h3` in Start here) as a `HoverPrefetchLink` whose `::after` covers the card, the tagline, one fact (`metrics[0]`: value in 600 ink, label muted) and, only for exceptions (not live), a status line. No pill, year, type chip or "Live" label. Hover and focus: the `mark` (phase 1's `PlateFrame variant="card"` folio marks fade in and step 4 px inward) plus a title underline. Below 640 px: 120 px thumb on the left, title and fact on the right, tagline hidden, hairline between cards, marks hidden.

The outer `<ViewTransition>` re-lays the card out when filters change (`reflow` type only); the inner one carries `shot-<slug>` for the morph into the case study.

```tsx
import Image from 'next/image';
import { ViewTransition } from 'react';
import HoverPrefetchLink from './HoverPrefetchLink';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import { PlateFrame } from './ui/PlateFrame';
import type { CardDTO } from '@/lib/project';

/** View-transition classes for the lab re-layout; they apply only to transitions typed 'reflow'. */
export const REFLOW = {
  update: { reflow: 'reflow-move', default: 'none' },
  enter: { reflow: 'reflow-in', default: 'none' },
  exit: { reflow: 'reflow-out', default: 'none' },
} as const;

export default function LabCard({
  project: p,
  statusLabel,
  size = 'shelf',
}: {
  project: CardDTO;
  /** Only for exceptions (not live): p.status.label (the statusNote when there is one), else null. */
  statusLabel: string | null;
  size?: 'shelf' | 'start';
}) {
  return (
    <ViewTransition {...REFLOW} default="none">
      <article className="group relative flex flex-col has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink max-sm:grid max-sm:grid-cols-[7.5rem_minmax(0,1fr)] max-sm:content-start max-sm:gap-x-4 max-sm:border-b max-sm:border-line max-sm:py-4">
        <ViewTransition name={`shot-${p.slug}`} share="morph" default="none">
          <PlateFrame variant="card" hideMarksBelowSm className="max-sm:row-span-4">
            {p.thumb ? (
              <Image
                src={p.thumb}
                alt=""
                fill
                sizes="(min-width: 900px) 25vw, (min-width: 640px) 50vw, 120px"
                loading="lazy"
                className="object-cover object-left-top"
              />
            ) : (
              <PrivateCover project={p} size="md" fill instance={size} />
            )}
          </PlateFrame>
        </ViewTransition>
        <h3
          className={`mt-4 font-heading tracking-[-0.005em] text-ink max-sm:mt-0 max-sm:text-[1.1875rem] ${
            size === 'start' ? 'text-h3' : 'text-h4'
          }`}
        >
          <HoverPrefetchLink
            href={`/work/${p.slug}`}
            className="no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline group-focus-within:underline focus-visible:outline-none"
          >
            {p.title}
          </HoverPrefetchLink>
        </h3>
        <p className="mt-1.5 text-pretty text-small text-prose max-sm:hidden">{p.tagline}</p>
        {p.coverFact && (
          <p className="mt-2 text-label text-muted max-sm:mt-1">
            <b className="font-semibold text-ink">{p.coverFact.value}</b> {p.coverFact.label}
          </p>
        )}
        {statusLabel && <StatusMark status={p.status.key} label={statusLabel} className="mt-1.5" />}
      </article>
    </ViewTransition>
  );
}
```

The plate's alt is empty: the title link right under it names the card. The card's focus ring is drawn on the `article` (`has-[:focus-visible]`), so the stretched link can drop its own.

---

## Task 5 — `components/LabBrowser.tsx`

**What.** DESIGN-SPEC §5.10 and §6.3, replacing `WorkGallery`:

- **Start here** (3 lab cards from `showcase.selected`, `text-h3` titles; 3 columns from 900 px, 1 below). Shown when no topic/type filter and no government scope is set, in list view or with an empty search. The shelves below it skip these three, so every `shot-<slug>` name is unique.
- **Toolbar**, one line, sticky under the header (`bg-paper`, ink top rule, line bottom rule): search field (icon, input, `kbd /`; `/` focuses it), Topic ▾, Type ▾, Sort ▾ (Newest / A–Z), the Shelves | List segmented control, and the count. Topic and Type options show cross-axis counts (each axis counts against the others' current selection, as `WorkGallery` did) and are disabled at 0. Below 900 px: search and a **Filters** button that opens a bottom-sheet `<dialog>` holding the same controls and a "Show N projects" button.
  - Engineering choice made here: Topic, Type and Sort are native `<select>`s styled as the mock's buttons (label + value + chevron, 44 px, `field-sizing: content`). They give keyboard, screen-reader and phone behaviour for free; the open list is the platform's.
- **Shelves** (default view): one per topic in `lib/topics.ts` order, headed by the topic label, "{n} projects" and its description; 4 cards (showcase.selected first, then newest; Start-here cards skipped), then "Show all {n}" (secondary button) and "Also in this topic: a, b, c and N more". "Show all" sets `?topic=` and the shelf opens in place: the other shelves leave, this one shows every project, and the browser's scroll anchoring keeps the shelf under the pointer (a fallback scroll covers Safari). With any filter or search, shelves show every match grouped by topic (government systems, when the scope includes them, first under "Government systems"), and a topic filter adds a "Show all topics" button.
- **List view** (`?view=list`, and automatically when you start typing): a ruled list, `thumb-sm` 96 × 54, title + one-line tagline, topic, type, built, and the status only for exceptions. Below 768 px no table columns: topic · type · built on one line under the title.
- **Motion**: filter, sort, view and Show-all changes run in `startTransition` with the transition type `reflow` (cards move 320 ms, leave 160 ms, arrive 220 ms after 80 ms). **Typing never starts a view transition**: query updates are plain `setState`. The morph into a case study (`shot-<slug>`) stays on every card plate. List rows carry no `shot-` name (Start here can be visible above the list).
- **State and URL**: the component owns the state. On mount it reads `window.location.search` once (in a `requestAnimationFrame`, so the first client render matches the prerendered HTML and the lint rule `set-state-in-effect` is satisfied); afterwards every change is written back with `history.replaceState(null, '', …)`. It never subscribes to `useSearchParams`, so Next's router sync can't re-render it mid-typing, and no Suspense boundary is needed. The prerendered HTML is the unfiltered shelves view.
- **No results**: ink text with a search glyph (`work.no_results`, `work.no_results_hint`) over a 48 px folio strip at 6 %, and "Clear filters". No red.

```tsx
'use client';

import { addTransitionType, startTransition, useEffect, useMemo, useRef, useState, ViewTransition } from 'react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import HoverPrefetchLink from './HoverPrefetchLink';
import LabCard, { REFLOW } from './LabCard';
import PrivateCover from './PrivateCover';
import StatusMark from './StatusMark';
import TrackMark from './TrackMark';
import { Button } from './ui/Button';
import { PlateFrame } from './ui/PlateFrame';
import { PROBLEM_SHAPES, isProblemShape, type ProblemShape } from '@/lib/shapes';
import { TOPICS, isTopicKey, topicBlurb, topicLabel, type TopicKey } from '@/lib/topics';
import type { CardDTO } from '@/lib/project';

type View = 'shelves' | 'list';
type Sort = 'newest' | 'az';
type Scope = 'lab' | 'all' | 'government';

interface Filters {
  topic: TopicKey | null;
  type: ProblemShape | null;
  sort: Sort;
  view: View;
  scope: Scope;
}

const DEFAULTS: Filters = { topic: null, type: null, sort: 'newest', view: 'shelves', scope: 'lab' };
const SHELF_SIZE = 4;

/** Reads today's and yesterday's /lab URLs (see the compatibility table in 05-work-and-lab.md). */
function parse(search: string): { filters: Filters; query: string; explicitView: boolean } {
  const p = new URLSearchParams(search);
  const topic = p.get('topic');
  const type = p.get('type') ?? (p.get('shape') ?? '').split(',').find(isProblemShape) ?? null;
  const scope = p.get('filter');
  return {
    query: p.get('q') ?? '',
    explicitView: p.has('view'),
    filters: {
      topic: topic && isTopicKey(topic) ? topic : null,
      type: type && isProblemShape(type) ? type : null,
      sort: p.get('sort') === 'az' ? 'az' : 'newest',
      view: p.get('view') === 'list' ? 'list' : 'shelves',
      scope: scope === 'all' || scope === 'government' ? scope : 'lab',
    },
  };
}

/** `autoView`: the list view came from typing, so the URL leaves it out and clearing the search returns to shelves. */
function serialize(f: Filters, query: string, autoView: boolean): string {
  const out = new URLSearchParams();
  if (f.scope !== 'lab') out.set('filter', f.scope);
  if (query) out.set('q', query);
  if (f.topic) out.set('topic', f.topic);
  if (f.type) out.set('type', f.type);
  if (f.sort !== 'newest') out.set('sort', f.sort);
  if (f.view === 'list' && !autoView) out.set('view', 'list');
  return out.toString();
}

const newestFirst = (a: CardDTO, b: CardDTO) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0);

function sortCards(items: CardDTO[], sort: Sort, locale: string): CardDTO[] {
  return [...items].sort(
    sort === 'az'
      ? (a, b) => a.title.localeCompare(b.title, locale)
      : (a, b) => newestFirst(a, b) || a.title.localeCompare(b.title, locale)
  );
}

/** Which cards a closed shelf shows: showcase.selected first, in rank order, then the newest. */
function shelfPicks(items: CardDTO[]): CardDTO[] {
  const rank = (p: CardDTO) => p.selectedRank ?? Number.MAX_SAFE_INTEGER;
  return [...items].sort((a, b) => rank(a) - rank(b) || newestFirst(a, b)).slice(0, SHELF_SIZE);
}

interface Shelf {
  key: string;
  title: string;
  blurb: string | null;
  count: number;
  cards: CardDTO[];
  more: CardDTO[];
  topic: TopicKey | null;
}

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="pointer-events-none absolute right-3 size-3.5 text-muted">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function SearchGlyph({ className = 'size-4' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={`shrink-0 ${className}`}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: string;
  value: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label
      className={`relative inline-flex min-h-touch items-center gap-2 rounded-control border border-control bg-paper pl-3.5 pr-9 text-small text-ink focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${className}`}
    >
      <span className="text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 cursor-pointer appearance-none bg-transparent font-medium text-ink outline-none [field-sizing:content]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <Chevron />
    </label>
  );
}

function ViewToggle({
  view,
  onChange,
  labels,
}: {
  view: View;
  onChange: (view: View) => void;
  labels: { group: string; shelves: string; list: string };
}) {
  return (
    <div role="group" aria-label={labels.group} className="inline-flex rounded-control border border-control">
      {(['shelves', 'list'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className="min-h-[2.625rem] px-3.5 text-small text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:bg-sunk aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-[inset_0_-2px_0_var(--color-ink)]"
        >
          {v === 'shelves' ? labels.shelves : labels.list}
        </button>
      ))}
    </div>
  );
}

export default function LabBrowser({ projects, startHere }: { projects: CardDTO[]; startHere: string[] }) {
  const locale = useLocale();
  const t = useTranslations('lab');
  const tw = useTranslations('work');

  const [filters, setFilters] = useState<Filters>(DEFAULTS);
  const [query, setQuery] = useState('');
  const [announced, setAnnounced] = useState('');
  const ready = useRef(false);
  const autoList = useRef(false);
  const anchorShelf = useRef<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  // Read the URL once, after hydration (the prerendered HTML is the default view).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const parsed = parse(window.location.search);
      if (parsed.query.trim() && !parsed.explicitView) {
        autoList.current = true;
        parsed.filters.view = 'list';
      }
      ready.current = true;
      setQuery(parsed.query);
      setFilters(parsed.filters);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // The URL mirrors the state, so a shared link lands on the same view.
  useEffect(() => {
    if (!ready.current) return;
    const qs = serialize(filters, query, autoList.current);
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  }, [filters, query]);

  // "/" focuses the search, unless the visitor is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // After "Show all": Chrome and Firefox keep the shelf in place by scroll
  // anchoring; Safari has none, so bring the shelf head back if it went above.
  useEffect(() => {
    const key = anchorShelf.current;
    if (!key) return;
    anchorShelf.current = null;
    const el = document.getElementById(key);
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }, [filters.topic]);

  /** Every change except typing re-lays the page out with a 'reflow' view transition. */
  const update = (patch: Partial<Filters>) => {
    startTransition(() => {
      addTransitionType('reflow');
      setFilters((f) => ({ ...f, ...patch }));
    });
  };
  const onQuery = (value: string) => {
    const had = query.trim() !== '';
    const has = value.trim() !== '';
    setQuery(value);
    if (!had && has && filters.view === 'shelves') {
      autoList.current = true;
      setFilters((f) => ({ ...f, view: 'list' }));
    } else if (had && !has && autoList.current) {
      autoList.current = false;
      setFilters((f) => ({ ...f, view: 'shelves' }));
    }
  };
  const setView = (view: View) => {
    autoList.current = false;
    update({ view });
  };
  const showAll = (topic: TopicKey) => {
    anchorShelf.current = topic;
    update({ topic });
  };
  const clearAll = () => {
    autoList.current = false;
    setQuery('');
    update({ topic: null, type: null, scope: 'lab', view: 'shelves' });
  };

  const terms = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const inScope = (p: CardDTO) =>
    filters.scope === 'all' || (filters.scope === 'government' ? p.track === 'government' : p.track === 'lab');
  const matchesQuery = (p: CardDTO) => terms.every((term) => p.terms.includes(term));
  const matchesTopic = (p: CardDTO, k: TopicKey | null) => k === null || p.topics.includes(k);
  const matchesType = (p: CardDTO, s: ProblemShape | null) => s === null || p.problemShape === s;

  const visible = projects.filter(
    (p) => inScope(p) && matchesTopic(p, filters.topic) && matchesType(p, filters.type) && matchesQuery(p)
  );
  const total = projects.filter(inScope).length;
  const labTotal = projects.filter((p) => p.track === 'lab').length;
  const topicCounts = new Map(
    TOPICS.map((tp) => [
      tp.key,
      projects.filter((p) => inScope(p) && matchesType(p, filters.type) && matchesQuery(p) && p.topics.includes(tp.key)).length,
    ])
  );
  const typeCounts = new Map(
    PROBLEM_SHAPES.map((s) => [
      s,
      projects.filter((p) => inScope(p) && matchesTopic(p, filters.topic) && matchesQuery(p) && p.problemShape === s).length,
    ])
  );

  const narrowed = filters.topic !== null || filters.type !== null || terms.length > 0 || filters.scope !== 'lab';
  const countText = narrowed
    ? tw('results_count', { count: visible.length, total })
    : t('topic_count', { count: total });
  useEffect(() => {
    const id = window.setTimeout(() => setAnnounced(countText), 600);
    return () => window.clearTimeout(id);
  }, [countText]);

  // dto.status.label is already localised (the statusNote when there is one). Live cards show no status.
  const statusLabelOf = (p: CardDTO) => (p.live ? null : p.status.label);

  const showStart =
    filters.topic === null &&
    filters.type === null &&
    filters.scope === 'lab' &&
    (filters.view === 'list' || terms.length === 0);
  const startCards = showStart
    ? startHere.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is CardDTO => Boolean(p))
    : [];
  const startSet = new Set(startCards.map((p) => p.slug));

  let shelves: Shelf[];
  if (!narrowed) {
    shelves = TOPICS.map((tp) => {
      const rest = projects.filter((p) => p.track === 'lab' && p.topics[0] === tp.key && !startSet.has(p.slug));
      const picks = shelfPicks(rest);
      const picked = new Set(picks.map((p) => p.slug));
      return {
        key: tp.key,
        title: topicLabel(tp.key, locale),
        blurb: topicBlurb(tp.key, locale),
        count: projects.filter((p) => p.track === 'lab' && p.topics.includes(tp.key)).length,
        cards: sortCards(picks, filters.sort, locale),
        more: sortCards(rest.filter((p) => !picked.has(p.slug)), filters.sort, locale),
        topic: tp.key,
      };
    });
  } else {
    const groups = new Map<string, CardDTO[]>();
    for (const p of sortCards(visible, filters.sort, locale)) {
      // check-content guarantees every lab project 1–2 topics; the first is its shelf.
      const key = p.track === 'government' ? 'government' : (filters.topic ?? p.topics[0] ?? TOPICS[0].key);
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    shelves = ['government', ...TOPICS.map((tp) => tp.key)]
      .filter((key) => groups.has(key))
      .map((key) => {
        const cards = groups.get(key) ?? [];
        const isGov = key === 'government';
        return {
          key,
          title: isGov ? t('gov_shelf') : topicLabel(key as TopicKey, locale),
          blurb: isGov ? null : topicBlurb(key as TopicKey, locale),
          count: cards.length,
          cards,
          more: [],
          topic: null,
        };
      });
  }

  const alsoList = (more: CardDTO[]) =>
    more
      .slice(0, 3)
      .map((p) => p.title)
      .join(', ') + (more.length > 3 ? ` ${t('and_more', { count: more.length - 3 })}` : '');

  const topicText = (p: CardDTO) =>
    p.track === 'government' ? tw('track_government') : p.topics[0] ? topicLabel(p.topics[0], locale) : '';

  const topicOptions = [
    { value: '', label: t('all') },
    ...TOPICS.map((tp) => {
      const count = topicCounts.get(tp.key) ?? 0;
      return {
        value: tp.key,
        label: `${topicLabel(tp.key, locale)} (${count})`,
        disabled: count === 0 && filters.topic !== tp.key,
      };
    }),
  ];
  const typeOptions = [
    { value: '', label: t('all') },
    ...PROBLEM_SHAPES.map((s) => {
      const count = typeCounts.get(s) ?? 0;
      return { value: s, label: `${tw(`type_${s}`)} (${count})`, disabled: count === 0 && filters.type !== s };
    }),
  ];
  const sortOptions = [
    { value: 'newest', label: t('sort_newest') },
    { value: 'az', label: t('sort_az') },
  ];
  const onTopic = (v: string) => update({ topic: isTopicKey(v) ? v : null });
  const onType = (v: string) => update({ type: isProblemShape(v) ? v : null });
  const onSort = (v: string) => update({ sort: v === 'az' ? 'az' : 'newest' });
  const activeCount = [filters.topic, filters.type, filters.sort !== 'newest' ? filters.sort : null].filter(Boolean).length;
  const viewLabels = { group: tw('view_label'), shelves: t('view_shelves'), list: tw('view_list') };

  return (
    <>
      {startCards.length > 0 && (
        <section aria-labelledby="start-h">
          <div className="mt-[clamp(2rem,1.4rem+2.2vw,3rem)] flex items-baseline justify-between gap-4 border-b border-ink pb-3.5">
            <h2 id="start-h" className="font-sans text-body font-semibold text-ink">
              {t('start_here')}
            </h2>
            <p className="text-small text-muted">{t('start_note')}</p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-x-(--col-gap) sm:gap-y-10 min-[900px]:grid-cols-3">
            {startCards.map((p) => (
              <LabCard key={p.slug} project={p} statusLabel={statusLabelOf(p)} size="start" />
            ))}
          </div>
        </section>
      )}

      <div
        role="search"
        className="sticky top-(--header-h) z-20 mt-[clamp(2.5rem,1.8rem+2.4vw,3.5rem)] flex items-center gap-3 border-b border-t border-b-line border-t-ink bg-paper py-3.5"
      >
        <label className="flex min-h-touch min-w-0 flex-[1_1_18rem] items-center gap-2.5 rounded-control border border-control bg-sheet px-3.5 text-muted focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <SearchGlyph />
          <span className="sr-only">{tw('search_label')}</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t('search_placeholder', { count: labTotal })}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-ui text-ink outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQuery('')}
              aria-label={tw('search_clear')}
              className="-mr-2 inline-flex size-touch shrink-0 items-center justify-center text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <kbd className="rounded-control border border-line-strong bg-sunk px-1.5 text-label text-muted max-[899px]:hidden">/</kbd>
          )}
        </label>

        <div className="hidden items-center gap-3 min-[900px]:flex">
          <FilterSelect label={t('topic')} value={filters.topic ?? ''} options={topicOptions} onChange={onTopic} />
          <FilterSelect label={t('type')} value={filters.type ?? ''} options={typeOptions} onChange={onType} />
          <FilterSelect label={t('sort')} value={filters.sort} options={sortOptions} onChange={onSort} />
          <ViewToggle view={filters.view} onChange={setView} labels={viewLabels} />
        </div>

        <button
          type="button"
          onClick={() => sheetRef.current?.showModal()}
          className="inline-flex min-h-touch shrink-0 items-center gap-2 rounded-control border border-control px-3.5 text-small text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink min-[900px]:hidden"
        >
          {t('filters')}
          {activeCount > 0 && <span className="text-muted">({activeCount})</span>}
        </button>

        <span aria-hidden="true" className="ml-auto hidden whitespace-nowrap text-small text-muted sm:inline">
          {countText}
        </span>
      </div>
      <p role="status" className="sr-only">
        {announced}
      </p>

      <dialog
        ref={sheetRef}
        aria-labelledby="lab-filters-h"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="lab-sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-dialog border border-line bg-sheet px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-ink backdrop:bg-paper/80 min-[900px]:hidden"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="lab-filters-h" className="font-heading text-h3">
            {t('filters')}
          </h2>
          <button
            type="button"
            onClick={() => sheetRef.current?.close()}
            className="inline-flex min-h-touch items-center px-2 text-small text-ink underline underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-ink"
          >
            {t('close')}
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <FilterSelect label={t('topic')} value={filters.topic ?? ''} options={topicOptions} onChange={onTopic} className="w-full" />
          <FilterSelect label={t('type')} value={filters.type ?? ''} options={typeOptions} onChange={onType} className="w-full" />
          <FilterSelect label={t('sort')} value={filters.sort} options={sortOptions} onChange={onSort} className="w-full" />
          <ViewToggle view={filters.view} onChange={setView} labels={viewLabels} />
        </div>
        <Button variant="primary" className="mt-5 w-full" onClick={() => sheetRef.current?.close()}>
          {t('show_results', { count: visible.length })}
        </Button>
      </dialog>

      {filters.scope !== 'lab' && (
        <p className="mt-4 flex flex-wrap items-center gap-x-3 text-small text-muted">
          <TrackMark track="government" />
          {t('gov_included')}
          <button
            type="button"
            onClick={() => update({ scope: 'lab' })}
            className="inline-flex min-h-touch items-center text-ink underline underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-ink"
          >
            {t('gov_remove')}
          </button>
        </p>
      )}

      {visible.length === 0 ? (
        <div className="mt-8">
          <div aria-hidden="true" className="relative h-12 border-y border-line text-ink">
            <span className="pattern-folio inset-0 opacity-[0.06] [--tile:3rem]" />
          </div>
          <p className="mt-6 flex items-center gap-2 text-lead text-ink">
            <SearchGlyph className="size-5" />
            {tw('no_results')}
          </p>
          <p className="mt-1 text-body text-muted">{tw('no_results_hint')}</p>
          <Button variant="secondary" className="mt-5" onClick={clearAll}>
            {t('clear_filters')}
          </Button>
        </div>
      ) : filters.view === 'list' ? (
        <div className="mt-8 border-t border-ink">
          <div
            aria-hidden="true"
            className="hidden gap-x-4 border-b border-line py-2.5 text-label font-medium text-subtle md:grid md:grid-cols-[6rem_minmax(0,1fr)_11rem_10rem_8rem]"
          >
            <span className="col-span-2">{tw('col_project')}</span>
            <span>{t('col_topic')}</span>
            <span>{tw('col_type')}</span>
            <span>{tw('col_built')}</span>
          </div>
          <ol>
            {sortCards(visible, filters.sort, locale).map((p) => {
              const status = statusLabelOf(p);
              const typeText = tw(`type_${p.problemShape}`);
              return (
                <ViewTransition key={p.slug} {...REFLOW} default="none">
                  <li className="group relative grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-4 border-b border-line py-3 hover:bg-sunk has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ink md:grid-cols-[6rem_minmax(0,1fr)_11rem_10rem_8rem] md:items-center">
                    <PlateFrame variant="thumb">
                      {p.thumbSm ? (
                        <Image src={p.thumbSm} alt="" fill sizes="96px" loading="lazy" className="object-cover object-left-top" />
                      ) : (
                        <PrivateCover project={p} size="mono" fill instance="row" />
                      )}
                    </PlateFrame>
                    <div className="min-w-0">
                      <HoverPrefetchLink
                        href={`/work/${p.slug}`}
                        className="font-heading text-h4 text-ink no-underline decoration-1 underline-offset-[0.18em] after:absolute after:inset-0 group-hover:underline focus-visible:outline-none"
                      >
                        {p.title}
                      </HoverPrefetchLink>
                      <p className="mt-0.5 line-clamp-1 text-small text-prose">{p.tagline}</p>
                      <p className="mt-1 text-label text-muted md:hidden">
                        {[topicText(p), typeText, p.timeframe].filter(Boolean).join(' · ')}
                      </p>
                      {status && <StatusMark status={p.status.key} label={status} className="mt-1 md:hidden" />}
                    </div>
                    <span className="hidden items-center gap-2 text-small text-muted md:flex">
                      {p.track === 'government' && <TrackMark track="government" />}
                      {topicText(p)}
                    </span>
                    <span className="hidden text-small text-muted md:block">{typeText}</span>
                    <span className="hidden flex-col gap-1 text-label text-muted md:flex">
                      {p.timeframe}
                      {status && <StatusMark status={p.status.key} label={status} />}
                    </span>
                  </li>
                </ViewTransition>
              );
            })}
          </ol>
        </div>
      ) : (
        <div>
          {shelves.map((s) => (
            <section
              key={s.key}
              id={s.key}
              aria-labelledby={`${s.key}-h`}
              className="mt-[clamp(3rem,2.4rem+2vw,4.5rem)] scroll-mt-[calc(var(--header-h)+5.5rem)] first:mt-10"
            >
              <header className="grid grid-cols-12 items-baseline gap-x-(--col-gap) gap-y-1 border-b border-line pb-3.5">
                <h2 id={`${s.key}-h`} className="col-span-12 font-heading text-h2 text-ink min-[900px]:col-span-5">
                  {s.title}
                  <span className="ml-2 font-sans text-small tracking-normal text-subtle">{t('topic_count', { count: s.count })}</span>
                </h2>
                {s.blurb && <p className="col-span-12 text-small text-muted min-[900px]:col-span-7">{s.blurb}</p>}
              </header>
              <div className="mt-7 grid grid-cols-1 gap-x-(--col-gap) sm:grid-cols-2 sm:gap-y-10 min-[900px]:grid-cols-4">
                {s.cards.map((p) => (
                  <LabCard key={p.slug} project={p} statusLabel={statusLabelOf(p)} />
                ))}
              </div>
              {s.topic && s.more.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-small text-subtle">
                  <Button variant="secondary" onClick={() => showAll(s.topic as TopicKey)}>
                    {t('show_all', { count: s.count })}
                  </Button>
                  <span>{t('also_in_topic', { list: alsoList(s.more) })}</span>
                </div>
              )}
              {filters.topic !== null && s.key === filters.topic && (
                <Button variant="secondary" className="mt-5" onClick={() => update({ topic: null })}>
                  {t('show_all_topics')}
                </Button>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
```

Notes for the executor:

- `Button` (CONTRACTS §2) renders a `<button type="button">` with every button attribute, `onClick` included, when it has no `href`, and it is server-safe with no server-only imports, so this client file imports it as `import { Button } from './ui/Button'`. `PlateFrame`, `PrivateCover` and `StatusMark` are hook-free too. None of them takes a colour prop.
- `PrivateCover` sizes: `md` on cards (16:9 card plate), `mono` on the 96 px list thumbnails. The cover reads `cover.label` and `cover.note` itself (the `cover` namespace is a client namespace since 02), so nothing passes it a label.
- The Show-all button doesn't carry `aria-expanded`: it changes the URL and the view (a filter), it doesn't disclose a region.
- `shelfPicks` chooses *which* four cards a closed shelf shows (picked first); `sortCards` then orders them by the Sort control, so "Newest" is literally true on screen.

---

## Task 6 — Rewrite `app/[locale]/lab/page.tsx`

Replace the whole file:

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import LabBrowser from '@/components/LabBrowser';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { getProjectSummaries, getSelectedProjects, getTrackProjects } from '@/lib/content';
import { TOPICS, topicLabel } from '@/lib/topics';
import { routeMetadata } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'work' });
  return routeMetadata({
    locale,
    path: '/lab',
    title: t('lab_title'),
    description: t('lab_subtitle', { count: getTrackProjects('lab').length }),
  });
}

/**
 * The lab. LabBrowser gets every project as a card DTO (government included),
 * so a stack link from About or a case study (/lab?filter=all&q=Django) still
 * finds the government systems that use it.
 */
export default async function LabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'work' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'lab' });

  const projects = getProjectSummaries(locale);
  const lab = projects.filter((p) => p.track === 'lab');
  const govCount = projects.length - lab.length;
  const startHere = getSelectedProjects(locale, 'lab')
    .slice(0, 3)
    .map((p) => p.slug);
  const firstSentence = (s: string) => `${s.split('. ')[0].replace(/\.$/, '')}.`;

  return (
    <Container as="section" aria-labelledby="lab-h" className="pt-[clamp(2rem,1.2rem+3vw,3.5rem)]">
      <div className="grid grid-cols-12 items-end gap-x-(--col-gap) gap-y-4">
        <h1 id="lab-h" className="col-span-12 text-balance font-heading text-display text-ink min-[900px]:col-span-6">
          {th('lab.title')}
        </h1>
        <p className="col-span-12 pb-1.5 text-pretty text-body text-prose min-[900px]:col-span-6">
          {t('lab_subtitle', { count: lab.length })}
        </p>
      </div>
      <nav aria-label={tl('topics_nav')} className="mt-5 flex flex-wrap gap-x-6 text-small">
        {TOPICS.map((tp) => (
          <a
            key={tp.key}
            href={`#${tp.key}`}
            className="inline-flex min-h-touch items-center gap-1.5 text-ink underline decoration-line-strong decoration-1 underline-offset-[0.22em] hover:decoration-ink"
          >
            {topicLabel(tp.key, locale)}
            <span className="text-subtle">{lab.filter((p) => p.topics.includes(tp.key)).length}</span>
          </a>
        ))}
      </nav>

      <LabBrowser projects={projects} startHere={startHere} />

      <div className="mt-(--section) flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
        <div>
          <h2 className="font-heading text-h3 text-ink">{tl('gov_link_title')}</h2>
          <p className="mt-1 max-w-[30rem] text-small text-muted">{firstSentence(t('subtitle', { count: govCount }))}</p>
        </div>
        <Button href="/work" variant="secondary">
          {th('hero.cta_work')}
        </Button>
      </div>
    </Container>
  );
}
```

**Acceptance.**

- `/en/lab/` at 1440: h1 "Things I build to understand them", the deck with 47, topic links with counts (from `lib/topics.ts`: Indonesia in data 9, How software works 11, Money, health and work 9, Culture, faith and language 9, Science and play 9), Start here (ClimateWatch, Falak, Nusantara Languages), the toolbar ("Search 47 projects by name, topic or stack", Topic All, Type All, Sort Newest, Shelves pressed, "47 projects"), five shelves of four cards with "Show all N" and "Also in this topic: …", then "Looking for the government systems?" with "See the government work".
- No card shows a "Live" label. Exceptions show `status.label`, which is the statusNote when there is one: Quranlytics and Sanad show "Not online yet, source open" (open glyph), WA Daily Scrum Bot "Team tool, no public link" (lock glyph), and its card is the generated `PrivateCover` (no screens: 00 deleted them). On `/id/lab/` the same cards read "Belum online, kode terbuka" and "Alat tim, tanpa tautan publik".
- `/id/lab/` is fully Indonesian, including topic labels and descriptions.

---

## Task 7 — CSS for the re-layout and the filter sheet

Append to `app/globals.css`. If `grep -c "reflow-move" app/globals.css` printed more than 0 before you started, phase 1 already has the three `::view-transition-*(.reflow-*)` rules: leave those three out.

```css
/* Phase 5: lab re-layout on filter/sort/view/Show-all changes (DESIGN-SPEC §7.2 reflow) */
@keyframes lab-fade-in {
  from { opacity: 0; }
}
@keyframes lab-fade-out {
  to { opacity: 0; }
}
::view-transition-group(.reflow-move) {
  animation-duration: var(--dur-move, 320ms);
  animation-timing-function: var(--ease-standard, cubic-bezier(0.2, 0, 0, 1));
}
::view-transition-old(.reflow-out) {
  animation: var(--dur-exit, 160ms) var(--ease-exit, cubic-bezier(0.3, 0, 0.8, 0.15)) both lab-fade-out;
}
::view-transition-new(.reflow-in) {
  animation: var(--dur-state, 220ms) var(--ease-enter, cubic-bezier(0.05, 0.7, 0.1, 1)) 80ms both lab-fade-in;
}

/* The filter sheet below 900px: rises from the bottom when opened, drops when closed */
.lab-sheet {
  transition:
    translate var(--dur-move, 320ms) var(--ease-enter, cubic-bezier(0.05, 0.7, 0.1, 1)),
    display var(--dur-move, 320ms) allow-discrete,
    overlay var(--dur-move, 320ms) allow-discrete;
}
.lab-sheet:not([open]) {
  translate: 0 100%;
  transition-duration: var(--dur-exit, 160ms);
  transition-timing-function: var(--ease-exit, cubic-bezier(0.3, 0, 0.8, 0.15));
}
@starting-style {
  .lab-sheet[open] {
    translate: 0 100%;
  }
}
```

Phase 1's reduced-motion block already zeroes view-transition and transition durations.

---

## Task 8 — Delete the old gallery and feature-row components; prune keys

```bash
git rm components/WorkGallery.tsx components/ProjectCard.tsx components/CardPreview.tsx components/StatusPill.tsx components/FlagshipRow.tsx
grep -rn "WorkGallery\|ProjectCard\|CardPreview\|StatusPill\|FlagshipRow" app components lib
grep -rn "ProjectCover\|labelKey\|cover_internal\|cover_walkthrough\|work\.status_\|lib/status" app components lib
```

Both greps must print nothing. (`LockIcon` is not in the list: it is 03's export in `components/ui/icons.tsx` and stays.)

Message keys only the deleted files read. For each key below, run `grep -rn "'KEY'\|\"KEY\"\|(\`KEY\|t('KEY\|t(\"KEY" app components lib` (replace `KEY`); delete it from both `messages/en.json` and `messages/id.json` only when the grep prints nothing:

- `work`: `axis_source`, `axis_status`, `axis_shape`, `filter_all`, `filter_government`, `filter_independent`, `filter_live`, `view_grid`, `count_label`, `search_results`, `no_image`, `private_badge`, `staging_short`, `live_badge`, `private_short`
- `home.flagship`: `kicker`, `title`, `subtitle` (keep `view_all` and `read`)

`work.search_placeholder` ("Search by name, topic or stack…") is replaced by `lab.search_placeholder`; delete it too if the grep is empty (the command palette has its own key).

Re-run the key-parity check: `[] []`.

---

## Task 9 — Verify on the built site

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
python3 -m http.server 4173 -d out &
```

Browser checks use the repo's own Playwright devDependency (08 Part A, CONTRACTS §8). Run the snippets from the repo root, where `require("playwright")` resolves to `node_modules/playwright`. If `node -e "require('playwright')"` fails, run `npm install` then `npx playwright install chromium`. Never set `NODE_PATH`: the global install can't launch its Chromium.

**9.1 /work swap and layout**:

```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4173/en/work/");
  const shown = () => p.$$eval("[data-layer]:not([hidden])", (e) => e.map((x) => x.dataset.layer));
  console.log("start", await shown());
  await p.hover("[data-preview=\"montara\"]"); await p.waitForTimeout(600);
  console.log("montara", await shown(), await p.$eval("[data-layer=\"montara\"]", (e) => e.innerText.includes("Ask for a walkthrough")));
  const h = await p.evaluate(() => { const list = document.querySelector("ol[aria-label]").parentElement; const col = document.querySelector(".\\[contain\\:size\\]"); return [Math.round(list.getBoundingClientRect().height), Math.round(col.getBoundingClientRect().height)]; });
  console.log("list vs dossier column", h);
  console.log("height", await p.evaluate(() => document.documentElement.scrollHeight));
  await p.setViewportSize({ width: 390, height: 844 }); await p.reload();
  console.log("dossier at 390", await p.$eval(".\\[contain\\:size\\]", (e) => getComputedStyle(e).display));
  await b.close();
})();'
```

Expected: `start [ "daily-taqwa" ]`, `montara [ "montara" ] true`, the two heights within 1 px of each other (or the column taller only by the `min-h-[32rem]` guard if the list is shorter, which it isn't with ten rows), `height` ≤ 2400, `dossier at 390 none`.

**9.2 /lab state, URL compatibility and motion** (from the repo root, like 9.1):

```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => { window.__vt = 0; const o = document.startViewTransition?.bind(document); if (o) document.startViewTransition = (...a) => { window.__vt++; return o(...a); }; });
  const go = async (qs) => { await p.goto("http://127.0.0.1:4173/en/lab/" + qs); await p.waitForTimeout(300); };
  await go("");
  console.log("shelves", await p.$$eval("section[id] > header h2", (e) => e.length), "start", await p.$$eval("#start-h", (e) => e.length));
  await p.fill("input[type=search]", "rain"); await p.waitForTimeout(300);
  console.log("typing: vt", await p.evaluate(() => window.__vt), "url", new URL(p.url()).search, "list rows", await p.$$eval("ol > li a[href*=\"/work/\"]", (e) => e.length));
  await p.selectOption("select >> nth=1", "data"); await p.waitForTimeout(600);
  console.log("type change: vt", await p.evaluate(() => window.__vt), "url", new URL(p.url()).search);
  await go("?shape=explainer,tool&live=1&view=grid");
  console.log("old url ->", new URL(p.url()).search);
  await go("?filter=all&q=Django");
  console.log("stack link: gov rows", await p.$$eval("li", (e) => e.filter((x) => x.innerText.includes("Government")).length), "url", new URL(p.url()).search);
  await go("?topic=software");
  console.log("topic: shelves", await p.$$eval("section[id] > header h2", (e) => e.map((x) => x.id)), "cards", await p.$$eval("#software article", (e) => e.length), "start", await p.$$eval("#start-h", (e) => e.length));
  let n = 0; p.on("request", (r) => { if (/\.txt(\?|$)/.test(r.url())) n++; });
  await go("");
  for (let y = 0; y < 30000; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
  console.log("rsc fetches", n);
  await b.close();
})();'
```

Expected: `shelves 5 start 1`; `typing: vt 0 url ?q=rain list rows` ≥ 1; `type change: vt 1 url ?q=rain&type=data`; `old url -> ?type=explainer`; `stack link: gov rows` ≥ 1 and `url ?filter=all&q=Django`; `topic: shelves [ "software-h" ] cards 11 start 0`; `rsc fetches` ≤ 30.

**9.3 Manual checks** (Chrome, then Safari):

1. `/en/lab/`: hover a card: the four brackets fade in and step inward, the title underlines; Tab onto a card: the same plus an ink ring around the card.
2. Click "Show all 11" under How software works: the other shelves fade out, the shelf stays under the pointer and fills with 11 cards (Safari: the shelf head is brought back into view), the URL gains `?topic=software`. "Show all topics" restores the five shelves.
3. Type in the search: the list appears at once, no animation; clear it: back to shelves.
4. At 390 px: the toolbar shows the search and "Filters"; the sheet rises from the bottom, its selects change the results behind it live, "Show N projects" closes it, Esc and a backdrop tap close it. Every control is ≥ 44 px.
5. Click a card plate: it morphs into the case-study hero. Back, switch to List, click a row: normal navigation (rows carry no morph name).
6. With "Emulate prefers-reduced-motion: reduce" every change is instant and the marks appear without stepping.
7. `/en/work/`: Tab through the list: the dossier follows focus; after the last row, Tab reaches the visible dossier's buttons.

## Done when

- [ ] `/work` is the list and dossier: sticky dossier with `contain: size`, exactly as tall as the list; private systems show the generated cover, the private line and "Ask for a walkthrough" (`mailto`, subject "Walkthrough: <title>"); the summary sentence matches home; mobile is list rows with thumbnails.
- [ ] `/lab` has Start here, the one-line sticky toolbar (Filters sheet below 900 px), five topic shelves with Show all (`?topic=`), the list view (automatic while searching), 16:9 card plates with the `mark` hover, and the `reflow` view transition on filter/sort/view/Show-all changes only.
- [ ] Old `/lab` URLs (`filter`, `q`, `shape`, `view`, `live`) land on the right view; About and case-study stack links still find the government systems.
- [ ] ≤ 30 RSC fetches for a full `/lab` scroll.
- [ ] `WorkGallery`, `ProjectCard`, `CardPreview`, `StatusPill`, `FlagshipRow` deleted; no import remains; dead keys pruned; key parity `[] []`.
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass.

## Commits

On `redesign/05-work-and-lab`, in this order:

```
feat(work): the government systems as a list with a sticky dossier
feat(lab): topic shelves, Start here and a one-line toolbar with list view for search
refactor: remove WorkGallery, ProjectCard, CardPreview, StatusPill and FlagshipRow
```

Commit 1 = Tasks 1.3, 1.4, 2, 3. Commit 2 = Tasks 1.1, 1.2, 4, 5, 6, 7. Commit 3 = Task 8. Run `npm run build` before each. End each message with the attribution lines your session requires. One PR; the owner merges.

## Hand-off notes

- **For the case-study phase:** `LabCard` and `REFLOW` (`components/LabCard.tsx`) can back the next-project card; `Dossier`'s walkthrough link and `case_study.private_line` are the same strings the private case study should use. The status line everywhere is 03's `<StatusMark status={s.key} label={s.label} />` with `s = statusOf(p, locale)` on the server or `dto.status` in a client (`label` already is the statusNote when there is one).
- The shelf develop motion (DESIGN-SPEC §6.3 "develop", below-the-fold plates develop once) isn't wired here: it needs phase 1's `Reveal`. Wrap each `LabCard` plate in it when that component exists; nothing else changes.
- `/lab?filter=government` still works (government systems only) but nothing links to it; `/work` is their home.
- `getHeroProjects()` has been unused since phase 4 (`showcase.json` has no `hero` array).
