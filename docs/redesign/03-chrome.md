# Phase 3 — Chrome: header, mobile sheet, ⌘K, back cover, 404, view transitions

**Goal.** Replace the site's frame with the Kertas chrome that every page shares: a sticky paper header with a working current-page mark, a search button and EN / ID; a full-sheet mobile menu; the ⌘K palette that opens on recruiter actions and the government systems and loads its index from the static JSON route; the ink back cover (contact channels with a live WITA clock, colophon, footer row) on every page; a branded bilingual 404 that guesses the page you meant; and the view-transition setup (anchored header, instant keyboard navigation, `shot-<slug>` naming rules) the page phases build on. Pages keep their current bodies; only the frame changes.

- **Depends on:** `00-privacy-and-fixes`, `01-foundations`, `02-content-model` (all merged), and `08-qa` Part A (the repo's Playwright devDependency and the `qa:*` scripts). From 02: `HoverPrefetchLink`, `CardDTO` / `ProjectStatus` / `statusOf()` / `StatusKey` in `lib/project.ts` (`dto.status.label` is already localised; there is no `labelKey`, no `StatusLabelKey` and no `work.status_*` key: `docs/redesign/CONTRACTS.md` §3.2), `getProjectSummaries()` / `getAllProjects()` / `getAllProjectSlugs()` / `getTrackProjects()` in `lib/content.ts`, `app/[locale]/search-index.json/route.ts`, and the `Header({ projectCount, govSlugs })` / `CommandPalette({ projectCount, pages })` props. This phase changes those props to `Header({ projectCount, govSlugs, links, availability })` and `CommandPalette({ projectCount, pages, links })` (CONTRACTS §4). From 01: tokens, the named-export primitives in `components/ui/*` (`Button`/`buttonClasses`/`type Tone`, `Container`, `TextLink`/`textLinkClasses`), `BrandMark`, the `.site-header`, `.pop`, `#mobile-nav`, `site-header` view-transition and `instant` rules in `app/globals.css`.
- **Owns (CONTRACTS §9), created here once and never again by a later phase:** `components/StatusMark.tsx` (`StatusMark`, `StatusGlyph`), `components/LocalTime.tsx`, `components/ui/icons.tsx`, `lib/search-index.ts` (`SearchEntry`, `toSearchEntry`), `MobileMenu`, `BackCover`, `NotFoundContent`, `CONTACT.whatsappDisplay` in `lib/site.ts`, and the messages `contact.reply_line` (a `<clock></clock>` rich message), `contact.wa_aside`, `contact.cv_view`, `contact.cv_pdf`.
- **Branch:** `redesign/03-chrome`
- **Files touched:**
  - rewritten: `components/Header.tsx`, `components/CommandPalette.tsx`, `components/LocaleSwitcher.tsx`, `components/CopyButton.tsx`, `app/global-not-found.tsx`, `app/[locale]/search-index.json/route.ts`
  - new: `components/MobileMenu.tsx`, `components/BackCover.tsx`, `components/BackCoverSwitch.tsx`, `components/LocalTime.tsx`, `components/StatusMark.tsx`, `components/NotFoundContent.tsx`, `components/ui/icons.tsx`, `lib/search-index.ts`
  - deleted: `components/Footer.tsx`
  - edited: `app/[locale]/layout.tsx`, `app/globals.css`, `lib/site.ts`, `messages/en.json`, `messages/id.json`
- **Size:** L (1.5–2 days). Five commits.

---

## Before you start

1. Read `CLAUDE.md` (including "UI, design and motion (every agent)"), `AGENTS.md`, `VOICE.md`, `DESIGN.md`, `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (it wins over this file and DESIGN-SPEC where they differ), `docs/redesign/DESIGN-SPEC.md` §4, §5.2, §5.13, §6.9–§6.13, §7 and §10, and this file to the end.
2. Read the files you replace: `components/Header.tsx`, `components/CommandPalette.tsx`, `components/LocaleSwitcher.tsx`, `components/Footer.tsx`, `components/CopyButton.tsx`, `components/HoverPrefetchLink.tsx`, `app/global-not-found.tsx`, `app/[locale]/layout.tsx`, `app/[locale]/search-index.json/route.ts`, `lib/project.ts` (the `CardDTO` and `ProjectStatus` types), `lib/site.ts`.
3. Read in `node_modules/next/dist/docs/01-app/`: `02-guides/view-transitions.md` (sections "Anchoring the header" and `transitionTypes`), `03-api-reference/02-components/link.md` (`transitionTypes`, `prefetch`), `02-guides/prefetching.md`, `03-api-reference/03-file-conventions/not-found.md` (`global-not-found.js`).
4. Look at the mock: `/private/tmp/claude-501/s/529416387435/scratchpad/wf2/final/mock/home.html` (header and `<footer class="back-cover">`), and its screenshots in `…/wf2/final/shots/`. If the scratch folder is gone, DESIGN-SPEC is enough.
5. `git switch -c redesign/03-chrome` from an up-to-date `main`. Never commit to `main`, never push to `main`.
6. Baseline (all must pass; save the output), then "before" screenshots. Browser checks in this file use the repo's own Playwright devDependency from 08 Part A (`npm ls playwright` prints a version; if Chromium is missing, run `npx playwright install chromium` once). Never use `NODE_PATH=/opt/homebrew/lib/node_modules`: the global install can't launch its Chromium. There is no `scripts/shoot.mjs`; screenshots come from `npm run qa:shots`, which serves `out/` itself and writes to `qa-output/shots/`.

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
npm run qa:shots
rm -rf qa-output/shots-before && cp -R qa-output/shots qa-output/shots-before
QA_PHASE=02 npm run qa          # the gate as main stands; save the summary block for the PR
```

The `node -e` snippets below are run **from the repo root** (so `require("playwright")` resolves to `node_modules/playwright`) against `python3 -m http.server 4173 -d out`.

**Rules that bite in this phase**

- Client components read only the namespaces in `CLIENT_NAMESPACES` (after 02: `nav`, `a11y`, `work`, `case_study`, `palette`, `cover`). This phase doesn't change the array. Every new string a client component reads goes into `nav` or `palette`; strings from other namespaces (`contact`, `home`) reach the header as props computed in the layout. Status words never come from messages in a client: they arrive already localised as `dto.status.label` (in the search index, `statusLabel`).
- Primitives are **named** imports: `import { Container } from './ui/Container'`, `import { buttonClasses, type Tone } from './ui/Button'`, `import { textLinkClasses } from './ui/TextLink'`. None has a default export.
- `components/BackCover.tsx` is a server component (it reads manifests). It renders inside the locale layout, so it must take `locale` as a prop and call `getTranslations({ locale, namespace })` explicitly.
- The layout can't know which page it wraps. The back cover therefore renders all its variants on the server and a tiny client switch (`usePathname()`) shows the right one. During static export each page is prerendered with its own pathname, so the HTML is already correct before JavaScript runs.
- `app/global-not-found.tsx` renders outside every layout: no next-intl, no providers. It must return a full `<html>` document and keep `robots: noindex` and `data-scroll-behavior="smooth"` (phase 0).
- Don't change the DOM before hydration in ways React will compare (text, `href`, `hidden`). The 404's locale-dependent parts are a client component that reads `location.pathname` through `useSyncExternalStore` (server snapshot `/en/`), not an inline script.
- `style={{ viewTransitionName }}` may not type-check against `CSSProperties`; use the Tailwind arbitrary property `[view-transition-name:site-header]`.

---

## Task 1 — Messages (commit 1)

**What.** Every new UI string, in EN and ID, written per VOICE.md. Curly quotes are written in the source. The back cover's reply line uses a `<clock></clock>` tag (rendered with `t.rich`), because next-intl only accepts primitive values for plain `{placeholders}`.

**Where.** `messages/en.json`, `messages/id.json`.

**How.**

`messages/en.json`, inside `"nav"`, replace

```json
    "search": "Search"
```

with

```json
    "search": "Search",
    "home": "Home",
    "view_cv": "View CV",
    "email": "Email",
    "whatsapp": "Chat on WhatsApp"
```

`messages/id.json`, inside `"nav"`, replace

```json
    "search": "Cari"
```

with

```json
    "search": "Cari",
    "home": "Beranda",
    "view_cv": "Lihat CV",
    "email": "Email",
    "whatsapp": "Chat di WhatsApp"
```

`messages/en.json`, inside `"palette"`, replace

```json
    "projects": "Projects"
```

with

```json
    "projects": "Projects",
    "placeholder_v2": "Search {count} projects",
    "no_results_v2": "Nothing matches “{q}”. Try a topic (maps, permits, Quran) or a tool (Django, Leaflet).",
    "browse_lab": "Browse the lab",
    "close": "Close",
    "quick_actions": "Quick actions",
    "gov": "Government systems",
    "lab_picks": "Lab picks",
    "loading": "Loading projects",
    "copy_email": "Copy email address",
    "copied": "Email address copied"
```

`messages/id.json`, inside `"palette"`, replace

```json
    "projects": "Proyek"
```

with

```json
    "projects": "Proyek",
    "placeholder_v2": "Cari {count} proyek",
    "no_results_v2": "Tidak ada yang cocok dengan “{q}”. Coba topik (peta, perizinan, Al-Qur’an) atau alat (Django, Leaflet).",
    "browse_lab": "Jelajahi lab",
    "close": "Tutup",
    "quick_actions": "Aksi cepat",
    "gov": "Sistem pemerintahan",
    "lab_picks": "Pilihan lab",
    "loading": "Memuat proyek",
    "copy_email": "Salin alamat email",
    "copied": "Alamat email tersalin"
```

`messages/en.json`, inside `"footer"`, replace

```json
    "social_title": "Elsewhere"
```

with

```json
    "social_title": "Elsewhere",
    "colophon_title": "Colophon",
    "colophon_facts": "Set in Newsreader and Hanken Grotesk. {count} projects, the newest added on {date}. Every number on this site is read from the project files at build time.",
    "colophon_facts_nodate": "Set in Newsreader and Hanken Grotesk. {count} projects. Every number on this site is read from the project files at build time.",
    "back_top": "Back to top",
    "portrait_alt": "Portrait of Andi Fathul Mukminin",
    "portrait_caption": "Andi Fathul Mukminin, Nusantara"
```

`messages/id.json`, inside `"footer"`, replace

```json
    "social_title": "Di tempat lain"
```

with

```json
    "social_title": "Di tempat lain",
    "colophon_title": "Kolofon",
    "colophon_facts": "Huruf: Newsreader dan Hanken Grotesk. {count} proyek, yang terbaru ditambahkan pada {date}. Setiap angka di situs ini dibaca dari berkas proyek saat build.",
    "colophon_facts_nodate": "Huruf: Newsreader dan Hanken Grotesk. {count} proyek. Setiap angka di situs ini dibaca dari berkas proyek saat build.",
    "back_top": "Kembali ke atas",
    "portrait_alt": "Foto Andi Fathul Mukminin",
    "portrait_caption": "Andi Fathul Mukminin, Nusantara"
```

`messages/en.json`, inside `"contact"`, replace

```json
    "copied_announcement": "Copied to clipboard"
```

with

```json
    "copied_announcement": "Copied to clipboard",
    "reply_line": "It’s <clock></clock> in Nusantara (WITA, UTC+8). I usually reply within one working day.",
    "wa_aside": "Opens with a short message ready to send",
    "cv_view": "View the CV",
    "cv_pdf": "PDF, 2 pages"
```

`messages/id.json`, inside `"contact"`, replace

```json
    "copied_announcement": "Tersalin ke clipboard"
```

with

```json
    "copied_announcement": "Tersalin ke clipboard",
    "reply_line": "Sekarang pukul <clock></clock> di Nusantara (WITA, UTC+8). Saya biasanya membalas dalam satu hari kerja.",
    "wa_aside": "Langsung terisi pesan singkat siap kirim",
    "cv_view": "Lihat CV",
    "cv_pdf": "PDF, 2 halaman"
```

(`public/CV_Andi_Fathul_Mukminin_Salahuddin.pdf` has 2 pages today. If the CV phase changes the page count, it updates `cv_pdf` in both files.)

`palette.placeholder` and `palette.no_results` stay until the last redesign phase removes unused keys; nothing reads them after Task 5.

**Acceptance.** Key parity, and the JSON still parses:

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?f(v,p+k+'.'):[p+k]);const e=new Set(f(require('./messages/en.json'))),i=new Set(f(require('./messages/id.json')));console.log([...e].filter(k=>!i.has(k)),[...i].filter(k=>!e.has(k)))"
```

prints `[] []`.

---

## Task 2 — Small parts: icons, status mark, local time, copy button, site constants (commit 1)

### 2.1 What

Pieces the header, palette and back cover share. `StatusMark` is DESIGN-SPEC §5.2 (glyph + word from `statusOf()`); the page phases reuse it, so it lives at `components/StatusMark.tsx` now. `LocalTime` is the live WITA clock (§5, `LocalTime`). `CopyButton` gets a band tone and a 44 px target.

### 2.2 How

`components/ui/icons.tsx`:

```tsx
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** 16-unit line icons, 1.5 stroke, currentColor. Always decorative. */
function Icon({ children, strokeWidth = 1.5, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 5.5h12M2 10.5h12" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </Icon>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1" />
      <path d="M10.5 3.5V2.5h-8v8h1" />
    </Icon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Icon strokeWidth={1.3} {...props}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </Icon>
  );
}
```

`components/StatusMark.tsx`:

```tsx
import { statusOf, type StatusKey } from '@/lib/project';
import { cx } from '@/lib/cx';
import type { Tone } from './ui/Button';
import { LockIcon } from './ui/icons';

/**
 * The status glyph: a filled 8px olive circle for live and open registration,
 * a lock for internal and private, a half-filled circle for staging, an open
 * circle for not released yet. Never colour alone: StatusMark puts the word
 * next to it. No hooks, so client lists (⌘K) can render it too.
 * The glyph comes from statusOf() (lib/project.ts, client-safe), the one
 * place that maps a status to a glyph; this file never keeps its own table.
 */
export function StatusGlyph({
  status,
  tone = 'paper',
  className,
}: {
  status: StatusKey;
  tone?: Tone;
  className?: string;
}) {
  const kind = statusOf({ release: status, liveUrl: null, stagingUrl: null }).glyph;
  if (kind === 'lock') return <LockIcon className={cx('size-3 shrink-0', className)} />;
  const colour = tone === 'band' ? 'text-band-text' : kind === 'dot' ? 'text-live' : 'text-muted';
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
      className={cx('size-3 shrink-0', colour, className)}
    >
      {kind === 'dot' && <circle cx="6" cy="6" r="4" fill="currentColor" />}
      {kind === 'half' && (
        <>
          <circle cx="6" cy="6" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6 2.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
        </>
      )}
      {kind === 'open' && <circle cx="6" cy="6" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />}
    </svg>
  );
}

/**
 * Glyph + word. `label` is already localised: `statusOf(p, locale).label`
 * (the project's statusNote, else the status word) or `dto.status.label`.
 * Call it as <StatusMark status={s.key} label={s.label} />. Never pass the
 * whole status object as `status` (CONTRACTS §4).
 */
export default function StatusMark({
  status,
  label,
  tone = 'paper',
  className,
}: {
  status: StatusKey;
  label: string;
  tone?: Tone;
  className?: string;
}) {
  const quiet = status === 'staging' || status === 'unreleased';
  const colour =
    tone === 'band' ? (quiet ? 'text-band-muted' : 'text-band-text') : quiet ? 'text-muted' : 'text-ink';
  return (
    <span className={cx('inline-flex items-center gap-2 text-label', colour, className)}>
      <StatusGlyph status={status} tone={tone} />
      {label}
    </span>
  );
}
```

`components/LocalTime.tsx`:

```tsx
'use client';

import { useSyncExternalStore } from 'react';

const formatters = new Map<string, Intl.DateTimeFormat>();

function now(locale: string): string {
  let f = formatters.get(locale);
  if (!f) {
    // en-GB gives 14:05, id-ID gives 14.05: each locale's own convention.
    f = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
      timeZone: 'Asia/Makassar',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    formatters.set(locale, f);
  }
  return f.format(new Date());
}

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}

/**
 * The current time in Nusantara (WITA, UTC+8). The server renders an empty
 * <time> (a static build can't know the visitor's "now"), the client fills it
 * after hydration, so there's no mismatch. Text never animates.
 */
export default function LocalTime({ locale }: { locale: string }) {
  const time = useSyncExternalStore(subscribe, () => now(locale), () => '');
  return <time className="tabular-nums">{time}</time>;
}
```

`components/CopyButton.tsx` (replace the whole file):

```tsx
'use client';

import { useState } from 'react';
import { cx } from '@/lib/cx';
import { CopyIcon } from './ui/icons';

interface CopyButtonProps {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  /** Announced when the copy succeeds; the visible label change is silent. */
  announcement: string;
  /** Shown briefly when the clipboard write throws. */
  failedLabel?: string;
  /** 'band' on the back cover, 'paper' everywhere else. */
  tone?: 'paper' | 'band';
}

export default function CopyButton({
  value,
  copyLabel,
  copiedLabel,
  announcement,
  failedLabel,
  tone = 'paper',
}: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 1800);
  };

  const label =
    state === 'copied' ? `${copiedLabel} ✓` : state === 'failed' ? (failedLabel ?? copyLabel) : copyLabel;

  return (
    <>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`${copyLabel} ${value}`}
        className={cx(
          'inline-flex min-h-touch shrink-0 items-center gap-1.5 rounded-control border px-3.5 text-label transition-colors duration-(--dur-hover) ease-standard',
          tone === 'band'
            ? 'border-line-band bg-band-raised text-band-text hover:border-control-band'
            : 'border-control bg-transparent text-ink hover:border-ink hover:bg-sunk'
        )}
      >
        <CopyIcon className="size-3.5" />
        {label}
      </button>
      <span className="sr-only" role="status">
        {state === 'copied' ? announcement : ''}
        {state === 'failed' ? failedLabel : ''}
      </span>
    </>
  );
}
```

`lib/site.ts`: this phase is the only one that adds `CONTACT.whatsappDisplay` (CONTRACTS §6; 06 and 07 reuse it and never add it). First run `grep -c whatsappDisplay lib/site.ts`: it prints `0` on a clean `main`. If it prints `1` (you are re-running this task), skip this step, because a second copy is a duplicate property (TS1117). Otherwise, inside `export const CONTACT = {`, after the line `  whatsapp: '6281355056456', // international format, no leading 0 / no +` add

```ts
  // How the number is shown (it is already printed on the PDF CV). Keep in
  // step with `whatsapp`.
  whatsappDisplay: '+62 813-5505-6456',
```

### 2.3 Acceptance

`npx tsc --noEmit --incremental false` passes. The contact page's copy buttons (it imports `CopyButton` with the old props) still work and now measure at least 44 px tall. `grep -c whatsappDisplay lib/site.ts` prints `1`. `grep -rn "GLYPH\b\|lib/status" components lib` prints nothing (glyphs come only from `statusOf()`).

---

## Task 3 — Locale switcher (commit 2)

### 3.1 What

One component, three looks (DESIGN-SPEC §5, §6.10, §6.11, §5.13): `short` "EN / ID" in the header (current ink with a 2 px underline, the other `text-subtle`); `full` "English  Bahasa Indonesia" on the back cover; `segmented`, two equal 48 px halves, in the mobile menu. Links, not buttons (a real URL that exists at build time). Every target at least 44 × 44 px. `HoverPrefetchLink`: the other-language twin of a page is rarely wanted, so it is fetched only on intent.

### 3.2 How

`components/LocaleSwitcher.tsx` (replace the whole file):

```tsx
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { cx } from '@/lib/cx';
import HoverPrefetchLink from './HoverPrefetchLink';

const LANGUAGE_KEY = { en: 'language_en', id: 'language_id' } as const;

/**
 * Links to the same page in the other language.
 * - short (header): EN / ID
 * - full (back cover, on the band): English  Bahasa Indonesia
 * - segmented (mobile menu): two equal halves, the current one pressed in
 */
export default function LocaleSwitcher({
  variant = 'short',
  tone = 'paper',
  className,
}: {
  variant?: 'short' | 'full' | 'segmented';
  tone?: 'paper' | 'band';
  className?: string;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const ta = useTranslations('a11y');

  const links = routing.locales.map((l) => {
    const current = l === locale;
    const language = ta(LANGUAGE_KEY[l]);
    return {
      l,
      current,
      text: variant === 'short' ? l.toUpperCase() : language,
      props: {
        href: pathname,
        locale: l,
        lang: l,
        hrefLang: l,
        'aria-current': current ? ('true' as const) : undefined,
        // "EN" reads as two letters; the name says which language it is.
        'aria-label': variant === 'short' ? (current ? language : ta('switch_to', { language })) : undefined,
      },
    };
  });

  if (variant === 'segmented') {
    return (
      <div className={cx('grid grid-cols-2 rounded-control border border-control', className)}>
        {links.map(({ l, current, text, props }) => (
          <HoverPrefetchLink
            key={l}
            {...props}
            className={cx(
              'relative inline-flex min-h-12 items-center justify-center px-3 text-small no-underline',
              current
                ? 'bg-sunk font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-ink'
                : 'text-muted hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        ))}
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <span className={cx('inline-flex flex-wrap items-center gap-x-2', className)}>
        {links.map(({ l, current, text, props }) => (
          <HoverPrefetchLink
            key={l}
            {...props}
            className={cx(
              'inline-flex min-h-touch items-center px-2',
              tone === 'band'
                ? current
                  ? 'text-band-text underline decoration-2 underline-offset-[0.3em]'
                  : 'text-band-muted no-underline hover:text-band-text'
                : current
                  ? 'text-ink underline decoration-2 underline-offset-[0.3em]'
                  : 'text-subtle no-underline hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        ))}
      </span>
    );
  }

  return (
    <div className={cx('flex items-center text-small font-medium', className)}>
      {links.map(({ l, current, text, props }, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span aria-hidden="true" className="text-line-strong">
              /
            </span>
          )}
          <HoverPrefetchLink
            {...props}
            className={cx(
              'inline-flex min-h-touch min-w-touch items-center justify-center',
              current
                ? 'text-ink underline decoration-2 underline-offset-[0.35em]'
                : 'text-subtle no-underline hover:text-ink'
            )}
          >
            {text}
          </HoverPrefetchLink>
        </span>
      ))}
    </div>
  );
}
```

### 3.3 Acceptance

On `/en/work/aksara/`: the short switcher's ID link points to `/id/work/aksara/`, has `lang="id"`, `hreflang="id"`, `aria-label="Switch to Bahasa Indonesia"`; EN has `aria-current="true"`. Both are at least 44 × 44 px. Loading the page fetches nothing under `/id/` until you hover or focus the ID link (Network panel, filter `id/`).

---

## Task 4 — Header and mobile sheet (commit 2)

### 4.1 What

DESIGN-SPEC §6.10, §6.11. The header becomes **sticky** (64 px, 60 px below 640, `bg-paper`, no blur, no fill button), with the condense hairline from `globals.css`. Left: `BrandMark` 28 px + "AFM Studio" in Newsreader 19 px at weight 450. Right, at ≥ 900 px: text nav Work · Lab · About · CV (Hanken 500 15 px, 44 px targets, 1 px underline on hover, **2 px ink underline on the current page**), then **Contact as a secondary button** (1 px ink border; `bg-sunk` when current), the search button, and EN / ID. Below 900 px: brand, a 44 × 44 search icon and a 44 × 44 menu icon. The menu is a full sheet under the header (§6.11).

The current-page logic is phase 0's, with phase 2's `govSlugs`: compare paths with the trailing slash stripped; a case study marks Work (government) or Lab (lab) with `aria-current="true"`; an index page gets `aria-current="page"`.

Because the header is now in the flow (sticky, not fixed), the pages' top padding drops by the header height: `--spacing-page-top` 7rem → 3rem and `--spacing-hero-top` 8rem → 4rem, so every page keeps the same distance from the header to its first line.

> **Contact as a secondary button** follows this phase's brief. DESIGN-SPEC §6.10's mock shows Contact as a plain text nav item. To switch: render Contact in the `nav.map` like the other four (drop the separate `Link` and its `buttonClasses`). Either way the header has no filled button.

### 4.2 How

`components/Header.tsx` (replace the whole file):

```tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cx } from '@/lib/cx';
import BrandMark from './BrandMark';
import CommandPalette from './CommandPalette';
import LocaleSwitcher from './LocaleSwitcher';
import MobileMenu from './MobileMenu';
import { buttonClasses } from './ui/Button';
import { CloseIcon, MenuIcon } from './ui/icons';

/** mailto: and wa.me links with the prefilled subject/message (built in the layout). */
export interface ContactLinks {
  mailto: string;
  whatsapp: string;
}

export type CurrentFor = (href: string) => 'page' | 'true' | undefined;

export default function Header({
  projectCount,
  govSlugs,
  links,
  availability,
}: {
  projectCount: number;
  govSlugs: string[];
  links: ContactLinks;
  availability: string;
}) {
  const t = useTranslations('nav');
  const ta = useTranslations('a11y');
  const pathname = usePathname();
  const locale = useLocale();

  // The menu is open "at" one page. Navigating (or switching language)
  // changes `here`, which closes it without an effect.
  const here = `${locale}:${pathname}`;
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === here;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setOpenAt(null), []);

  // Close the sheet if the viewport grows past the nav breakpoint.
  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia('(min-width: 56.25rem)');
    const onChange = () => {
      if (mq.matches) setOpenAt(null);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [menuOpen]);

  // trailingSlash: true makes usePathname() return '/about/'. Compare without
  // the slash. Case studies of both tracks live at /work/<slug>: mark the
  // index of the project's own track.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const caseSlug = path.startsWith('/work/') ? path.slice('/work/'.length) : null;
  const caseTrack = caseSlug ? (govSlugs.includes(caseSlug) ? 'government' : 'lab') : undefined;
  const currentFor: CurrentFor = (href) => {
    if (path === href) return 'page';
    if (caseTrack === 'government' && href === '/work') return 'true';
    if (caseTrack === 'lab' && href === '/lab') return 'true';
    return undefined;
  };

  const nav = [
    { href: '/work', label: t('work') },
    { href: '/lab', label: t('lab') },
    { href: '/about', label: t('about') },
    { href: '/cv', label: t('cv') },
  ];
  const all = [...nav, { href: '/contact', label: t('contact') }];
  const palettePages = [{ href: '/', label: t('home') }, ...all];

  return (
    <header
      id="site-header"
      data-site-chrome
      data-menu-open={menuOpen ? '' : undefined}
      // Anchored during view transitions (globals.css): the page moves, the header doesn't.
      className="site-header sticky top-0 z-50 bg-paper [view-transition-name:site-header]"
    >
      <div className="mx-auto flex h-header w-full max-w-page items-center gap-4 px-gutter">
        <Link
          href="/"
          className="-ml-1 inline-flex min-h-touch shrink-0 items-center gap-2.5 px-1 text-ink no-underline"
        >
          <BrandMark className="size-7" />
          <span className="font-heading text-[1.1875rem] font-[450] leading-none">AFM Studio</span>
        </Link>

        <nav aria-label={ta('main_nav')} className="ml-auto hidden items-center nav:flex">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={currentFor(href)}
              className="nav-item inline-flex min-h-touch items-center px-3 text-small font-medium text-ink no-underline"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/contact"
            aria-current={currentFor('/contact')}
            className={cx(buttonClasses({ variant: 'secondary', size: 'sm' }), 'ml-2 aria-[current=page]:bg-sunk')}
          >
            {t('contact')}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1 nav:ml-2 nav:gap-2">
          {/* One palette instance for every width: two would each bind ⌘K. */}
          <CommandPalette projectCount={projectCount} pages={palettePages} links={links} />
          <div className="hidden nav:block">
            <LocaleSwitcher />
          </div>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpenAt(menuOpen ? null : here)}
            aria-label={menuOpen ? ta('close_menu') : ta('open_menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="inline-flex size-11 items-center justify-center rounded-control text-ink transition-colors hover:bg-sunk nav:hidden"
          >
            {menuOpen ? <CloseIcon className="size-5.5" /> : <MenuIcon className="size-5.5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <MobileMenu
          items={all}
          currentFor={currentFor}
          links={links}
          availability={availability}
          onClose={closeMenu}
          toggleRef={toggleRef}
        />
      )}
    </header>
  );
}
```

`components/MobileMenu.tsx` (new):

```tsx
'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { cx } from '@/lib/cx';
import HoverPrefetchLink from './HoverPrefetchLink';
import LocaleSwitcher from './LocaleSwitcher';
import { buttonClasses } from './ui/Button';
import type { ContactLinks, CurrentFor } from './Header';

/**
 * Below 900px: a full sheet under the header (DESIGN-SPEC §6.11). Modal
 * while open: Escape closes it and returns focus to the toggle, Tab cycles
 * toggle → sheet → toggle, the page behind is inert and doesn't scroll.
 * It enters with the `sheet` motion (#mobile-nav in globals.css) and leaves
 * at once.
 */
export default function MobileMenu({
  items,
  currentFor,
  links,
  availability,
  onClose,
  toggleRef,
}: {
  items: { href: string; label: string }[];
  currentFor: CurrentFor;
  links: ContactLinks;
  availability: string;
  onClose: () => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations('nav');
  const ta = useTranslations('a11y');
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const focusables = () => Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const cycle = [toggleRef.current, ...focusables()].filter((el): el is HTMLElement => el !== null);
      if (cycle.length === 0) return;
      const first = cycle[0];
      const last = cycle[cycle.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    focusables()[0]?.focus();
    // inert removes the page behind from focus AND from the accessibility tree.
    const behind = [document.getElementById('main'), document.getElementById('site-footer')];
    behind.forEach((el) => el?.setAttribute('inert', ''));
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      behind.forEach((el) => el?.removeAttribute('inert'));
    };
  }, [onClose, toggleRef]);

  return (
    <nav
      ref={ref}
      id="mobile-nav"
      aria-label={ta('main_nav')}
      className="fixed inset-x-0 bottom-0 top-header z-40 overflow-y-auto bg-paper nav:hidden"
    >
      <div className="mx-auto flex min-h-full w-full max-w-page flex-col px-gutter pb-8 pt-4">
        <ul className="border-t border-ink">
          {items.map(({ href, label }) => {
            const current = currentFor(href);
            return (
              <li key={href}>
                <HoverPrefetchLink
                  href={href}
                  aria-current={current}
                  onClick={onClose}
                  className={cx(
                    'flex min-h-14 items-center border-b border-l-2 border-b-line pl-4 font-heading text-[1.875rem] leading-tight text-ink no-underline',
                    current ? 'border-l-ink' : 'border-l-transparent'
                  )}
                >
                  {label}
                </HoverPrefetchLink>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 grid gap-3">
          <HoverPrefetchLink href="/cv" onClick={onClose} className={buttonClasses({ size: 'lg', block: true })}>
            {t('view_cv')}
          </HoverPrefetchLink>
          <a href={links.mailto} className={buttonClasses({ variant: 'secondary', size: 'lg', block: true })}>
            {t('email')}
          </a>
          <a href={links.whatsapp} className={buttonClasses({ variant: 'secondary', size: 'lg', block: true })}>
            {t('whatsapp')}
          </a>
        </div>

        <LocaleSwitcher variant="segmented" className="mt-6" />

        <p className="mt-auto flex items-center gap-2 pt-8 text-small text-muted">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-live" />
          {availability}
        </p>
      </div>
    </nav>
  );
}
```

`app/globals.css`:

- Replace the whole LEGACY block, from the comment line `/* ---------------------------------------------------- LEGACY, until phase 3` down to and including the rule `.nav-link[aria-current]::after { transform: scaleX(1); }`, with:

```css
  /* ---------------------------------------------------- header nav items
     1px underline on hover; 2px on the current page (aria-current page or
     true: a case study marks its track's index). */
  .nav-item { position: relative; }
  .nav-item::after {
    content: "";
    position: absolute;
    left: 0.75rem;
    right: 0.75rem;
    bottom: 0.625rem;
    height: 1px;
    background-color: currentColor;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-hover) var(--ease-standard);
  }
  .nav-item:hover::after { transform: scaleX(1); }
  .nav-item[aria-current]::after { transform: scaleX(1); height: 2px; }
```

- In the `@theme` block, replace

```css
  --spacing-page-top: 7rem;       /* clears today's fixed header; phase 3 sets 3rem when the header becomes sticky */
  --spacing-hero-top: 8rem;       /* idem, phase 3 sets 4rem */
```

with

```css
  --spacing-page-top: 3rem;       /* first line of a page below the sticky header */
  --spacing-hero-top: 4rem;
```

`app/[locale]/layout.tsx`:

- Replace `import { SITE_URL, SITE_NAME, PERSON } from '@/lib/site';` with `import { CONTACT, PERSON, SITE_NAME, SITE_URL } from '@/lib/site';`.
- After the line `const t = await getTranslations({ locale, namespace: 'a11y' });` add:

```tsx
  // Strings the header's client parts need from server-only namespaces.
  const tc = await getTranslations({ locale, namespace: 'contact' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const contactLinks = {
    mailto: `mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('email_subject'))}`,
    whatsapp: `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(tc('whatsapp_message'))}`,
  };
```

- Replace `<Header projectCount={projectCount} govSlugs={govSlugs} />` with

```tsx
          <Header
            projectCount={projectCount}
            govSlugs={govSlugs}
            links={contactLinks}
            availability={th('hero.availability')}
          />
```

### 4.3 Acceptance

At 1440 × 900 on the built site:

| URL | Desktop `aria-current` | Mobile sheet (390) marks |
| --- | --- | --- |
| `/en/` | none | none |
| `/en/about/` | About = `page` | About |
| `/en/contact/` | Contact button = `page` (sunk fill) | Contact |
| `/en/work/` | Work = `page` | Work |
| `/en/work/aksara/` | Work = `true` | Work |
| `/en/work/cubiq/` | Lab = `true` | Lab |
| `/id/lab/` | Lab = `page` | Lab |

- The current item has a 2 px ink underline; hovering another shows a 1 px underline growing from the left.
- The header is 64 px (60 px at 390), stays at the top while scrolling, has no hairline at scrollY 0 in Chrome and a full hairline from scrollY 96 (in a browser without scroll timelines it is always there).
- Header controls: brand, nav items, Contact, search, EN, ID at 1440; brand, search icon, menu icon at 390. Every one at least 44 px tall (search, menu, EN, ID also 44 px wide). Nothing wraps at 900 px in ID ("Karya Lab Tentang CV [Kontak] [search] EN / ID").
- Mobile sheet: covers everything under the header; nav items in Newsreader 30 px, 56 px rows, the current one with a 2 px ink rule on its left; View CV (ink, full width), Email and Chat on WhatsApp (outlined); the English | Bahasa Indonesia segments; the availability line with an olive dot at the bottom. Esc closes it and focus returns to the menu button; Tab cycles inside; the page behind doesn't scroll. Choosing "Bahasa Indonesia" opens the same page in ID with the sheet closed.
- First line of `/en/work/` sits the same distance under the header as in the "before" screenshot (± 4 px).

### 4.4 Verify

```bash
npm run build && (python3 -m http.server 4173 -d out >/dev/null 2>&1 &) ; sleep 1
# from the repo root: require("playwright") is the devDependency from 08 Part A
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const u of ["/en/", "/en/about/", "/en/contact/", "/en/work/", "/en/work/aksara/", "/en/work/cubiq/", "/id/lab/"]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto("http://127.0.0.1:4173" + u);
    if (w < 900) await p.click("button[aria-controls=mobile-nav]");
    const cur = await p.$$eval("#site-header [aria-current]", (els) => els.filter((e) => !e.hasAttribute("hreflang")).map((e) => e.textContent.trim() + "=" + e.getAttribute("aria-current")));
    const small = await p.$$eval("#site-header a, #site-header button", (els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return (e.textContent || e.getAttribute("aria-label")).trim().slice(0, 16) + " " + Math.round(r.width) + "x" + Math.round(r.height); }).filter((s) => +s.split("x").pop() < 44));
    console.log(w, u, cur.join(", ") || "-", small.length ? "SMALL: " + small.join("; ") : "targets ok");
    await p.close();
  }
  await b.close();
})();'
```

---

## Task 5 — The ⌘K palette and its index (commit 2: the new Header passes it `links`)

### 5.1 What

DESIGN-SPEC §6.12. A native `<dialog class="pop">`: `bg-sheet border border-line rounded-dialog`, 640 px wide at 12vh, backdrop paper at 80% (no blur); full screen with a 44 px Close button below 640 px. Opened by the header button (animated `pop`) or ⌘K / Ctrl K (instant); Esc closes instantly. It **opens on what a recruiter wants**, before any typing:

1. **Quick actions**: View CV, Copy email address, Chat on WhatsApp, Switch to {other language}.
2. **Government systems**: all of them in `/work` order, each with its `StatusMark`.
3. **Lab picks**: the first 6 lab projects of `showcase.selected`.
4. **Pages**: Home, Work, Lab, About, CV, Contact.

Typing filters: matching actions, then up to 12 projects ranked title-first (start of a word before the middle of one), then matching pages. Matched letters in titles get an ink underline (`<mark>`, no background). No match: "Nothing matches “{q}”. Try a topic…" with a folio strip under it and a "Browse the lab" row that opens `/lab?q=<query>`.

The index is **not** in the page HTML. It is the static file phase 2 writes, `/<locale>/search-index.json`, fetched once on the first hover, focus or open of the search button (phase 2's behaviour, kept). This phase widens each entry with what the palette shows (status key and its localised label, year, selected rank, icon), so the file and its type move to `lib/search-index.ts` (client-safe: it imports only types from `lib/project.ts`). `SearchEntry` replaces 02's `PaletteProject` and is frozen in CONTRACTS §3.9. Navigation from the palette passes `transitionTypes: ['instant']`, so the old page doesn't fade (keyboard actions are instant, DESIGN-SPEC §7.1 rule 7).

### 5.2 How

`lib/search-index.ts` (new):

```ts
import type { CardDTO, StatusKey, Track } from './project';

/**
 * One row of /<locale>/search-index.json (app/[locale]/search-index.json/route.ts),
 * fetched by the ⌘K palette on first use. Keep it small: about 57 rows.
 */
export interface SearchEntry {
  slug: string;
  title: string;
  tagline: string;
  track: Track;
  /** Lower-cased title, tagline, stack, skills, tags: for matching only. */
  terms: string;
  year: string;
  /** dto.status.key */
  status: StatusKey;
  /** dto.status.label: already localised (the file is per locale), statusNote first. */
  statusLabel: string;
  /** Position in showcase.selected, or null. */
  selectedRank: number | null;
  icon: string | null;
}

export function toSearchEntry(p: CardDTO): SearchEntry {
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    track: p.track,
    terms: p.terms,
    year: p.year,
    status: p.status.key,
    statusLabel: p.status.label,
    selectedRank: p.selectedRank,
    icon: p.icon,
  };
}
```

`app/[locale]/search-index.json/route.ts` (replace the whole file):

```ts
import { routing } from '@/i18n/routing';
import { getProjectSummaries } from '@/lib/content';
import { toSearchEntry, type SearchEntry } from '@/lib/search-index';

// Written to out/<locale>/search-index.json at build time. The ⌘K palette
// fetches it on first use instead of every page carrying the whole index.
// Order: government systems in /work order, then lab (getProjectSummaries).
export const dynamic = 'force-static';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const index: SearchEntry[] = getProjectSummaries(locale).map(toSearchEntry);
  return Response.json(index);
}
```

`components/CommandPalette.tsx` (replace the whole file):

```tsx
'use client';

import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { CONTACT } from '@/lib/site';
import { cx } from '@/lib/cx';
import type { SearchEntry } from '@/lib/search-index';
import StatusMark from './StatusMark';
import TrackMark from './TrackMark';
import { buttonClasses } from './ui/Button';
import { SearchIcon } from './ui/icons';
import type { ContactLinks } from './Header';

type Group = 'actions' | 'gov' | 'lab' | 'results' | 'pages';
type Item =
  | { kind: 'action'; key: string; group: 'actions'; label: string; terms: string; run: () => void }
  | { kind: 'page'; key: string; group: 'pages'; label: string; href: string }
  | { kind: 'project'; key: string; group: 'gov' | 'lab' | 'results'; entry: SearchEntry };

const MAX_RESULTS = 12;
const LAB_PICKS = 6;
// Navigations from the palette start from the keyboard: no exit fade.
const INSTANT = { transitionTypes: ['instant'] };

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function startsWord(text: string, term: string): boolean {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}`, 'iu').test(text);
}

/** Title before tagline; the start of a word before the middle of one. */
function rank(e: SearchEntry, term: string): number {
  if (startsWord(e.title, term)) return 0;
  if (e.title.toLowerCase().includes(term)) return 1;
  if (startsWord(e.tagline, term) || startsWord(e.terms, term)) return 2;
  return 3;
}

function highlight(text: string, terms: string[]): ReactNode {
  if (terms.length === 0) return text;
  const re = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'giu');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-transparent text-inherit underline decoration-2 underline-offset-[0.2em]">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function ProjectIcon({ entry }: { entry: SearchEntry }) {
  if (entry.icon) {
    return <Image src={entry.icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded-control" />;
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center bg-band font-heading text-[0.9375rem] leading-none text-band-text"
    >
      {entry.title.charAt(0)}
    </span>
  );
}

/**
 * ⌘K / Ctrl K: search every project and page, and the four things a
 * recruiter comes for. A native <dialog> opened with showModal(), so focus
 * containment, Escape and the inert page come from the browser.
 */
export default function CommandPalette({
  projectCount,
  pages,
  links,
}: {
  projectCount: number;
  pages: { href: string; label: string }[];
  links: ContactLinks;
}) {
  const t = useTranslations('palette');
  const tn = useTranslations('nav');
  const ta = useTranslations('a11y');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const requested = useRef(false);
  // Platform only affects the hint label; the shortcut accepts both keys.
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => true
  );

  // The index is a static file per locale, fetched on first hover, focus or open.
  const loadIndex = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    setLoading(true);
    fetch(`/${locale}/search-index.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: SearchEntry[]) => setEntries(data))
      .catch(() => {
        requested.current = false;
      })
      .finally(() => setLoading(false));
  }, [locale]);

  const open = useCallback(
    (viaKeyboard: boolean) => {
      const d = dialog.current;
      if (!d) return;
      loadIndex();
      setQuery('');
      setActive(0);
      // data-instant switches the pop transition off (globals.css). Set on the
      // element directly so it is in place before showModal() paints.
      if (viaKeyboard) d.dataset.instant = '';
      else delete d.dataset.instant;
      d.showModal();
      input.current?.focus();
    },
    [loadIndex]
  );

  const close = useCallback((instant = false) => {
    const d = dialog.current;
    if (!d?.open) return;
    if (instant) d.dataset.instant = '';
    else delete d.dataset.instant;
    d.close();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.current?.open) close(true);
        else open(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const navigate = useCallback(
    (href: string) => {
      close(true);
      router.push(href, INSTANT);
    },
    [close, router]
  );

  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;
  const otherLanguage = ta(other === 'id' ? 'language_id' : 'language_en');

  const actions = useMemo<Item[]>(
    () => [
      {
        kind: 'action',
        key: 'a-cv',
        group: 'actions',
        label: tn('view_cv'),
        terms: `cv resume ${tn('view_cv')}`.toLowerCase(),
        run: () => navigate('/cv'),
      },
      {
        kind: 'action',
        key: 'a-email',
        group: 'actions',
        label: t('copy_email'),
        terms: `email mail contact ${t('copy_email')} ${CONTACT.email}`.toLowerCase(),
        run: () => {
          navigator.clipboard
            .writeText(CONTACT.email)
            .then(() => setAnnounce(t('copied')))
            .catch(() => setAnnounce(CONTACT.email));
          close(true);
        },
      },
      {
        kind: 'action',
        key: 'a-wa',
        group: 'actions',
        label: tn('whatsapp'),
        terms: `whatsapp wa chat ${tn('whatsapp')}`.toLowerCase(),
        run: () => {
          close(true);
          window.location.href = links.whatsapp;
        },
      },
      {
        kind: 'action',
        key: 'a-locale',
        group: 'actions',
        label: ta('switch_to', { language: otherLanguage }),
        terms: `language bahasa english indonesia ${otherLanguage}`.toLowerCase(),
        run: () => {
          close(true);
          router.replace(pathname, { locale: other, ...INSTANT });
        },
      },
    ],
    [t, tn, ta, navigate, close, links.whatsapp, otherLanguage, router, pathname, other]
  );

  const terms = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const trimmed = query.trim();

  const { items, noResults } = useMemo(() => {
    const list = entries ?? [];
    const pageItems: Item[] = pages
      .filter((p) => terms.every((term) => p.label.toLowerCase().includes(term)))
      .map((p): Item => ({ kind: 'page', key: `p-${p.href}`, group: 'pages', label: p.label, href: p.href }));

    if (terms.length === 0) {
      const gov = list
        .filter((e) => e.track === 'government')
        .map((e): Item => ({ kind: 'project', key: `g-${e.slug}`, group: 'gov', entry: e }));
      const lab = list
        .filter((e) => e.track === 'lab' && e.selectedRank !== null)
        .sort((a, b) => (a.selectedRank ?? 0) - (b.selectedRank ?? 0))
        .slice(0, LAB_PICKS)
        .map((e): Item => ({ kind: 'project', key: `l-${e.slug}`, group: 'lab', entry: e }));
      return { items: [...actions, ...gov, ...lab, ...pageItems], noResults: false };
    }

    const actionItems = actions.filter(
      (a) => a.kind === 'action' && terms.every((term) => a.terms.includes(term))
    );
    const results = list
      .filter((e) => {
        const haystack = `${e.title} ${e.tagline} ${e.terms}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      })
      .map((e) => ({ e, score: terms.reduce((sum, term) => sum + rank(e, term), 0) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, MAX_RESULTS)
      .map(({ e }): Item => ({ kind: 'project', key: `r-${e.slug}`, group: 'results', entry: e }));
    const empty = results.length === 0 && entries !== null;
    const browse: Item[] = empty
      ? [{ kind: 'page', key: 'p-browse', group: 'pages', label: t('browse_lab'), href: `/lab?q=${encodeURIComponent(trimmed)}` }]
      : [];
    return { items: [...actionItems, ...results, ...browse, ...pageItems], noResults: empty };
  }, [entries, pages, terms, actions, t, trimmed]);

  const activate = (item: Item) => {
    if (item.kind === 'action') item.run();
    else if (item.kind === 'page') navigate(item.href);
    else navigate(`/work/${item.entry.slug}`);
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      activate(items[active]);
    }
  };

  useEffect(() => {
    document.getElementById(`palette-item-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    if (!announce) return;
    const id = window.setTimeout(() => setAnnounce(''), 2500);
    return () => window.clearTimeout(id);
  }, [announce]);

  const groupLabel: Record<Group, string> = {
    actions: t('quick_actions'),
    gov: t('gov'),
    lab: t('lab_picks'),
    results: t('projects'),
    pages: t('pages'),
  };
  let lastGroup: Group | null = null;

  return (
    <>
      <button
        type="button"
        onClick={() => open(false)}
        onMouseEnter={loadIndex}
        onFocus={loadIndex}
        aria-label={t('open')}
        aria-haspopup="dialog"
        className="inline-flex size-11 items-center justify-center gap-2 rounded-control text-ink transition-colors hover:bg-sunk nav:size-auto nav:min-h-touch nav:min-w-touch nav:border nav:border-line-strong nav:px-2.5 nav:text-muted nav:hover:border-ink nav:hover:bg-transparent nav:hover:text-ink"
      >
        <SearchIcon className="size-[1.125rem] shrink-0" />
        <span className="hidden text-small search:inline">{tn('search')}</span>
        <kbd className="hidden search:pointer-fine:inline">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label={t('open')}
        onCancel={() => {
          // Escape: keyboard, so instant.
          if (dialog.current) dialog.current.dataset.instant = '';
        }}
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself.
          if (e.target === dialog.current) close(false);
        }}
        className="pop w-[min(40rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-dialog border border-line bg-sheet p-0 text-ink max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:rounded-none max-sm:border-0 max-sm:open:flex max-sm:open:flex-col"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink">
          <SearchIcon className="size-4 shrink-0 text-subtle" />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-autocomplete="list"
            aria-activedescendant={items[active] ? `palette-item-${active}` : undefined}
            aria-label={t('open')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={t('placeholder_v2', { count: projectCount })}
            autoComplete="off"
            spellCheck={false}
            // The wrapper row carries the visible focus (focus-within above).
            className="h-14 w-full bg-transparent text-ui text-ink placeholder:text-subtle focus:outline-none"
          />
          <button
            type="button"
            onClick={() => close(false)}
            className={cx(buttonClasses({ variant: 'quiet', size: 'sm' }), 'shrink-0 sm:hidden')}
          >
            {t('close')}
          </button>
        </div>

        <ul
          id="palette-list"
          role="listbox"
          aria-label={t('open')}
          className="max-h-[55vh] overflow-y-auto p-2 max-sm:max-h-none max-sm:flex-1"
        >
          {loading && entries === null && (
            <li role="presentation" className="px-3 py-2.5 text-small text-muted">
              {t('loading')}
            </li>
          )}
          {noResults && (
            <li role="presentation">
              <p className="flex items-start gap-2 px-3 pb-4 pt-5 text-body text-ink">
                <SearchIcon className="mt-1 size-4 shrink-0" />
                {t('no_results_v2', { q: trimmed })}
              </p>
              <div aria-hidden="true" className="relative h-12 overflow-hidden text-ink">
                <span className="pattern-folio inset-0 opacity-6 [--tile:6rem]" />
              </div>
            </li>
          )}
          {items.map((item, i) => {
            const header = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <li key={item.key} role="presentation">
                {header && <p className="px-3 pb-1.5 pt-3 text-label text-subtle">{groupLabel[item.group]}</p>}
                <div
                  id={`palette-item-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => activate(item)}
                  className="flex min-h-touch cursor-pointer items-center gap-3 rounded-control px-3 py-2 aria-selected:bg-sunk"
                >
                  {item.kind === 'project' ? (
                    <>
                      <ProjectIcon entry={item.entry} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-body leading-snug text-ink">{highlight(item.entry.title, terms)}</span>
                        <span className="block truncate text-small text-muted">{item.entry.tagline}</span>
                      </span>
                      {item.group === 'gov' ? (
                        <StatusMark
                          status={item.entry.status}
                          label={item.entry.statusLabel}
                          className="shrink-0 max-sm:hidden"
                        />
                      ) : (
                        <span className="flex shrink-0 items-center gap-2 text-label text-subtle max-sm:hidden">
                          <TrackMark track={item.entry.track} />
                          {item.entry.track === 'government' ? tn('work') : tn('lab')} · {item.entry.year}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true" className="size-7 shrink-0" />
                      <span className="flex-1 text-body text-ink">{item.label}</span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <p className="border-t border-line px-4 py-2.5 text-label text-subtle max-sm:hidden pointer-coarse:hidden">
          {t('hint')}
        </p>
      </dialog>

      <p role="status" className="sr-only">
        {announce}
      </p>
    </>
  );
}
```

### 5.3 Acceptance

- `node -e "const a=require('./out/id/search-index.json');console.log(a.length, Object.keys(a[0]).join(','))"` prints `57 slug,title,tagline,track,terms,year,status,statusLabel,selectedRank,icon`, and the first 10 rows are government systems in `/work` order (`showcase.work`: daily-taqwa first).
- `node -e "const a=require('./out/id/search-index.json');console.log(a.slice(0,10).map(e=>e.status+':'+e.statusLabel).join(' | '))"` prints Indonesian labels, for example `internal:Perlu login` for Daily Taqwa and `unreleased:Menunggu kredensial Kemenkeu` for Dashboard SAKTI (its statusNote). `grep -c "status_" out/en/search-index.json` prints `0`.
- `grep -c '"terms"' out/en/about/index.html` prints `0`.
- On `/en/about/` at 1440: no request for `search-index.json` on load; one on hovering the search button; none more after opening, closing and reopening.
- ⌘K opens the palette with no transition (screenshot 50 ms after the key shows it fully drawn); clicking the button opens it with the 220 ms `pop`. Esc closes instantly. With the query empty the groups are, in order: Quick actions (4), Government systems (10, each with glyph + status word), Lab picks (6), Pages (6).
- Type `rain`: Pola Hujan ranks first, "rain" is underlined in its title. Type `cv`: "View CV" is the first row; Enter opens `/en/cv/` with no fade (`instant`). Type `zzzz`: the no-results text, the folio strip, and "Browse the lab" (Enter opens `/en/lab/?q=zzzz`).
- "Copy email address" closes the palette and a screen reader hears "Email address copied". "Switch to Bahasa Indonesia" on `/en/work/aksara/` opens `/id/work/aksara/`.
- At 390: the palette fills the screen, "Close" (44 px) is next to the input, the hint line is hidden.
- `Tab` into the input shows a 2 px ink inset ring on the search row.

---

## Task 6 — The back cover (commit 3)

### 6.1 What

DESIGN-SPEC §5.13 and §6.13. The ink band (`bg-band`) is the footer on every page, `mt-section` below the content (the old footer's `mt-24` and three columns go). Four variants, chosen by path:

| Path | Variant | Contents |
| --- | --- | --- |
| `/` | `home` | portrait (cols 1–3) + question, sub, reply line, channels (cols 5–12); colophon; foot row |
| `/work`, `/work/<slug>` | `work` | compact: `case_study.cta_title` / `cta_body`, reply line, channels (cols 1–9); foot row |
| `/lab`, `/about`, `/cv` | `page` | compact with `home.cta.title` / `home.cta.subtitle`; foot row |
| `/contact` | `minimal` | foot row only (the page itself is the channels) |

> The `minimal` variant on `/contact` is this phase's call (DESIGN-SPEC is silent; repeating the channels under the contact page's own channels says everything twice). To switch: in `components/BackCoverSwitch.tsx`, return `'page'` for `/contact`.

**Data sources** (no number or string is typed into the component):

| Part | Source |
| --- | --- |
| Question / sub | `home.cta.title` + `home.cta.subtitle` (home, page); `case_study.cta_title` + `case_study.cta_body` (work) |
| Reply line | `contact.reply_line`, with `<clock>` → `LocalTime` (Asia/Makassar) |
| Email | `CONTACT.email` (`lib/site.ts`), `mailto:` with `contact.email_subject`; Copy button (`contact.copy`, `copied`, `copied_announcement`, `copy_failed`) |
| WhatsApp | `CONTACT.whatsapp` → `https://wa.me/<n>?text=<contact.whatsapp_message>`; shown as `CONTACT.whatsappDisplay`, never wrapping; aside `contact.wa_aside` |
| CV | `/cv` (`contact.cv_view`); aside link `CONTACT.cvPdf` (`contact.cv_pdf`) |
| Channel order | EN: Email, WhatsApp, CV. ID: WhatsApp, Email, CV |
| Portrait | `public/images/about/photo.jpg` (941 × 941), 4:5 crop, `scale(1.6)` from `52% 14%`, alt `footer.portrait_alt`, caption `footer.portrait_caption` |
| Colophon | `footer.colophon_title`; `home.process.note`; `footer.colophon_facts` with `{count}` = `getAllProjects(locale).length` and `{date}` = the newest `source.generated` in any manifest, formatted long (`en-GB` "1 October 2026", `id-ID` "1 Oktober 2026") |
| Foot row | pages (`nav.*`, `HoverPrefetchLink`), LinkedIn / GitHub / TikTok (`SOCIALS`, same tab), `LocaleSwitcher variant="full"`, `footer.copyright` (`{year}` = build year), `footer.back_top` → `#top` |

### 6.2 How

`components/BackCoverSwitch.tsx` (new):

```tsx
'use client';

import type { ReactNode } from 'react';
import { usePathname } from '@/i18n/navigation';

export type BackCoverVariant = 'home' | 'work' | 'page' | 'minimal';

export function variantFor(pathname: string): BackCoverVariant {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (path === '' || path === '/') return 'home';
  if (path === '/contact') return 'minimal';
  if (path === '/work' || path.startsWith('/work/')) return 'work';
  return 'page';
}

/**
 * The layout renders every variant on the server (BackCover.tsx); this picks
 * the one for the current path. Static export prerenders each page with its
 * own pathname, so the HTML is right before JavaScript, and client-side
 * navigation switches variants without a request.
 */
export default function BackCoverSwitch({ variants }: { variants: Record<BackCoverVariant, ReactNode> }) {
  const pathname = usePathname();
  return (
    <footer
      id="site-footer"
      data-site-chrome
      data-tone="band"
      className="mt-section bg-band text-band-muted"
    >
      {variants[variantFor(pathname)]}
    </footer>
  );
}
```

`components/BackCover.tsx` (new):

```tsx
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { getAllProjects } from '@/lib/content';
import { CONTACT, SOCIALS } from '@/lib/site';
import { cx } from '@/lib/cx';
import BackCoverSwitch from './BackCoverSwitch';
import CopyButton from './CopyButton';
import HoverPrefetchLink from './HoverPrefetchLink';
import LocalTime from './LocalTime';
import LocaleSwitcher from './LocaleSwitcher';
import { Container } from './ui/Container';

// One channel row: label | value | action-or-aside. Below 640px the value
// takes its own line and an aside drops under it ("k btn" / "v btn" / "a a").
const ROW =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-b border-line-band py-3.5 last:border-b-0 sm:min-h-16 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:py-2';
const DT = 'col-start-1 row-start-1 text-label text-band-subtle';
const DD =
  'col-start-1 row-start-2 font-heading text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] leading-tight text-band-text sm:col-start-2 sm:row-start-1';
const DD_LINK =
  'underline decoration-1 decoration-band-text/40 underline-offset-[0.2em] transition-[text-decoration-color] duration-(--dur-hover) hover:decoration-band-text';
const ACTION = 'col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1';
const ASIDE = 'col-span-2 row-start-3 text-label font-normal text-band-subtle sm:col-span-1 sm:col-start-3 sm:row-start-1';
const FOOT_LINK =
  'inline-flex min-h-touch min-w-touch items-center justify-center px-2 text-band-text no-underline underline-offset-[0.25em] hover:underline';

/**
 * The back cover: the one ink band, on every page (DESIGN-SPEC §5.13, §6.13).
 * Server component: reads the manifests for the colophon. Rendered once by
 * the locale layout, outside <main>, so it stays the page's contentinfo.
 */
export default async function BackCover({ locale }: { locale: string }) {
  const [t, tc, th, tcs, tn] = await Promise.all([
    getTranslations({ locale, namespace: 'footer' }),
    getTranslations({ locale, namespace: 'contact' }),
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'case_study' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  const projects = getAllProjects(locale);
  const newest = projects
    .map((p) => p.source?.generated)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  const newestText = newest
    ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${newest}T00:00:00Z`))
    : null;
  // Build time is "now" for a static site; the year moves on with each deploy.
  const year = new Date().getFullYear();

  const email = (
    <div key="email" className={ROW}>
      <dt className={DT}>{tc('email_label')}</dt>
      <dd className={cx(DD, '[overflow-wrap:anywhere]')}>
        <a className={DD_LINK} href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(tc('email_subject'))}`}>
          {CONTACT.email}
        </a>
      </dd>
      <div className={ACTION}>
        <CopyButton
          tone="band"
          value={CONTACT.email}
          copyLabel={tc('copy')}
          copiedLabel={tc('copied')}
          announcement={tc('copied_announcement')}
          failedLabel={tc('copy_failed')}
        />
      </div>
    </div>
  );
  const whatsapp = (
    <div key="whatsapp" className={ROW}>
      <dt className={DT}>{tc('whatsapp_label')}</dt>
      <dd className={DD}>
        <a
          className={cx(DD_LINK, 'whitespace-nowrap')}
          href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(tc('whatsapp_message'))}`}
        >
          {CONTACT.whatsappDisplay}
        </a>
      </dd>
      <span className={ASIDE}>{tc('wa_aside')}</span>
    </div>
  );
  const cv = (
    <div key="cv" className={ROW}>
      <dt className={DT}>{tn('cv')}</dt>
      <dd className={DD}>
        <HoverPrefetchLink href="/cv" className={DD_LINK}>
          {tc('cv_view')}
        </HoverPrefetchLink>
      </dd>
      <a href={CONTACT.cvPdf} className={cx(ASIDE, 'inline-flex min-h-touch items-center text-band-muted underline-offset-[0.2em] hover:underline')}>
        {tc('cv_pdf')}
      </a>
    </div>
  );
  // Indonesian readers reach for WhatsApp first.
  const channels = locale === 'id' ? [whatsapp, email, cv] : [email, whatsapp, cv];

  const body = (title: string, sub: string, compact: boolean) => (
    <div className={compact ? 'col-span-12 lg:col-span-9' : 'col-span-12 sm:col-span-8 sm:col-start-5'}>
      <h2 className="max-w-[18ch] font-heading text-part text-band-text">{title}</h2>
      <p className="mt-4.5 max-w-[36rem] text-lead">{sub}</p>
      <p className="mt-3 text-small text-band-subtle">
        {tc.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })}
      </p>
      <dl className="mt-8 border-t border-line-band">{channels}</dl>
    </div>
  );

  const main = (title: string, sub: string, compact: boolean) => (
    <div className="grid grid-cols-12 items-start gap-x-col-gap gap-y-6 pb-[clamp(2.5rem,2rem+2vw,3.5rem)] pt-[clamp(3.5rem,2.4rem+4.4vw,6rem)]">
      {!compact && (
        <figure className="col-span-6 sm:col-span-4 lg:col-span-3">
          <div className="relative aspect-[4/5] overflow-hidden bg-band-raised">
            <Image
              src="/images/about/photo.jpg"
              alt={t('portrait_alt')}
              width={941}
              height={941}
              loading="lazy"
              className="absolute inset-0 h-full w-full origin-[52%_14%] scale-160 object-cover object-[50%_0%]"
            />
          </div>
          <figcaption className="mt-3 text-label font-normal text-band-subtle">{t('portrait_caption')}</figcaption>
        </figure>
      )}
      {body(title, sub, compact)}
    </div>
  );

  const colophon = (
    <div className="grid grid-cols-12 items-start gap-x-col-gap border-t border-line-band py-8">
      <h3 className="col-span-12 text-label text-band-subtle lg:col-span-3">{t('colophon_title')}</h3>
      <p className="col-span-12 mt-3 font-heading text-lead text-band-muted lg:col-span-6 lg:col-start-5 lg:mt-0">
        {th('process.note')}
      </p>
      <p className="col-span-12 mt-3 text-label font-normal text-band-subtle lg:col-span-8 lg:col-start-5">
        {newestText
          ? t('colophon_facts', { count: projects.length, date: newestText })
          : t('colophon_facts_nodate', { count: projects.length })}
      </p>
    </div>
  );

  const pages = [
    { href: '/work', label: tn('work') },
    { href: '/lab', label: tn('lab') },
    { href: '/about', label: tn('about') },
    { href: '/cv', label: tn('cv') },
    { href: '/contact', label: tn('contact') },
  ];
  const foot = (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-1 border-t border-line-band pb-6 pt-4 text-small">
      <nav aria-label={t('links_title')} className="-ml-2 flex flex-wrap">
        {pages.map(({ href, label }) => (
          <HoverPrefetchLink key={href} href={href} className={FOOT_LINK}>
            {label}
          </HoverPrefetchLink>
        ))}
      </nav>
      <nav aria-label={t('social_title')} className="flex flex-wrap">
        {SOCIALS.filter((s) => s.icon !== 'email').map(({ href, label }) => (
          <a key={href} href={href} rel="noopener" className={FOOT_LINK}>
            {label}
          </a>
        ))}
      </nav>
      <span aria-hidden="true" className="flex-1 max-sm:hidden" />
      <LocaleSwitcher variant="full" tone="band" />
      <small className="text-label font-normal text-band-subtle">{t('copyright', { year })}</small>
      <a href="#top" className={FOOT_LINK}>
        {t('back_top')}
      </a>
    </div>
  );

  return (
    <BackCoverSwitch
      variants={{
        home: (
          <Container>
            {main(th('cta.title'), th('cta.subtitle'), false)}
            {colophon}
            {foot}
          </Container>
        ),
        work: (
          <Container>
            {main(tcs('cta_title'), tcs('cta_body'), true)}
            {foot}
          </Container>
        ),
        page: (
          <Container>
            {main(th('cta.title'), th('cta.subtitle'), true)}
            {foot}
          </Container>
        ),
        minimal: <Container>{foot}</Container>,
      }}
    />
  );
}
```

(`#top` needs no element: the HTML spec scrolls to the top of the document for that fragment.)

`source` comes through phase 2's `Project` type (it extends `ManifestV2`, which keeps `source?: { schema, generated, repo? }`). Manifests without `source` are skipped; never hardcode a date.

`app/[locale]/layout.tsx`:

- Replace `import Footer from '@/components/Footer';` with `import BackCover from '@/components/BackCover';`.
- Replace `          <Footer />` with `          <BackCover locale={locale} />`.

Delete `components/Footer.tsx` (`git rm components/Footer.tsx`).

### 6.3 Acceptance

At 1440 and 390, EN and ID:

- `/en/`: the band starts one `--section` below the content; portrait at left (4:5, cropped to the face), "Hiring, or have a project in mind?" in Newsreader, the sub, "It’s 14:05 in Nusantara (WITA, UTC+8)…" with the real WITA time after load; channels Email (with Copy), WhatsApp (+62 813-5505-6456 on one line at 390, aside under it), CV ("View the CV", aside "PDF, 2 pages"); the colophon ("57 projects, the newest added on 1 October 2026" today; check against the manifests); the foot row.
- `/id/`: channel order WhatsApp, Email, CV; "Sekarang pukul 14.05 di Nusantara…"; colophon "…pada 1 Oktober 2026…".
- `/en/work/` and `/en/work/aksara/`: compact band with "Hiring, or building something similar?"; no portrait, no colophon.
- `/en/lab/`, `/en/about/`, `/en/cv/`: compact with the home question. `/en/contact/`: the foot row only.
- Navigating client-side from `/en/` to `/en/work/` (header link) switches the band to the compact variant with no request for footer data.
- Every link and button in `#site-footer` is at least 44 px tall; Tab shows a paper-coloured focus ring on the band.
- `curl -s http://127.0.0.1:4173/en/ | grep -c 'id="site-footer"'` prints `1`, and the footer is a sibling of `<main>`, not inside it.
- Print preview of `/en/work/aksara/`: no band.

---

## Task 7 — The 404 (commit 4)

### 7.1 What

DESIGN-SPEC §6.9. Replace phase 0's minimal 404. GitHub Pages serves `out/404.html` for every unknown URL, in both languages, so the page decides its language from the URL it was served at:

- a 96 px band of folio marks at 6% ink (`pattern-folio`, `--tile: 12rem`: the top row of cells, with registration targets);
- the 56 px `BrandMark` whose brackets `register` once;
- a bilingual h1: "This page isn’t here." / "Halaman ini tidak ada.", the URL's language first and large, the other under it;
- "Did you mean {title}?" when the last path segment is within 3 edits (Levenshtein) of a project slug;
- links Home (the one filled button), Work, Lab, CV, Contact, in the URL's language;
- "Search the lab for “{q}”" with `q` = the last segment, dashes as spaces;
- `noindex`, `data-scroll-behavior="smooth"`.

No next-intl here (it renders outside every layout), so the strings are literals in both languages. The project titles for "Did you mean" come from the server: `app/global-not-found.tsx` is a server component, so it may import `getAllProjects` from `lib/content.ts` (server only, it reads `fs`) and pass a plain `slug → title` object to the client component as the `titles` prop. The client component itself imports nothing from `lib/content.ts`, not even types. The locale-dependent part is a client component that reads `location.pathname` with `useSyncExternalStore` (server snapshot `/en/`): the prerendered HTML is the English page, and the client re-renders it for `/id/…` URLs after hydration without a mismatch.

### 7.2 How

`components/NotFoundContent.tsx` (new):

```tsx
'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import BrandMark from './BrandMark';
import { buttonClasses } from './ui/Button';
import { textLinkClasses } from './ui/TextLink';

type Loc = 'en' | 'id';

const COPY = {
  en: {
    title: 'This page isn’t here.',
    guess: (link: ReactNode) => <>Did you mean {link}?</>,
    search: (q: string) => `Search the lab for “${q}”`,
    nav: 'Pages',
  },
  id: {
    title: 'Halaman ini tidak ada.',
    guess: (link: ReactNode) => <>Mungkin maksud Anda {link}?</>,
    search: (q: string) => `Cari “${q}” di lab`,
    nav: 'Halaman',
  },
} as const;

const PAGES: { path: string; en: string; id: string }[] = [
  { path: '', en: 'Home', id: 'Beranda' },
  { path: 'work/', en: 'Work', id: 'Karya' },
  { path: 'lab/', en: 'Lab', id: 'Lab' },
  { path: 'cv/', en: 'CV', id: 'CV' },
  { path: 'contact/', en: 'Contact', id: 'Kontak' },
];

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

const noop = () => () => {};

/**
 * The 404 body. The prerendered HTML is the English version (server
 * snapshot); in the browser it re-renders for the URL it was served at.
 */
export default function NotFoundContent({ titles }: { titles: Record<string, string> }) {
  const pathname = useSyncExternalStore(noop, () => window.location.pathname, () => '/en/');
  const loc: Loc = pathname.startsWith('/id/') ? 'id' : 'en';
  const other: Loc = loc === 'en' ? 'id' : 'en';

  useEffect(() => {
    document.documentElement.lang = loc;
  }, [loc]);

  let segment = '';
  try {
    segment = decodeURIComponent(pathname.split('/').filter(Boolean).pop() ?? '').toLowerCase();
  } catch {
    segment = '';
  }
  segment = segment.replace(/\.html?$/, '');
  const meaningful = segment !== '' && segment !== 'en' && segment !== 'id' && segment !== '404';

  let guess: string | null = null;
  if (meaningful) {
    let best = 4;
    for (const slug of Object.keys(titles)) {
      const d = levenshtein(segment, slug);
      if (d < best) {
        best = d;
        guess = slug;
      }
    }
  }
  const q = segment.replace(/[-_]+/g, ' ').trim();

  return (
    <main className="mx-auto w-full max-w-page px-gutter pb-section pt-12">
      <BrandMark register className="size-14" />

      <h1 className="mt-10 flex max-w-[22ch] flex-col gap-3 font-heading">
        <span lang={loc} className="text-display text-ink">
          {COPY[loc].title}
        </span>
        <span lang={other} className="text-h3 text-muted">
          {COPY[other].title}
        </span>
      </h1>

      {guess && (
        <p className="mt-8 text-lead text-prose">
          {COPY[loc].guess(
            <a href={`/${loc}/work/${guess}/`} className={textLinkClasses()}>
              {titles[guess]}
            </a>
          )}
        </p>
      )}

      <nav aria-label={COPY[loc].nav} className="mt-10 flex flex-wrap items-center gap-x-2 gap-y-3">
        {PAGES.map((p, i) => (
          <a
            key={p.path}
            href={`/${loc}/${p.path}`}
            className={i === 0 ? buttonClasses() : buttonClasses({ variant: 'quiet' })}
          >
            {p[loc]}
          </a>
        ))}
      </nav>

      {meaningful && q && (
        <p className="mt-6 text-body">
          <a href={`/${loc}/lab/?q=${encodeURIComponent(q)}`} className={textLinkClasses()}>
            {COPY[loc].search(q)}
          </a>
        </p>
      )}
    </main>
  );
}
```

`app/global-not-found.tsx` (replace the whole file):

```tsx
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { sans, serif, serifFallback } from './fonts';
import NotFoundContent from '@/components/NotFoundContent';
import { getAllProjects } from '@/lib/content';

/**
 * The one 404 for the whole static export (out/404.html), served by GitHub
 * Pages for every unknown URL in both languages. It renders outside every
 * layout: no next-intl, literal strings. Must return a full <html> document.
 */
export const metadata: Metadata = {
  title: 'Page not found · Halaman tidak ditemukan, AFM Studio',
  robots: { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#F3F3F0',
  colorScheme: 'light',
};

export default function GlobalNotFound() {
  // slug → title, for "Did you mean …?" (titles are the same in both languages).
  const titles = Object.fromEntries(getAllProjects('en').map((p) => [p.slug, p.title]));

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${serif.variable} ${sans.variable} ${serifFallback.variable}`}
      suppressHydrationWarning
    >
      <body>
        <div aria-hidden="true" className="relative h-24 overflow-hidden text-ink">
          <span className="pattern-folio inset-0 opacity-6 [--tile:12rem]" />
        </div>
        <NotFoundContent titles={titles} />
      </body>
    </html>
  );
}
```

### 7.3 Acceptance and verify

Serve `out/` with a 404 fallback (python's plain server doesn't use `404.html`):

```bash
npm run build
cat > "${TMPDIR:-/tmp}/serve404.py" <<'EOF'
import http.server, os, sys
root = sys.argv[1]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=root, **k)
    def send_error(self, code, message=None, explain=None):
        if code != 404: return super().send_error(code, message, explain)
        body = open(os.path.join(root, '404.html'), 'rb').read()
        self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
http.server.ThreadingHTTPServer(('127.0.0.1', 4174), H).serve_forever()
EOF
(python3 "${TMPDIR:-/tmp}/serve404.py" out >/dev/null 2>&1 &) ; sleep 1
head -c 120 out/404.html; echo; grep -c noindex out/404.html
```

- `http://127.0.0.1:4174/en/work/aksra/`: "This page isn’t here." large, "Halaman ini tidak ada." under it; "Did you mean Aksara?" linking to `/en/work/aksara/`; Home (ink fill), Work, Lab, CV, Contact linking to `/en/…`; "Search the lab for “aksra”".
- `http://127.0.0.1:4174/id/lab/peta-hujan/`: Indonesian first and large, `<html lang="id">`, links to `/id/…` (Beranda, Karya, Lab, CV, Kontak), "Cari “peta hujan” di lab", and a guess only if a slug is within 3 edits.
- `http://127.0.0.1:4174/en/nothing-like-this/`: no guess.
- The folio band is crisp, 96 px tall, with registration targets; the mark's brackets settle once on load (and appear in place with reduced motion). No console hydration error.
- No horizontal scroll at 360 px.

---

## Task 8 — View transitions in the chrome, and the naming rules (commit 5)

### 8.1 What

`globals.css` (phase 1) already holds the rules; this task wires them and writes down the rules every page phase follows.

1. **Header anchored.** The header carries `view-transition-name: site-header` (Task 4). During any navigation transition its old snapshot is hidden and the new one doesn't animate, so only the page under it changes.
2. **Instant keyboard navigation.** Every palette navigation passes `transitionTypes: ['instant']` (Task 5). `:root:active-view-transition-type(instant)::view-transition-old(root) { animation: none }` removes the 160 ms exit fade for those. Where the browser doesn't support transition types, the 160 ms fade plays; nothing breaks.
3. **No other `transitionTypes` in chrome.** Header, mobile-menu, footer and locale links navigate with the default 160 ms exit fade of the old page; no route-wide slides (DESIGN-SPEC §7.1 rule 5). Page phases add `transitionTypes` only for the `/lab` reflow (`addTransitionType('reflow')` inside `startTransition`, not on links).

### 8.2 The `shot-<slug>` naming rules (binding for every phase)

| Rule | Detail |
| --- | --- |
| Who carries a name | Only a screenshot frame (or a private cover) that is the same object on both pages: through `Plate morphName={\`shot-${slug}\`}` (phase 1, an image plate), which wraps the frame in `<ViewTransition name share="morph" default="none">`, or, where the page renders the inside itself, a `PlateFrame` whose child is `<ViewTransition name={\`shot-${slug}\`} share="morph" default="none">` (CONTRACTS §2; 04's `MorphName` does this for names that depend on the viewport). Never text, never a whole card, never the header. |
| One per page | A given `shot-<slug>` exists on at most one element per page at any moment. Duplicates abort the whole transition in Chrome. |
| Where (DESIGN-SPEC §7.4) | Home ≥ 1024: the visible preview-plate layer only. Home < 1024: the register row thumbnail. /work ≥ 1024: the visible dossier plate; < 1024: the row thumbnail. /lab: each card plate (Start-here items are excluded from shelves, so names stay unique). Case study: the hero plate (or private cover) = `shot-<slug>`; the next card plate = `shot-<next>`. |
| Assigned after mount | Where two candidates exist for one slug at different widths (home, /work), the client assigns the name to the visible one after mount (`matchMedia('(min-width: 1024px)')`) and moves it on swap (DESIGN-SPEC §7.3 step 4). Never server-render the same name twice. |
| Slug only | `shot-` + the manifest slug (`[a-z0-9-]`), nothing else. |
| Class | `share="morph"` gives the `morph` class; `globals.css` times it (`--dur-morph` 460 ms, `--ease-standard`) and crops both snapshots to the top. |
| Scroll | `<html data-scroll-behavior="smooth">` (phase 0) must stay, or a navigation from a scrolled list smooth-scrolls while the morph runs. |
| Reduced motion | All view-transition animations are `none` (globals.css). |

### 8.3 Acceptance and verify

A probe that records every view transition, the names alive at its start, and its types:

```bash
# from the repo root, with out/ served on 4173 (Task 4.4)
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(() => {
    const orig = document.startViewTransition?.bind(document);
    if (!orig) return;
    window.__vt = [];
    document.startViewTransition = (arg) => {
      const names = [...document.querySelectorAll("*")].map((e) => getComputedStyle(e).viewTransitionName).filter((n) => n && n !== "none");
      window.__vt.push({ names, types: arg && arg.types ? [...arg.types] : [] });
      return orig(arg);
    };
  });
  await p.goto("http://127.0.0.1:4173/en/lab/");
  await p.click("#site-header a[href=\"/en/about/\"]"); await p.waitForURL("**/en/about/"); await p.waitForTimeout(600);
  await p.keyboard.press("Meta+k"); await p.waitForTimeout(400); await p.keyboard.type("aksara"); await p.waitForTimeout(200); await p.keyboard.press("Enter");
  await p.waitForURL("**/en/work/aksara/"); await p.waitForTimeout(600);
  const vt = await p.evaluate(() => window.__vt);
  for (const v of vt) { const dup = v.names.filter((n, i) => v.names.indexOf(n) !== i); console.log("names:", v.names.join(",") || "-", "| types:", v.types.join(",") || "-", dup.length ? "DUPLICATE " + dup : ""); }
  await b.close();
})();'
```

Expected: two lines. Both list `site-header` and no duplicate; the second (palette → Aksara) has `types: instant`. (React sets names just before it starts the transition, so the first line may also list `shot-…` names of the lab cards; none may appear twice.)

Then run the kit's own checks for this phase: `npm run qa:vt` (view-transition names unique, static and live) and `QA_PHASE=03 npm run qa:targets` (every header, footer and mobile-menu control 44 × 44).

Watch it once by eye at 1440 with motion on: clicking "About" in the header, the header stays perfectly still while the old page fades; ⌘K → Aksara cuts with no fade.

---

## Task 9 — `HoverPrefetchLink` in the chrome (part of commits 2 and 3)

Next 16 prefetches every `<Link>` in the viewport. The chrome decides per link (phase 2 introduced `HoverPrefetchLink`; it prefetches on hover, focus or touch start):

| Chrome element | Link | Why |
| --- | --- | --- |
| Header brand, Work, Lab, About, CV, Contact | `Link` (default prefetch) | Six top-level pages, the main way around; prefetched once per session so they open instantly |
| Mobile sheet items, View CV | `HoverPrefetchLink` | The sheet mounts on demand; prefetching all six on every open is waste, and `touchstart` fetches the one being tapped |
| Locale switcher (all three variants) | `HoverPrefetchLink` | The other-language twin of the page is rarely wanted |
| Back-cover pages nav, "View the CV" | `HoverPrefetchLink` | Same destinations as the header (already cached when the header prefetched them); no second wave when the band scrolls into view |
| Back-cover mailto / wa.me / PDF / socials | plain `<a>` | Not app routes |
| ⌘K rows | `router.push` on Enter/click, no prefetch | Arrowing through 30 rows must not fire 30 fetches |
| 404 links | plain `<a>` | No router context outside the layout |

**Acceptance.** On the built site at 1440, load `/en/`, wait 2 s, scroll to the bottom, wait 2 s. In the requests (Playwright `page.on('request')`, filter `.txt`), none starts with `/id/`, and no URL is requested twice. Hover "ID" in the header: one `/id/` request appears.

---

## Done when

- [ ] Messages added in EN and ID (Task 1), parity `[] []`.
- [ ] `StatusMark` (`status: StatusKey`, `label`, `tone?: Tone`; glyph from `statusOf()`), `LocalTime` (`{ locale }`), icons, the band-tone `CopyButton`, and exactly one `CONTACT.whatsappDisplay` exist. `contact.reply_line` exists once per locale, as a `<clock></clock>` rich message.
- [ ] Header: sticky paper bar, brand mark, text nav with a working current mark (table 4.3), Contact as a secondary button, search, EN / ID; condense hairline; anchored during transitions; every control ≥ 44 px.
- [ ] Mobile sheet: full screen under the header, current item ruled, View CV / Email / WhatsApp, language segments, availability; Esc, focus trap, inert page, scroll lock.
- [ ] ⌘K: index from `/<locale>/search-index.json` on first intent, quick actions + government systems + lab picks + pages before typing, ranked results, no-results strip, keyboard-instant open/close/navigate, full screen on phones.
- [ ] Back cover on every page with the right variant; channels in the right order per locale; live WITA time; colophon facts computed; `components/Footer.tsx` deleted.
- [ ] 404: bilingual by URL, did-you-mean, search the lab, folio band, registering mark, noindex.
- [ ] View-transition probe: `site-header` present, no duplicate names, palette navigations typed `instant`.
- [ ] Before/after screenshots at 390×844 and 1440×900, EN and ID: `qa-output/shots-before/` (baseline) and `qa-output/shots/` (`npm run qa:shots` on this branch; the kit shoots with reduced motion). First frame and reduced motion: `npm run qa:motion` (header, h1 and buttons drawn in the first frame).
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass, and `QA_PHASE=03 npm run qa` ends with `Gate passed.` (08-qa.md Part B, "The acceptance gate").

## Commits

On `redesign/03-chrome`, in this order:

```
feat(chrome): new messages, status mark, local time and the band copy button
feat(header): sticky Kertas header, mobile sheet, locale switcher and the ⌘K palette with its richer index
feat(footer): the back cover and colophon on every page
feat(404): bilingual not-found page that guesses the page you meant
feat(motion): anchored header and instant keyboard navigation
```

(Commit 1: Tasks 1–2. Commit 2: Tasks 3, 4, 5 together, because the new Header passes props the old palette doesn't take. Commit 3: Task 6. Commit 4: Task 7. Task 9 lands inside commits 2 and 3. Task 8's code is already in Tasks 4 and 5, so commit 5 holds only fixes from the probe; if there are none, drop it. Run `npm run build` before each commit.) End each message with the attribution lines your session requires. Open one PR; the owner merges (merging to `main` deploys). In the PR description: screenshots, the probe output, and the two owner-switchable choices (Contact as a secondary button; `/contact` shows the foot row only).

## Hand-off notes

- **Header API:** `Header({ projectCount, govSlugs, links, availability })`. `ContactLinks` and `CurrentFor` are exported from `components/Header.tsx`.
- **Reuse, don't recreate** (CONTRACTS §4, §6, §9; 04–07 never create these again):
  - `components/StatusMark.tsx`: default `StatusMark({ status: StatusKey; label: string; tone?: Tone; className? })`, named `StatusGlyph({ status: StatusKey; tone?; className? })`. Register rows, dossiers, lab cards and case mastheads call `<StatusMark status={s.key} label={s.label} />` with `s = statusOf(p, locale)` on the server or `s = dto.status` in a client. Never pass the whole status object as `status`, never build a label from a message key, never re-derive a glyph.
  - `components/LocalTime.tsx`: default `LocalTime({ locale })`, the only clock on the site. It is the clock for the home first screen (`home.hero.local_time`) and the contact page. CONTRACTS §4 allows one optional `fallback?: string` prop (server-rendered text), added only by the phase that first needs it. Nobody creates `LocalTimeLine` or a second clock.
  - `contact.reply_line` is a `<clock></clock>` tag message, owned here. Render it with `t.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })`. 07 reuses it as is and never redefines it with `{time}`.
  - `CONTACT.whatsappDisplay` (`'+62 813-5505-6456'`) is in `lib/site.ts` from this phase. 06 and 07 read it; they don't add it.
- **Search index shape** is `SearchEntry` in `lib/search-index.ts`. Add a field there and in `toSearchEntry()` if a later palette feature needs one; keep rows small.
- **Back cover:** pages don't render a footer. To change which variant a page gets, edit `variantFor()` in `components/BackCoverSwitch.tsx`. Home's band is the `home` variant; the home phase must not add its own CTA band.
- **Page top padding** is now 3rem under the sticky header (`--spacing-page-top`). New page mastheads use `pt-page-top` or their own spacing from DESIGN-SPEC; never `pt-28`-style offsets for a fixed header.
- **View transitions:** follow the naming table in Task 8.2. Use `Plate morphName` for an image plate, or a `PlateFrame` with a `<ViewTransition>` child. The home and /work phases implement the after-mount assignment (`MorphName`, `lib/use-swap.ts`).
- **QA selectors kept by this phase** (CONTRACTS §7): `#site-header` and `#site-footer` (the back cover's `<footer>`, a sibling of `<main>`), `#mobile-nav`, `[data-site-chrome]`, and the menu toggle as a `header button[aria-expanded]`. Later phases keep them.
- **Unused keys** `palette.placeholder` and `palette.no_results` can be removed in the clean-up phase.
- **Left for later phases:** `contact` page body (uses `CopyButton` as before), `RunningHead` under the header (fixed at `top-header`, `z-40`, below the header's `z-50`), the home first screen's availability line (the same `home.hero.availability` string the mobile sheet shows).
