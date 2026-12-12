# Phase 1 — Foundations: Kertas tokens, fonts, motion, primitives, brand mark

**Goal.** Swap the site's visual foundation from the dark "Bound Ledger" to light-first "Kertas" (the paper dossier) without breaking a single page: new colour, type, spacing, radius and motion tokens in `app/globals.css`, with every old token name kept as an alias for one release; Newsreader + Hanken Grotesk through `next/font`; the folio pattern; the base UI primitives every later phase builds with; the logo redrawn for a light ground; and the project docs (`CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`) rewritten so every later agent builds Kertas, not the old system.

- **Depends on:** `00-privacy-and-fixes` and `08-qa` Part A (both merged; the QA kit gives the screenshots and the gate).
- **Branch:** `redesign/01-foundations`
- **Files touched:**
  - rewritten: `app/globals.css`, `DESIGN.md`, `public/images/brand/logo-mark.svg`, `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`
  - new: `app/fonts.ts`, `app/[locale]/work/[slug]/fonts.ts`, `lib/cx.ts`, `lib/intro.ts`, `components/IntroGate.tsx`, `components/Reveal.tsx`, `components/BrandMark.tsx`, `components/ui/Container.tsx`, `components/ui/Section.tsx`, `components/ui/Button.tsx`, `components/ui/TextLink.tsx`, `components/ui/Label.tsx`, `components/ui/Sheet.tsx`, `components/ui/FolioMarks.tsx`, `components/ui/Plate.tsx`, `components/ui/PlateFrame.tsx`, `components/ui/Arrow.tsx`, `public/images/patterns/folio.svg`
  - edited: `app/[locale]/layout.tsx`, `app/[locale]/work/[slug]/page.tsx`, `public/index.html`, `CLAUDE.md`, `PRODUCT.md`, and (mechanical class renames, Task 9) every `.tsx` in `app/` and `components/` that uses a renamed token
- **Size:** M (1–1.5 days). Five commits.

**What does not change here:** page layouts, copy, components' structure. Pages will look "light but old" at the end of this phase: same layouts on paper, ink buttons where gold ones were, white panels where navy decks were. That's expected. Phases 3 onward rebuild the chrome and the pages with the primitives from Task 6.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md`, `docs/redesign/README.md`, `docs/redesign/DESIGN-SPEC.md` §1, §2, §4, §5.3, §7 and §10, and this file to the end.
2. Read in `node_modules/next/dist/docs/01-app/`: `03-api-reference/02-components/font.md` (variables, `preload`, `adjustFontFallback`), `03-api-reference/02-components/image.md` (`preload`/`fetchPriority`; `priority` is deprecated), `02-guides/view-transitions.md`.
3. `git switch -c redesign/01-foundations` from an up-to-date `main` (phase 0 merged). Never commit to `main`, never push to `main`.
4. Baseline. All must pass before you change anything; save the output:

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

5. Read `docs/redesign/CONTRACTS.md`. It freezes the API of everything this phase builds (tokens, `components/ui/*`). Later phases call it exactly as written there, so build it exactly as written here.
6. Take "before" screenshots now with the QA kit from 08 Part A (merged before this phase): `npm run build && npm run qa:shots`, then move `qa-output/shots` to `"${TMPDIR:-/tmp}/afm-before-01"` so the "after" run doesn't overwrite it. The kit covers `/en/`, `/id/`, every static page and the sample case studies, at 390×844 and 1440×900. Browser checks in this file use the repo's Playwright devDependency (`npx playwright install chromium` once). Never use the global install through `NODE_PATH`.

Serve the build with `python3 -m http.server 4173 -d out` and look at `http://127.0.0.1:4173/en/`. Never validate with `next dev` alone (`output: 'export'` applies only to production builds).

**Rules that bite in this phase**

- Tailwind v4 emits a theme variable only when a utility uses it or a CSS `var()` references it. The alias block below references the new tokens, so aliases always work.
- `text-prose` must stay a **colour** (`--color-prose`). The case-prose font size is therefore called `--text-reading` (`text-reading`), not `--text-prose` as DESIGN-SPEC §2.5.3 names it. Two `@theme` tokens with the same suffix in `--color-*` and `--text-*` make `text-<name>` ambiguous. Don't add a `--text-prose` alias either, not even in `:root`.
- There is no `--container` variable. The page width is `--container-page` (`max-w-page`), which already includes the gutters.
- Where this file and DESIGN-SPEC differ, this file wins. For example, §2.5.2 says `adjustFontFallback: true` with a `fallback` list for Newsreader, and Task 2 here uses `false` with its own metric-matched `@font-face`.
- A `'use client'` module that exports a string gives server importers a client reference, not the string. The intro script string lives in `lib/intro.ts` for that reason.
- `next/font` puts **all** of a Google family's subsets in the CSS; `subsets` only controls which file is preloaded. That decides the font-stack order in Task 2 (read its note before changing it).
- `scripts/check-content.mjs` (phase 2) reads the **first** `--color-<name>: #xxxxxx` in `app/globals.css`. Keep the Kertas `@theme` block first in the file and the Tinta block in the comment at the very end.

---

## Task 1 — The Kertas `@theme`, aliases and global CSS (commit 1)

### 1.1 What

Replace `app/globals.css` entirely. The new file holds, in this order: the Kertas tokens; the alias block that keeps every old utility (`bg-navy`, `text-gold`, `border-edge`, `text-text-muted`…) rendering; plain runtime variables (durations, layout); the metric-matched serif fallback face; base element styles; the folio-mark, brand-mark and motion classes every later phase uses; the `pattern-folio` utility; view-transition rules; the global reduced-motion rule; the print sheet; the case-study prose block (restyled to the new tokens, structure unchanged); and the Tinta alternate palette in a comment at the end.

It also carries over phase 0's edits: `.nav-link[aria-current]` (any value), the 6 px underline offset, the print block's `#site-header` / `#site-footer` / `pt-page-top` / `print-no-href` rules and the `li, figure, tr` break rule.

Deleted on purpose:
- `.reveal` (scroll-scrubbed section fade, banned by DESIGN-SPEC §7.1 rule 5) and `.anim-fade-up` / `.anim-delay-*` (they start the hero `<h1>` at opacity 0, which moved throttled mobile LCP from 1.8 s to 3.6 s). The class names stay in `components/Hero.tsx`, `components/ProcessSection.tsx` and `app/[locale]/page.tsx` until the home phase deletes those components; with no CSS behind them they are inert, and the h1 is visible in the first frame.
- The unlayered `a:focus-visible, button:focus-visible { …; border-radius: 3px }` rule. It overrode every layered utility (a focused 2 px button snapped to 3 px corners). The new focus rule is in `@layer base`.
- `font-variation-settings: "SOFT" 50` (a Fraunces axis; Newsreader has none).

### 1.2 Where

`app/globals.css` (replace the whole file).

### 1.3 How

```css
@import "tailwindcss";

/* =========================================================================
   AFM Studio, "Kertas": the paper dossier. DESIGN.md is the source of truth;
   docs/redesign/DESIGN-SPEC.md §2 records the measured values.

   Light-first. Paper is the page, white sheets carry a 1px line border, one
   ink band is the back cover. Ink is the only action colour. Components use
   these tokens only: never a hex value, never a Tailwind default colour.

   Keep this @theme block FIRST in the file: scripts/check-content.mjs reads
   the first `--color-<name>: #xxxxxx` it finds and compares it with
   lib/brand-colors.ts (the next/og copy of the palette).
   ========================================================================= */

@theme {
  /* Tailwind's default palette is switched off: only the colours below
     exist, so a stray bg-white or text-blue-500 compiles to nothing.
     (transparent, current and inherit keep working; they are not theme
     colours.) */
  --color-*: initial;

  /* Surfaces */
  --color-paper: #F3F3F0;        /* page ground                                    */
  --color-sheet: #FFFFFF;        /* sheets, dialogs, plate ground; always + border  */
  --color-sunk: #E7E8E4;         /* hover/active rows, chips, kbd, inline code      */
  --color-band: #16191C;         /* the back cover band, private covers             */
  --color-band-raised: #1F2327;  /* copy button and chips on the band               */

  /* Lines (decorative) and control borders (>= 3:1) */
  --color-line: #D5D7D2;         /* hairlines, sheet borders, plate outlines        */
  --color-line-strong: #AEB2AC;  /* chip borders, past-role bars, search button     */
  --color-control: #7E847D;      /* inputs, selects, sheet hover: 3.44 paper / 3.83 sheet / 3.11 sunk */
  --color-line-band: #343A3F;    /* hairlines on the band                           */
  --color-control-band: #7D858B; /* control borders on the band: 4.71                */

  /* Ink and text. Contrast on paper / sheet / sunk (WCAG 2.2) */
  --color-ink: #111416;          /* 16.64 / 18.49 / 15.03  headings, UI, links, primary fill, focus */
  --color-ink-hover: #2A2F33;    /* primary button hover fill only                  */
  --color-on-ink: #FFFFFF;       /* 18.49 on ink: label on the primary button       */
  --color-prose: #2A2F33;        /* 12.16 / 13.52 / 10.99  long reading             */
  --color-muted: #4D5458;        /*  6.93 /  7.71 /  6.26  secondary copy           */
  --color-subtle: #5E666A;       /*  5.27 /  5.86 /  4.76  captions, dt, column heads (dimmest text) */
  --color-band-text: #F3F3F0;    /* 15.87 on band */
  --color-band-muted: #B4B9BB;   /*  8.91 on band */
  --color-band-subtle: #9AA0A3;  /*  6.67 on band */

  /* Markers: an 8px shape next to a word. Never a fill, link or text colour. */
  --color-gov: #8E2A3B;          /* government: 8px square */
  --color-lab: #0B6A61;          /* lab: 8px square        */
  --color-live: #4F6410;         /* live: 8px circle       */

  /* Families. next/font sets --nf-* on <html> (app/fonts.ts). The serif stack
     order is deliberate, see docs/redesign/01-foundations.md Task 2. */
  --font-heading: var(--nf-serif, Georgia), "Newsreader Fallback Latin", var(--nf-serif-fallback, Georgia), "Iowan Old Style", Georgia, serif;
  --font-sans: var(--nf-sans, Arial), "Helvetica Neue", Arial, sans-serif;
  --font-mono: var(--nf-mono, Menlo), ui-monospace, Menlo, monospace;

  /* Type scale, 390 -> 1440px (DESIGN-SPEC §2.5.3). Newsreader sizes use
     font-heading; Hanken sizes are the default body font. Weight 300 only
     where the rendered size is >= 48px: name and display switch to 300 in the
     :root media queries below. Never add font-light by hand. */
  --text-name: clamp(2.75rem, 1.5rem + 5vw, 5.5rem);          /* 44 -> 88  home h1 (the name) */
  --text-name--line-height: 0.98;
  --text-name--letter-spacing: -0.025em;
  --text-name--font-weight: 400;
  --text-display: clamp(2.375rem, 1.7rem + 2.75vw, 4rem);     /* 38 -> 64  page h1 */
  --text-display--line-height: 1.03;
  --text-display--letter-spacing: -0.02em;
  --text-display--font-weight: 400;
  --text-claim: clamp(1.625rem, 1.2rem + 1.7vw, 2.5rem);      /* 26 -> 40  home positioning line */
  --text-claim--line-height: 1.15;
  --text-claim--letter-spacing: -0.012em;
  --text-part: clamp(1.875rem, 1.5rem + 1.5vw, 2.75rem);      /* 30 -> 44  back-cover question */
  --text-part--line-height: 1.08;
  --text-part--letter-spacing: -0.015em;
  --text-h2: clamp(1.625rem, 1.4rem + 0.95vw, 2.125rem);      /* 26 -> 34  section, chapter, shelf heads */
  --text-h2--line-height: 1.12;
  --text-h2--letter-spacing: -0.012em;
  --text-h3: clamp(1.375rem, 1.2rem + 0.75vw, 1.875rem);      /* 22 -> 30  dossier, next card, band links */
  --text-h3--line-height: 1.1;
  --text-h3--letter-spacing: -0.01em;
  --text-h4: clamp(1.1875rem, 1.12rem + 0.3vw, 1.375rem);     /* 19 -> 22  register/list/card titles */
  --text-h4--line-height: 1.2;
  --text-h4--letter-spacing: -0.005em;
  --text-standfirst: clamp(1.25rem, 1.13rem + 0.5vw, 1.5rem); /* 20 -> 24  case tagline */
  --text-standfirst--line-height: 1.38;
  --text-result: clamp(1.5rem, 1.25rem + 1vw, 2.125rem);      /* 24 -> 34  at-a-glance result */
  --text-result--line-height: 1.25;
  --text-result--letter-spacing: -0.01em;
  --text-figure: clamp(2rem, 1.7rem + 1.2vw, 2.75rem);        /* 32 -> 44  cover fact */
  --text-figure--line-height: 1;
  --text-figure--letter-spacing: -0.02em;
  --text-metric: 1.875rem;                                    /* 30  "In numbers" values */
  --text-metric--line-height: 1;
  --text-metric--letter-spacing: -0.015em;
  --text-reg: 1.375rem;                                       /* 22  register number column (18 below lg) */
  --text-reg--line-height: 1.2;
  --text-reg--letter-spacing: -0.01em;
  --text-reading: clamp(1.1875rem, 1.15rem + 0.15vw, 1.25rem);/* 19 -> 20  case prose (DESIGN-SPEC calls it "prose") */
  --text-reading--line-height: 1.66;
  --text-decision: 1.25rem;                                   /* 20  ### decision heads (Hanken 600) */
  --text-decision--line-height: 1.35;
  --text-decision--font-weight: 600;
  --text-lead: 1.125rem;                                      /* 18  home sub, back-cover sub */
  --text-lead--line-height: 1.6;
  --text-body: 1.0625rem;                                     /* 17  UI copy, decks */
  --text-body--line-height: 1.6;
  --text-ui: 1rem;                                            /* 16  buttons, inputs */
  --text-ui--line-height: 1;
  --text-ui--font-weight: 500;
  --text-small: 0.9375rem;                                    /* 15  nav, captions, table cells */
  --text-small--line-height: 1.45;
  --text-label: 0.875rem;                                     /* 14  dt, column heads, status. The floor. */
  --text-label--line-height: 1.35;
  --text-label--font-weight: 500;
  --text-code: 0.875rem;                                      /* 14  code (Plex Mono) */
  --text-code--line-height: 1.6;

  /* Breakpoints added to Tailwind's sm 40rem / md 48rem / lg 64rem / xl 80rem */
  --breakpoint-nav: 56.25rem;     /*  900  full nav (below: menu)   */
  --breakpoint-search: 68.75rem;  /* 1100  search label + kbd shown */
  --breakpoint-claim: 75rem;      /* 1200  home claim on one line   */

  /* Containers. max-w-page px-gutter = 1200px of content + gutters. */
  --container-page: calc(75rem + 2 * var(--spacing-gutter));
  --container-doc: 48rem;         /* 768  CV sheet, document pages */
  --container-measure: 40rem;     /* 640  prose width; never max-w-prose for new code */

  /* Spacing tokens (Tailwind's 4px scale stays: 1 2 3 4 6 8 12 16 24 32) */
  --spacing-gutter: clamp(1.25rem, 0.6rem + 2.6vw, 3rem);     /* 20 -> 48 */
  --spacing-col-gap: clamp(1rem, 0.75rem + 1vw, 1.5rem);      /* 12-column gap: gap-x-col-gap */
  --spacing-section: clamp(4rem, 2.8rem + 4.6vw, 6.5rem);     /* 64 -> 104 between sections */
  --spacing-section-tight: clamp(3rem, 2.2rem + 3vw, 4.5rem); /* 48 -> 72 */
  --spacing-stack: 3rem;
  --spacing-touch: 2.75rem;       /* 44px: min-h-touch / min-w-touch on every control */
  --spacing-tagrow: 3.75rem;
  --spacing-header: var(--header-h);  /* h-header, top-header */
  --spacing-page-top: 7rem;       /* clears today's fixed header; phase 3 sets 3rem when the header becomes sticky */
  --spacing-hero-top: 8rem;       /* idem, phase 3 sets 4rem */

  /* Radii. Plates, covers, sheets and the band are square. */
  --radius-control: 2px;          /* buttons, inputs, chips, kbd */
  --radius-dialog: 4px;           /* ⌘K, lightbox, filter sheet  */

  /* Motion. Durations are plain :root variables below (no Tailwind namespace):
     use duration-(--dur-hover) in markup. */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);   /* state, hover, morph */
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1); /* arriving             */
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);  /* leaving              */
  --default-transition-duration: 180ms;          /* retimes every transition-* utility */
  --default-transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
  --animate-rise: rise var(--dur-state) var(--ease-enter) both;
}

/* -------------------------------------------------------------------------
   ALIASES, ONE RELEASE ONLY (DESIGN-SPEC §2.3). They keep every unmigrated
   bg-navy / text-gold / border-edge / text-text-muted legible. Never write an
   old name in new code. The last redesign phase deletes this block.
   ------------------------------------------------------------------------- */
@theme {
  --color-navy: var(--color-paper);
  --color-deck: var(--color-sheet);
  --color-deck-2: var(--color-sunk);
  --color-cream: var(--color-ink);
  --color-gold: var(--color-ink);
  --color-clay: var(--color-gov);
  --color-lagoon: var(--color-lab);
  --color-text: var(--color-ink);
  --color-text-prose: var(--color-prose);
  --color-text-muted: var(--color-muted);
  --color-text-subtle: var(--color-subtle);
  --color-accent: var(--color-ink);
  --color-accent-2: var(--color-gov);
  --color-accent-3: var(--color-lab);
  --color-line-muted: var(--color-line);
  --color-edge: var(--color-control);
  --color-edge-strong: var(--color-ink);
  --color-edge-accent: var(--color-ink);

  --text-h1: var(--text-display);
  --text-h1--line-height: 1.03;
  --text-h1--letter-spacing: -0.02em;
  --text-stat: var(--text-figure);
  --text-stat--line-height: 1;
  --text-meta: var(--text-label);
  --text-meta--line-height: 1.35;

  --container-prose: var(--container-measure);
  --radius-media: 0px;            /* screenshots and panels are square now */
}

/* -------------------------------------------------------------------------
   Runtime variables. The --dur-* names are what markup and later phases use
   (duration-(--dur-state)). --gutter, --section… mirror the @theme spacing
   so DESIGN-SPEC snippets like px-(--gutter) work unchanged.
   ------------------------------------------------------------------------- */
:root {
  --header-h: 4rem;
  --gutter: var(--spacing-gutter);
  --col-gap: var(--spacing-col-gap);
  --section: var(--spacing-section);
  --measure: var(--container-measure);
  --touch: var(--spacing-touch);

  --dur-press: 120ms;     /* press feedback                          */
  --dur-swap: 120ms;      /* preview plate: the incoming layer fades */
  --dur-hover: 180ms;     /* hover colour/border, arrow, mark        */
  --dur-state: 220ms;     /* dialogs in, tabs, toggles, rise         */
  --dur-exit: 160ms;      /* anything leaving                        */
  --dur-move: 320ms;      /* sheet, backdrop, reflow moves           */
  --dur-morph: 460ms;     /* screenshot travels into its case study  */
  --dur-register: 720ms;  /* folio marks settle (once per tab)       */
  --dur-develop: 900ms;   /* below-the-fold screenshots develop      */
  --swap-intent: 80ms;    /* hover-intent debounce, read by lib/use-swap.ts */
}
@media (max-width: 39.999rem) {
  :root { --header-h: 3.75rem; }
}
/* Newsreader 300 only where it renders at >= 48px. */
@media (min-width: 30rem) {
  :root { --text-name--font-weight: 300; }
}
@media (min-width: 47.5rem) {
  :root { --text-display--font-weight: 300; }
}

/* Metric-matched fallback for Newsreader while it loads (numbers from
   next/font's capsize data for Newsreader on Times New Roman). Limited to the
   Latin range on purpose: a glyph Newsreader lacks (Greek, ḥ, ẓ) must skip
   this face and reach Source Serif 4 next in --font-heading. */
@font-face {
  font-family: "Newsreader Fallback Latin";
  src: local("Times New Roman"), local("TimesNewRomanPSMT");
  ascent-override: 69.68%;
  descent-override: 25.12%;
  line-gap-override: 0%;
  size-adjust: 105.48%;
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}

/* ------------------------------------------------------------------ base */
@layer base {
  html {
    color-scheme: light;
    background-color: var(--color-paper);
    scroll-behavior: smooth; /* navigation jumps: <html data-scroll-behavior="smooth"> (phase 0) */
    scroll-padding-top: calc(var(--header-h) + 1rem);
    font-synthesis: none;    /* never fake bold or italic */
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }
  body {
    background-color: var(--color-paper);
    color: var(--color-ink);
    font-family: var(--font-sans);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    font-variant-numeric: lining-nums tabular-nums;
    -webkit-font-smoothing: antialiased;
  }
  ::selection {
    background-color: var(--color-ink);
    color: var(--color-on-ink);
  }
  /* One focus ring for everything. Layered, so a focus-visible:* utility can
     still refine it. Never outline-none without a replacement (DESIGN-SPEC §10). */
  :focus-visible {
    outline: 2px solid var(--color-ink);
    outline-offset: 3px;
  }
  [data-tone="band"] :focus-visible {
    outline-color: var(--color-band-text);
  }
  .font-heading {
    font-optical-sizing: auto;
    text-wrap: balance;
  }
  p {
    text-wrap: pretty;
  }
  kbd {
    font-family: var(--font-sans);
    font-size: var(--text-label);
    font-weight: 500;
    color: var(--color-muted);
    background-color: var(--color-sunk);
    border-radius: var(--radius-control);
    padding: 0.125rem 0.375rem;
  }
}

/* ------------------------------------------------------------ keyframes
   `from` only: each element's own style is the end state, so with motion
   off, JS off or no support the page is complete. */
@keyframes register { from { opacity: 0; translate: var(--rx) var(--ry); } }
@keyframes rise     { from { opacity: 0; translate: 0 4px; } }
@keyframes fade-in  { from { opacity: 0; } }
@keyframes fade-out { to { opacity: 0; } }
@keyframes grow-x   { from { transform: scaleX(0); } to { transform: scaleX(1); } }

/* ------------------------------------------------------------ pattern
   The folio marks tile (public/images/patterns/folio.svg, 240×240: four
   120-unit cells, one with a registration target). Always on an aria-hidden,
   empty element with an opacity-* and a text colour; never behind text,
   metrics or screenshots; never animated; never background-attachment: fixed.
   --tile sets the size of the 2×2 tile (default 12rem = 6rem cells);
   --seed offsets it (PrivateCover derives it from the slug). */
@utility pattern-folio {
  position: absolute;
  pointer-events: none;
  background-color: currentColor;
  -webkit-mask: url("/images/patterns/folio.svg") var(--seed, 0 0) / var(--tile, 12rem) var(--tile, 12rem) repeat;
  mask: url("/images/patterns/folio.svg") var(--seed, 0 0) / var(--tile, 12rem) var(--tile, 12rem) repeat;
}

@layer components {
  /* ---------------------------------------------------- folio marks
     The four corner brackets of the logo, as printer's crop marks around a
     plate. <FolioMarks> renders four empty spans; the parent is relative and
     must not clip. */
  .fm {
    position: absolute;
    width: 1.125rem;
    height: 1.125rem;
    pointer-events: none;
    color: var(--color-ink);
    border: 0 solid currentColor;
  }
  .fm-tl { left: -0.875rem; top: -0.875rem; border-top-width: 1.25px; border-left-width: 1.25px; --rx: -0.625rem; --ry: -0.625rem; }
  .fm-tr { right: -0.875rem; top: -0.875rem; border-top-width: 1.25px; border-right-width: 1.25px; --rx: 0.625rem; --ry: -0.625rem; }
  .fm-bl { left: -0.875rem; bottom: -0.875rem; border-bottom-width: 1.25px; border-left-width: 1.25px; --rx: -0.625rem; --ry: 0.625rem; }
  .fm-br { right: -0.875rem; bottom: -0.875rem; border-bottom-width: 1.25px; border-right-width: 1.25px; --rx: 0.625rem; --ry: 0.625rem; }
  .fm-band { color: var(--color-band-text); }

  /* mark: on cards the brackets are hidden at rest, then fade in and step
     4px inward on hover or keyboard focus of the .group card. */
  .fm-hover {
    width: 0.75rem;
    height: 0.75rem;
    opacity: 0;
    translate: calc(var(--rx) * 0.4) calc(var(--ry) * 0.4);
    transition:
      opacity var(--dur-hover) var(--ease-standard),
      translate var(--dur-hover) var(--ease-standard);
  }
  .fm-hover.fm-tl, .fm-hover.fm-bl { left: -0.625rem; }
  .fm-hover.fm-tr, .fm-hover.fm-br { right: -0.625rem; }
  .fm-hover.fm-tl, .fm-hover.fm-tr { top: -0.625rem; }
  .fm-hover.fm-bl, .fm-hover.fm-br { bottom: -0.625rem; }
  .group:hover .fm-hover,
  .group:focus-within .fm-hover { opacity: 1; translate: 0 0; }
  @media (max-width: 39.999rem) {
    .fm-hover, .fm-sm-hide { display: none; }
  }

  /* register: the four marks settle onto the plate, once per tab session
     (<html data-intro="seen"> is set by lib/intro.ts + IntroGate). */
  @media (prefers-reduced-motion: no-preference) {
    html:not([data-intro="seen"]) .fm-register { animation: register var(--dur-register) var(--ease-enter) 140ms both; }
    html:not([data-intro="seen"]) .fm-register.fm-tr { animation-delay: 190ms; }
    html:not([data-intro="seen"]) .fm-register.fm-br { animation-delay: 240ms; }
    html:not([data-intro="seen"]) .fm-register.fm-bl { animation-delay: 290ms; }
  }

  /* The brand mark's own brackets (components/BrandMark.tsx, register prop):
     used once, on the 404. SVG user units, so the offsets are px. */
  .bm-tl { --rx: -6px; --ry: -6px; }
  .bm-tr { --rx: 6px; --ry: -6px; }
  .bm-bl { --rx: -6px; --ry: 6px; }
  .bm-br { --rx: 6px; --ry: 6px; }
  @media (prefers-reduced-motion: no-preference) {
    .bm-register .bm-b { animation: register var(--dur-register) var(--ease-enter) 140ms both; }
    .bm-register .bm-tr { animation-delay: 190ms; }
    .bm-register .bm-br { animation-delay: 240ms; }
    .bm-register .bm-bl { animation-delay: 290ms; }
  }

  /* ---------------------------------------------------- develop
     Below-the-fold screenshots develop once. components/Reveal.tsx arms only
     elements whose top is below 88% of the viewport after hydration, so
     nothing visible ever disappears. The frame stays; its one child (the
     image) develops. NEVER on the h1, the LCP image or any button. */
  @media (prefers-reduced-motion: no-preference) {
    [data-reveal="armed"] > * { opacity: 0; scale: 1.025; }
    [data-reveal="shown"] > * {
      transition:
        opacity var(--dur-develop) var(--ease-enter),
        scale var(--dur-develop) var(--ease-enter);
    }
  }

  /* ---------------------------------------------------- arrows
     Only on "Read the case study"-style text links, the next card (→) and
     the back/previous link (←). Rows, tiles, buttons and maps have none. */
  .arrow, .arrow-back {
    display: inline-block;
    transition: translate var(--dur-hover) var(--ease-standard);
  }
  .group:hover .arrow, .group:focus-visible .arrow { translate: 3px 0; }
  .group:hover .arrow-back, .group:focus-visible .arrow-back { translate: -3px 0; }

  /* ---------------------------------------------------- condense
     Header hairline fades in over the first 96px of scroll (phase 3 puts
     .site-header on the header). Height never changes. Without support the
     hairline is simply always there. */
  .site-header::after {
    content: "";
    position: absolute;
    inset: auto 0 0 0;
    height: 1px;
    background-color: var(--color-line);
  }
  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      .site-header::after {
        animation: fade-in linear both;
        animation-timeline: scroll(root block);
        animation-range: 0px 96px;
      }
    }
  }
  .site-header[data-menu-open]::after { animation: none; opacity: 1; }

  /* ---------------------------------------------------- swap + tick
     Home preview plate and /work dossier (lib/use-swap.ts, a later phase):
     only the incoming layer fades; the active row's 2px ink rule grows. */
  .preview__layer { transition: opacity var(--dur-swap) var(--ease-standard); }
  .preview__layer.is-entering { opacity: 0; }
  .row-tick::before {
    content: "";
    position: absolute;
    left: 0;
    top: -1px;
    bottom: -1px;
    width: 2px;
    background-color: var(--color-ink);
    transform: scaleY(0);
    transition: transform var(--dur-state) var(--ease-standard);
  }
  .row-tick[data-active]::before { transform: scaleY(1); }

  /* ---------------------------------------------------- running head (case studies) */
  .running {
    translate: 0 -110%;
    visibility: hidden;
    transition: translate 240ms var(--ease-standard), visibility 0s linear 240ms;
  }
  .running[data-on] {
    translate: 0 0;
    visibility: visible;
    transition: translate 240ms var(--ease-standard), visibility 0s;
  }
  .running .progress { transform-origin: 0 50%; transform: scaleX(0); }
  @supports (animation-timeline: scroll()) {
    .running .progress { animation: grow-x linear both; animation-timeline: scroll(root block); }
  }
  @supports not (animation-timeline: scroll()) {
    .running .progress { display: none; }
  }

  /* ---------------------------------------------------- pop: <dialog>s
     Geometry pinned in BOTH states (Safari/Firefox drop a closing dialog out
     of the top layer at once). data-instant: opened from the keyboard, so no
     transition at all (DESIGN-SPEC §7.1 rule 7). */
  .pop {
    position: fixed;
    inset: 12vh 0 auto 0;
    margin-inline: auto;
    opacity: 1;
    scale: 1;
    transition:
      opacity var(--dur-state) var(--ease-enter),
      scale var(--dur-state) var(--ease-enter),
      display var(--dur-state) allow-discrete,
      overlay var(--dur-state) allow-discrete;
  }
  .pop:not([open]) {
    opacity: 0;
    scale: 0.98;
    pointer-events: none;
    transition-duration: var(--dur-exit);
    transition-timing-function: var(--ease-exit);
  }
  @starting-style {
    .pop[open] { opacity: 0; scale: 0.98; }
  }
  .pop::backdrop {
    background-color: color-mix(in srgb, var(--color-paper) 0%, transparent);
    transition:
      background-color var(--dur-move) var(--ease-standard),
      display var(--dur-move) allow-discrete,
      overlay var(--dur-move) allow-discrete;
  }
  .pop[open]::backdrop { background-color: color-mix(in srgb, var(--color-paper) 80%, transparent); }
  @starting-style {
    .pop[open]::backdrop { background-color: color-mix(in srgb, var(--color-paper) 0%, transparent); }
  }
  .pop[data-instant], .pop[data-instant]::backdrop { transition: none; }

  /* ---------------------------------------------------- sheet: mobile menu, enter only */
  #mobile-nav {
    transition:
      opacity var(--dur-move) var(--ease-enter),
      translate var(--dur-move) var(--ease-enter);
  }
  @starting-style {
    #mobile-nav { opacity: 0; translate: 0 -8px; }
  }

  /* ---------------------------------------------------- disclose: Under the hood */
  @media (prefers-reduced-motion: no-preference) {
    details[open] > .disclose-body { animation: var(--animate-rise); }
  }

  /* ---------------------------------------------------- LEGACY, until phase 3
     The current Header's nav underline (phase 0 version). Phase 3 replaces
     the header and deletes this block. */
  .nav-link { position: relative; }
  .nav-link::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 6px;
    height: 1px;
    background-color: var(--color-ink);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-hover) var(--ease-standard);
  }
  .nav-link:hover::after,
  .nav-link[aria-current]::after { transform: scaleX(1); }
}

/* ------------------------------------------------------------ view transitions
   React <ViewTransition name="shot-<slug>" share="morph" default="none">
   (next.config experimental.viewTransition). Only the clicked screenshot
   travels; the old page leaves in 160ms; the header never moves. */
::view-transition { pointer-events: none; }
::view-transition-old(root) { animation: var(--dur-exit) var(--ease-exit) both fade-out; }
::view-transition-group(.morph) {
  animation-duration: var(--dur-morph);
  animation-timing-function: var(--ease-standard);
}
::view-transition-old(.morph),
::view-transition-new(.morph) {
  height: 100%;
  object-fit: cover;
  object-position: top;
}
/* The header (phase 3 names it site-header) is the fixed reference point. */
::view-transition-group(site-header) { animation: none; z-index: 100; }
::view-transition-old(site-header) { display: none; }
::view-transition-new(site-header) { animation: none; }
/* Keyboard navigation (⌘K) passes transitionTypes: ['instant']: no fade. */
:root:active-view-transition-type(instant)::view-transition-old(root) { animation: none; }
/* reflow (/lab filters, a later phase) */
::view-transition-group(.reflow-move) {
  animation-duration: var(--dur-move);
  animation-timing-function: var(--ease-standard);
}
::view-transition-old(.reflow-out) { animation: var(--dur-exit) var(--ease-exit) both fade-out; }
::view-transition-new(.reflow-in) { animation: var(--dur-state) var(--ease-enter) 80ms both fade-in; }

/* ------------------------------------------------------------ reduced motion
   The final state at first paint. Durations stay a hair above zero so
   transitionend/animationend still fire. Scroll-linked state (header
   hairline, reading rule) keeps working: the user's own scroll drives it. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
  .fm-hover { translate: 0 0; } /* marks appear in place, no step */
}

/* ------------------------------------------------------------ print
   For the reader who forwards a page to someone who will never visit. The
   tokens flip to black on white, so every surface follows, including the
   band. Never applies on screen. */
@media print {
  :root {
    --color-paper: #fff;
    --color-sheet: #fff;
    --color-sunk: #fff;
    --color-band: #fff;
    --color-band-raised: #fff;
    --color-line: #bbb;
    --color-line-strong: #888;
    --color-control: #888;
    --color-line-band: #bbb;
    --color-control-band: #888;
    --color-ink: #000;
    --color-ink-hover: #000;
    --color-on-ink: #000;
    --color-prose: #111;
    --color-muted: #333;
    --color-subtle: #555;
    --color-band-text: #000;
    --color-band-muted: #333;
    --color-band-subtle: #555;
  }

  html,
  body {
    background: #fff !important;
    color: #000 !important;
    font-size: 11pt;
  }

  /* The site's own chrome isn't useful on paper. Only the site header and
     footer: a page's own <header> (the CV's name block, a case study's title)
     must print. */
  #site-header,
  #site-footer,
  [data-site-chrome],
  .print-hide,
  .running {
    display: none !important;
  }

  main,
  [class*='pt-page-top'] {
    padding-top: 0 !important;
  }

  /* A filled ink button would print as a black slab: print an outline. */
  [class*='bg-ink'],
  [class*='bg-gold'] {
    background: transparent !important;
    color: #000 !important;
    border: 1px solid #000 !important;
  }
  [class*='bg-navy'],
  [class*='bg-deck'],
  [class*='bg-cream'],
  [class*='bg-band'] {
    background: transparent !important;
  }

  /* Nothing mid-flight on paper; crop marks are screen furniture. */
  [data-reveal],
  [data-reveal] > * {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    scale: none !important;
    translate: none !important;
  }
  .fm {
    display: none !important;
  }

  /* Spend the paper on content, not on whitespace. */
  section,
  [class*='py-section'] {
    padding-top: 1rem !important;
    padding-bottom: 1rem !important;
  }

  h1,
  h2,
  h3 {
    break-after: avoid;
  }

  /* Keep single entries whole; let sections flow across pages. */
  li,
  figure,
  tr {
    break-inside: avoid;
  }

  /* Links are dead on paper unless the destination is written out. */
  a[href^='http']::after {
    content: ' (' attr(href) ')';
    font-size: 9pt;
    color: #555;
    word-break: break-all;
  }
  .print-no-href a::after {
    content: none !important;
  }
}

/* ------------------------------------------------------------ case-study prose
   Structure unchanged until the case-study phase rebuilds it (Newsreader
   reading size, hanging chapter heads). Tokens only. */
.prose-case-study {
  color: var(--color-ink);
  font-size: var(--text-body);
}
.prose-case-study > h2:first-child {
  margin-top: 0;
}
.prose-case-study h2 {
  font-family: var(--font-heading);
  font-size: var(--text-h2);
  line-height: var(--text-h2--line-height);
  letter-spacing: var(--text-h2--letter-spacing);
  font-weight: 400;
  color: var(--color-ink);
  margin-top: 3.5rem;
  margin-bottom: 1.25rem;
}
.prose-case-study h2,
.prose-case-study h3 {
  scroll-margin-top: 6rem;
}
.prose-case-study > h2:first-of-type + p {
  font-size: var(--text-lead);
  line-height: var(--text-lead--line-height);
  color: var(--color-ink);
}
.prose-case-study h3 {
  font-family: var(--font-sans);
  font-size: var(--text-decision);
  line-height: var(--text-decision--line-height);
  font-weight: 600;
  color: var(--color-ink);
  margin-top: 2rem;
  margin-bottom: 0.75rem;
}
.prose-case-study p {
  line-height: var(--text-body--line-height);
  margin-bottom: 1.25rem;
  color: var(--color-prose);
}
.prose-case-study ul {
  margin-bottom: 1.25rem;
  padding-left: 1.5rem;
  list-style-type: disc;
}
.prose-case-study ul li {
  line-height: var(--text-body--line-height);
  color: var(--color-prose);
  margin-bottom: 0.375rem;
}
.prose-case-study strong {
  color: var(--color-ink);
  font-weight: 600;
}
/* Italic only inside case studies, from the lazy Newsreader italic file
   (app/[locale]/work/[slug]/fonts.ts). Elsewhere font-synthesis: none keeps
   an <em> upright rather than faking a slant. */
.prose-case-study em,
.prose-case-study i,
.tr {
  font-family: var(--nf-serif-italic, Georgia), var(--nf-serif-fallback, Georgia), Georgia, serif;
  font-style: italic;
}
.prose-case-study code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  background-color: var(--color-sunk);
  color: var(--color-ink);
  padding: 0.125rem 0.375rem;
  border-radius: var(--radius-control);
}
.prose-case-study blockquote {
  border-left: 2px solid var(--color-ink);
  padding-left: 1rem;
  color: var(--color-muted);
  margin: 1.5rem 0;
}

/* =========================================================================
   ALTERNATE PALETTE "Tinta" (ink & bone). A drop-in for the owner who wants
   the site dark. NOT a theme toggle: one palette ships.

   To switch: replace the 22 colour lines in the first @theme block (paper …
   live) with the lines below, then
   - in @layer base: html { color-scheme: dark; }  and
     ::selection { background-color: #3A4048; color: #EEEBE5; }
   - in app/[locale]/layout.tsx: viewport themeColor '#0E1114', colorScheme 'dark'
   - folio-mark opacities: use the Tinta column of DESIGN-SPEC §4.3
   - leave lib/brand-colors.ts alone (share images and print stay Kertas) and
     add the 12 names it lists to scripts/check-content.mjs's skip list.
   All pairings are checked in DESIGN-SPEC §2.2 (=== TINTA ===).

   --color-paper: #0E1114;        --color-ink: #EEEBE5;
   --color-sheet: #191D22;        --color-ink-hover: #FFFFFF;
   --color-sunk: #23292F;         --color-on-ink: #0E1114;
   --color-band: #07090B;         --color-prose: #C9CAC7;
   --color-band-raised: #14181C;  --color-muted: #A3A7AA;
   --color-line: #2A3036;         --color-subtle: #8F9498;
   --color-line-strong: #3A4148;  --color-band-text: #EEEBE5;
   --color-control: #6E7781;      --color-band-muted: #B4B9BB;
   --color-line-band: #262B30;    --color-band-subtle: #9AA0A3;
   --color-control-band: #6E7781; --color-gov: #E46A85;
                                  --color-lab: #72BBAE;
                                  --color-live: #A9D677;
   ========================================================================= */
```

### 1.4 Acceptance

- `npm run build` passes. Every page renders on paper with ink text; no page is blank, unreadable or unstyled. Buttons that were gold are ink with white labels; navy panels are white.
- In the built CSS (`ls out/_next/static/chunks/*.css`), `grep -o 'text-name{[^}]*}' out/_next/static/chunks/*.css` shows `font-weight:var(--tw-font-weight,var(--text-name--font-weight))` (the 300/400 switch depends on it). If it shows a literal weight instead, add to the end of `@layer components`: `@media (min-width: 30rem) { .text-name { font-weight: 300; } } @media (min-width: 47.5rem) { .text-display { font-weight: 300; } }` and delete the two `:root` weight media queries.
- `grep -c 'background-color:transparent' out/_next/static/chunks/*.css` is at least 1 (`bg-transparent` survives the palette reset).
- No `SOFT` and no `fraunces`/`geist` in `app/globals.css`.

### 1.5 Verify

```bash
npm run lint && npx tsc --noEmit --incremental false && npm run build
grep -c -- '--color-' app/globals.css
grep -n 'SOFT\|fraunces\|geist' app/globals.css   # prints nothing
```

---

## Task 2 — Fonts (commit 1)

### 2.1 What

Newsreader (display, headings, reading) and Hanken Grotesk (UI and body) preloaded; IBM Plex Mono (code only) and Source Serif 4 (glyph fallback for Greek, ḥ, ẓ) lazy; the Newsreader italic lazy and on case studies only. next/font variables are named `--nf-*` so they never collide with Tailwind's `--font-*` theme variables.

**Why the serif stack differs from DESIGN-SPEC §2.5.2** (it is a fix, the values are the same): next/font adds a size-adjusted local fallback face (`'Newsreader Fallback'`, Times New Roman with **no** `unicode-range`) to the family variable when `adjustFontFallback` is on. That face has Greek and Latin Extended glyphs, so a glyph Newsreader lacks would render in Times and Source Serif 4 would never be reached. So: `adjustFontFallback: false` and no `fallback` on both serif calls (their variables then hold only the family), and `app/globals.css` supplies the metric-matched fallback itself as `"Newsreader Fallback Latin"`, limited to the Latin range (Task 1). Order in `--font-heading`: Newsreader → Newsreader Fallback Latin → Source Serif 4 → system. Source Serif 4 is not first because next/font emits **all** its subsets, Latin included: first in the stack it would set every heading in Source Serif.

### 2.2 Where

New `app/fonts.ts`, new `app/[locale]/work/[slug]/fonts.ts`, edits in `app/[locale]/layout.tsx` and `app/[locale]/work/[slug]/page.tsx`.

### 2.3 How

**a)** Create `app/fonts.ts`:

```ts
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader, Source_Serif_4 } from 'next/font/google';

/**
 * The site's fonts. Imported by app/[locale]/layout.tsx (and the 404 in
 * app/global-not-found.tsx). The variables are --nf-*, mapped in the @theme
 * block of app/globals.css to --font-heading / --font-sans / --font-mono.
 * Preload budget: 162.7 KiB per route (Newsreader 128.8 + Hanken 33.9),
 * ceiling 165 KiB. Don't add weights, axes or preloaded files.
 */

// Newsreader roman, variable, with the optical-size axis (no `weight`: a
// custom axis needs the variable file). adjustFontFallback is off and there is
// no `fallback` list on purpose: globals.css declares "Newsreader Fallback
// Latin" (metric-matched, Latin range only) so glyphs Newsreader lacks reach
// Source Serif 4. See docs/redesign/01-foundations.md Task 2.
export const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--nf-serif',
  adjustFontFallback: false,
});

// Hanken Grotesk, variable: 400 / 500 / 600 come from one file.
export const sans = Hanken_Grotesk({
  subsets: ['latin'],
  style: ['normal'],
  display: 'swap',
  variable: '--nf-sans',
  fallback: ['Helvetica Neue', 'Arial', 'sans-serif'],
});

// Code in "Under the hood" only. Lazy.
export const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-mono',
  fallback: ['ui-monospace', 'Menlo', 'monospace'],
});

// Glyph fallback for Greek, ḥ, ẓ in hadith, physics and falak prose. Lazy:
// the browser fetches a subset file only when such a glyph is on the page.
export const serifFallback = Source_Serif_4({
  subsets: ['latin-ext', 'greek'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-fallback',
  adjustFontFallback: false,
});
```

**b)** Create `app/[locale]/work/[slug]/fonts.ts`:

```ts
import { Newsreader } from 'next/font/google';

/**
 * Newsreader italic, case studies only: <em> in prose and the italic English
 * translation under Indonesian screenshot captions (.tr). Lazy; it adds no
 * preload to the route.
 */
export const serifItalic = Newsreader({
  subsets: ['latin'],
  weight: ['400'],
  style: ['italic'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-italic',
  adjustFontFallback: false,
});
```

**c)** `app/[locale]/work/[slug]/page.tsx`. After the line `import ScreenshotGallery from '@/components/ScreenshotGallery';` add

```tsx
import { serifItalic } from './fonts';
```

and replace

```tsx
    <article className="pt-page-top pb-8">
```

with

```tsx
    <article className={`${serifItalic.variable} pt-page-top pb-8`}>
```

**d)** `app/[locale]/layout.tsx`. Replace

```tsx
import type { Metadata } from 'next';
import { Fraunces, Geist, Geist_Mono } from 'next/font/google';
```

with

```tsx
import type { Metadata, Viewport } from 'next';
import { mono, sans, serif, serifFallback } from '../fonts';
import IntroGate from '@/components/IntroGate';
import { INTRO_SCRIPT } from '@/lib/intro';
```

Delete the whole font block, from the comment line `// Fraunces is loaded as a variable font so the optical-size and SOFT axes are` down to and including the `});` that closes `const geistMono = Geist_Mono({`. In its place put:

```tsx
export const viewport: Viewport = {
  themeColor: '#F3F3F0',
  colorScheme: 'light',
};
```

(This is the one hex value allowed outside `globals.css`: the `<meta name="theme-color">` can't read a CSS variable. It must equal `--color-paper`.)

Replace the `className` line of `<html>` (phase 0 already added `data-scroll-behavior="smooth"` above it):

```tsx
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`}
```

with

```tsx
      className={`${serif.variable} ${sans.variable} ${mono.variable} ${serifFallback.variable}`}
      // The intro script below sets data-intro before hydration.
      suppressHydrationWarning
```

Replace

```tsx
      <body>
        <script
          type="application/ld+json"
```

with

```tsx
      <body>
        {/* Runs before the body paints: if this tab has already seen the
            intro, the folio marks must not replay (DESIGN-SPEC §7.1 rule 4). */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <IntroGate />
        <script
          type="application/ld+json"
```

Replace the skip link's class string

```tsx
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded focus:bg-gold focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-navy"
```

with

```tsx
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-control focus:bg-ink focus:px-4 focus:py-3 focus:text-small focus:font-medium focus:text-on-ink"
```

### 2.4 Acceptance

- `out/en/index.html` preloads exactly two font files. Their total is ≤ 165 KiB (expected 162.7 KiB):

```bash
node -e '
const fs=require("fs"),h=fs.readFileSync("out/en/index.html","utf8");
const f=[...h.matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)].map(m=>m[0].match(/href="([^"]+)"/)[1]);
let t=0;for(const x of f){const s=fs.statSync("out"+x).size;t+=s;console.log(x,s)}console.log("total KiB",(t/1024).toFixed(1),f.length,"files")'
```

- Same command on `out/en/work/aksara/index.html` prints the same two files (the italic is not preloaded).
- In the browser (built site), `getComputedStyle(document.querySelector('h1')).fontFamily` starts with `__Newsreader` or `"Newsreader"` and `getComputedStyle(document.body).fontFamily` starts with the Hanken family.
- `getComputedStyle(document.documentElement).fontSynthesis` is `'none'`.
- On `/en/work/falak-visualizer/` (Greek and transliteration in prose, if present) the Network panel shows a Source Serif 4 file loading only when such a glyph is on screen. If no page has one, skip this check.

**Performance gate (DECISIONS §1).** Run Lighthouse mobile on the built site:

```bash
(python3 -m http.server 4173 -d out >/dev/null 2>&1 &) ; sleep 1
CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())") \
  npx -y lighthouse@12 http://127.0.0.1:4173/en/ --only-categories=performance --form-factor=mobile \
  --chrome-flags="--headless=new" --quiet --output=json --output-path="${TMPDIR:-/tmp}/lh-en.json"
node -e 'const r=require(process.argv[1]);console.log("perf",Math.round(r.categories.performance.score*100),"LCP",r.audits["largest-contentful-paint"].displayValue)' "${TMPDIR:-/tmp}/lh-en.json"
```

If performance is below 90 **and** the font requests are on the critical path in the report, switch `serif` to the static fallback (DESIGN-SPEC §2.5.2): replace its options with `{ subsets: ['latin'], weight: ['300', '400'], style: ['normal'], display: 'swap', variable: '--nf-serif', adjustFontFallback: false }`, rebuild, rerun, and record both scores in the PR. Optical sizing is lost; nothing else changes.

### 2.5 Verify

```bash
npm run build && grep -c 'nf-serif' out/en/index.html
```

---

## Task 3 — Intro gate and Reveal (commit 1: the layout in Task 2 imports it)

### 3.1 What

Two small client pieces the motion system needs. `IntroGate` marks the tab as "intro seen" 1.4 s after the first page mounts, so the one on-load moment (folio marks `register` on the home preview plate and on a directly loaded case-study hero) plays once per tab. `Reveal` arms below-the-fold screenshots so they `develop` once when they scroll in. Nothing is hidden by the server, and nothing on screen at hydration is ever armed: the h1, the LCP image and every button are opaque in the first frame.

### 3.2 Where

New `lib/intro.ts`, `components/IntroGate.tsx`, `components/Reveal.tsx`.

### 3.3 How

`lib/intro.ts`:

```ts
/**
 * Inline script for <body>: runs before first paint. If this tab has already
 * seen the intro, mark <html data-intro="seen"> so `register` doesn't replay.
 * Kept out of components/IntroGate.tsx: a 'use client' module's string export
 * reaches a server importer as a client reference, not as the string.
 */
export const INTRO_KEY = 'afm-intro';
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem('${INTRO_KEY}'))document.documentElement.dataset.intro='seen'}catch(e){}`;
```

`components/IntroGate.tsx`:

```tsx
'use client';

import { useEffect } from 'react';
import { INTRO_KEY } from '@/lib/intro';

/**
 * Once the first page of a tab has been up for 1.4s (longer than the
 * `register` animation: 290ms delay + 720ms), remember it for the session and
 * mark <html>, so client-side navigations and reloads in this tab start with
 * everything in place.
 */
export default function IntroGate() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {
        // Private mode or storage disabled: the intro may replay; harmless.
      }
      document.documentElement.dataset.intro = 'seen';
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
```

`components/Reveal.tsx`:

```tsx
'use client';

/**
 * Reveal: the `develop` entrance for screenshots BELOW THE FOLD. Wrap exactly
 * one child (the image); the element itself is the plate frame and never
 * moves. Never for headings, paragraphs, numbers or buttons, and never for an
 * image that can be the LCP element.
 *
 * - The server HTML is the final state. Only elements whose top is below 88%
 *   of the viewport after hydration are armed, so nothing visible blinks out.
 * - One shared IntersectionObserver; no scroll listeners.
 * - Once per element per tab: `seen` lives in module scope, so navigating back
 *   to a page doesn't replay it.
 * - Reduced motion or no IntersectionObserver: never armed.
 * - Waits for the image to load, at most 600ms.
 * - React never renders data-reveal, so a re-render can't reset it.
 */

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

const seen = new Set<string>();
const ids = new Map<Element, string>();
let io: IntersectionObserver | null = null;

function show(el: HTMLElement) {
  const id = ids.get(el);
  if (id) seen.add(id);
  ids.delete(el);
  el.dataset.reveal = 'shown';
  // Drop the attribute once settled (900ms develop + margin), so nothing
  // keeps overriding the element's own transitions.
  window.setTimeout(() => {
    delete el.dataset.reveal;
  }, 1200);
}

function observer(): IntersectionObserver {
  if (io) return io;
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io?.unobserve(el);
        const img = el.querySelector('img');
        if (img && !img.complete) {
          const timer = window.setTimeout(() => show(el), 600);
          img.addEventListener(
            'load',
            () => {
              window.clearTimeout(timer);
              show(el);
            },
            { once: true }
          );
        } else {
          show(el);
        }
      }
    },
    // Fires when the element's top is 12% above the viewport's bottom edge.
    { rootMargin: '0px 0px -12% 0px', threshold: 0 }
  );
  return io;
}

export default function Reveal({
  id,
  className,
  style,
  children,
}: {
  /** Unique per page and stable across renders, e.g. `shot-lab-${slug}`. */
  id: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || seen.has(id)) return;
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Already on screen (or above it): stay put.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.88) return;

    el.dataset.reveal = 'armed';
    ids.set(el, id);
    const o = observer();
    o.observe(el);
    return () => {
      o.unobserve(el);
      ids.delete(el);
      delete el.dataset.reveal;
    };
  }, [id]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
```

### 3.4 Acceptance

- Load `/en/` in a fresh tab: `document.documentElement.dataset.intro` is `undefined` at load and `"seen"` after 1.5 s; reload: it is `"seen"` before any script but the inline one runs (check `view-source` has the inline script as the first child of `<body>`).
- No hydration warning in the console on `/en/` (the `suppressHydrationWarning` on `<html>`).

### 3.5 Verify

`npm run lint && npx tsc --noEmit --incremental false`.

---

## Task 4 — The folio pattern (commit 2)

### 4.1 What

The folio marks tile: the four corner brackets of the logo, read as printer's crop marks, with a registration target in one cell of four. This is the reference tile from `docs/redesign/PROMPT-PATTERN.md` (Prompt 1), used unchanged (240×240, four 120-unit cells, stroke 1.25, `currentColor`; rendered 3×3 and checked seamless). It ships as a CSS mask through the `pattern-folio` utility (Task 1), so it recolours with `text-*` and its opacity is an `opacity-*` utility.

It replaces both `folio.svg` (120 px, brackets only) and `folio-reg.svg` from DESIGN-SPEC §4.1: one file serves every placement. Equivalent sizes, because one 240 tile is 2×2 of DESIGN-SPEC's 120 tiles:

| Placement (DESIGN-SPEC §4.3) | DESIGN-SPEC tile | Use |
| --- | --- | --- |
| Private cover field | 6rem | `pattern-folio [--tile:12rem]` (the default) |
| Home binding strip, 48 px tall | 3rem, `repeat-x` | `pattern-folio [--tile:6rem]` on a 48 px box: the top row of cells (target, plain, target…) |
| 404 band, 96 px tall | registration 12rem | `pattern-folio [--tile:12rem]` on a 96 px box |
| ⌘K / lab "no results" strip, 48 px | 3rem | `pattern-folio [--tile:6rem]` |

### 4.2 Where

New `public/images/patterns/folio.svg`.

### 4.3 How

Create the file with exactly this content (one line, 424 bytes, no trailing newline needed):

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12v-12M10 142V130h12M98 130h12v12M10 218v12h12M98 230h12v-12M130 22V10h12M218 10h12v12M130 98v12h12M218 110h12v-12M130 142V130h12M218 130h12v12M130 218v12h12M218 230h12v-12M60 44v32M44 60h32"/><circle cx="60" cy="60" r="7"/></svg>
```

(As a mask image the SVG has no inherited colour, so `currentColor` resolves to black: fully opaque strokes, which is what a mask needs. The visible colour comes from the element's `background-color: currentColor`.)

Usage, always on an empty, `aria-hidden` element that contains no text:

```tsx
<div className="relative h-12 overflow-hidden border-y border-line text-ink" role="presentation">
  <span aria-hidden="true" className="pattern-folio inset-0 opacity-7 [--tile:6rem]" />
</div>
```

### 4.4 Acceptance

Temporarily paste the snippet above at the top of `app/[locale]/about/page.tsx`'s returned JSX, build, look at `/en/about/` at 1440 and 390: a 48 px strip of faint crop marks with a registration target every other cell, crisp, no seams. Remove the snippet before committing.

### 4.5 Verify

`wc -c public/images/patterns/folio.svg` prints `424` (± 1 for a newline).

---

## Task 5 — The brand mark for a light ground (commit 3)

### 5.1 What

Today's `logo-mark.svg` is a navy square with gold brackets and an "A" set as `<text>` in Playfair Display 800. An SVG loaded as an image cannot use web fonts, so the A renders in whatever serif the visitor has. Redraw it for Kertas: ink square, paper corner brackets, and an **outlined** Newsreader "A" (the glyph as a path, Newsreader opsz 36, weight 500, outlined with fontTools from the Google Fonts variable file). Same composition as the mock's header mark (DESIGN-SPEC §5, `BrandMark`). Then regenerate the favicon set from it with a one-off local script, and add `components/BrandMark.tsx`, which draws the same mark inline (no image request, recolours with tokens) for the header (phase 3) and the 404.

This stays the one logo for the site (CLAUDE.md, "Things to explicitly NOT build").

### 5.2 Where

`public/images/brand/logo-mark.svg` (replace), `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` (regenerate), new `components/BrandMark.tsx`.

### 5.3 How

**a)** Replace `public/images/brand/logo-mark.svg` with exactly:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="2.5" fill="#111416"/><path d="M8 17V8h9M47 8h9v9M8 47v9h9M47 56h9v-9" fill="none" stroke="#F3F3F0" stroke-width="2.4" stroke-linecap="square"/><path fill="#F3F3F0" d="M25.93 35.59V34.18H36.81V35.59ZM41.46 42.15 43.87 42.99V43.59H34.85V42.99L37.62 42.18L30.21 24.8L31.04 24.75L24.2 42.16L26.91 42.99V43.59H20.13V42.99L22.57 42.15L30.99 21.41H32.48Z"/></svg>
```

(`#111416` = ink, `#F3F3F0` = paper. An SVG served as a file can't read CSS variables, so these two hex values are the documented exception, like `themeColor`.)

**b)** Regenerate the icons with a one-off script. Keep the script **outside the repo**. From the repo root:

```bash
mkdir -p "${TMPDIR:-/tmp}/afm-icons" && cat > "${TMPDIR:-/tmp}/afm-icons/make-icons.mjs" <<'EOF'
// One-off: render app/icon.png (512), app/apple-icon.png (180, square corners:
// iOS rounds them itself) and app/favicon.ico (16/32/48 PNGs in an ICO
// container) from public/images/brand/logo-mark.svg. Uses the sharp that ships
// as Next's optional dependency. Run from the repo root.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.cwd();
const require = createRequire(join(repo, 'package.json'));
const sharp = require('sharp');

const svg = readFileSync(join(repo, 'public/images/brand/logo-mark.svg'), 'utf8');
if (!svg.includes('rx="2.5"')) throw new Error('logo-mark.svg is not the Kertas mark');
const rounded = Buffer.from(svg);
const square = Buffer.from(svg.replace('rx="2.5"', 'rx="0"'));
const render = (buf, size) =>
  sharp(buf, { density: 1152 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

writeFileSync(join(repo, 'app/icon.png'), await render(rounded, 512));
writeFileSync(join(repo, 'app/apple-icon.png'), await render(square, 180));

const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map((s) => render(rounded, s)));
const head = Buffer.alloc(6);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const dir = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0);
  e.writeUInt8(s, 1);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(pngs[i].length, 8);
  e.writeUInt32LE(offset, 12);
  offset += pngs[i].length;
  return e;
});
writeFileSync(join(repo, 'app/favicon.ico'), Buffer.concat([head, ...dir, ...pngs]));
console.log('icon.png 512, apple-icon.png 180, favicon.ico 16/32/48 written');
EOF
node "${TMPDIR:-/tmp}/afm-icons/make-icons.mjs"
file app/icon.png app/apple-icon.png app/favicon.ico
```

Expected sizes: `icon.png` ≈ 8 KB, `apple-icon.png` ≈ 2 KB, `favicon.ico` ≈ 1.5 KB. Look at `app/icon.png` with the Read tool: ink square, four paper brackets, a serif "A" centred.

**c)** Create `components/BrandMark.tsx`:

```tsx
import { cx } from '@/lib/cx';

/**
 * The AFM mark, drawn inline: ink square, paper corner brackets, outlined
 * Newsreader "A". Same geometry as public/images/brand/logo-mark.svg, but
 * coloured by tokens (so print and the Tinta palette follow) and with no
 * image request. Decorative: the visible "AFM Studio" text names the link.
 * `register` makes the brackets settle once (the 404 page).
 */
export default function BrandMark({ className, register = false }: { className?: string; register?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cx('shrink-0', register && 'bm-register', className)}
    >
      <rect width="64" height="64" rx="2.5" className="fill-ink" />
      <g fill="none" strokeWidth="2.4" strokeLinecap="square" className="stroke-paper">
        <path className="bm-b bm-tl" d="M8 17V8h9" />
        <path className="bm-b bm-tr" d="M47 8h9v9" />
        <path className="bm-b bm-bl" d="M8 47v9h9" />
        <path className="bm-b bm-br" d="M47 56h9v-9" />
      </g>
      <path
        className="fill-paper"
        d="M25.93 35.59V34.18H36.81V35.59ZM41.46 42.15 43.87 42.99V43.59H34.85V42.99L37.62 42.18L30.21 24.8L31.04 24.75L24.2 42.16L26.91 42.99V43.59H20.13V42.99L22.57 42.15L30.99 21.41H32.48Z"
      />
    </svg>
  );
}
```

### 5.4 Acceptance

- `/en/` header and footer show the new mark (they still load the SVG file through `next/image` until phase 3). The browser tab shows the ink favicon.
- `grep -c '<text' public/images/brand/logo-mark.svg` prints `0`.

### 5.5 Verify

`npm run build && ls -la out/icon.png out/apple-icon.png out/favicon.ico`

---

## Task 6 — Base primitives in `components/ui/` (commit 2)

### 6.1 What

Small, server-safe building blocks (no hooks, no `'use client'`), so every later phase writes `<Button variant="secondary">` instead of re-typing a 14-class string (today the primary button string is copy-pasted 8 times and the outline button about 15). Each also exports its class function for client components that render their own element (`buttonClasses`, `textLinkClasses`).

| Primitive | What it renders | Spec |
| --- | --- | --- |
| `Container` | `mx-auto w-full max-w-page px-gutter`: 1200 px of content + gutters | §2.6 |
| `Section` | `<section class="pt-section">` + Container, optional hairline | §2.6 |
| `Button` | primary (ink fill) / secondary (1 px ink border) / quiet; sm/md/lg; paper/band tone; renders a locale `Link`, `<a>` or `<button>` | §2.1, §2.7 |
| `TextLink` | underlined ink link, optional → / ← | §2.5, §7.1 rule 6 |
| `Label` | 14 px Hanken 500 `text-subtle` (or 600 ink for "On screen", "In numbers") | §2.5.3 |
| `Sheet` | white surface with a 1 px `line` border; `interactive` → `control` border on hover/focus-within | §2.1 |
| `FolioMarks` | the four crop-mark spans; `always` / `hover` (mark) / `register` | §5.3 |
| `Plate` | every screenshot frame drawn from a file: 16:9 or native ratio, CSS crop, square corners, 1 px line outline, folio marks, optional develop and morph name | §2.8 |
| `PlateFrame` | the same frame around **children** (a `<picture>`, an `<Image fill>`, a `PrivateCover fill`, a lightbox link, a `<ViewTransition>`); `variant` exhibit / hero / card / thumb / detail sets the ratio and the default marks | §2.8, §5.3 |
| `Arrow` | → / ← glyph that slides 3 px on `.group` hover | §7.2 |

None of them renders a filled colour other than ink. None takes a colour prop.

### 6.2 Where

New `lib/cx.ts` and `components/ui/{Container,Section,Button,TextLink,Label,Sheet,FolioMarks,Plate,PlateFrame,Arrow}.tsx`. Every primitive is a **named** export and none has a default export (`import { Plate } from '@/components/ui/Plate'`). `docs/redesign/CONTRACTS.md` §2 lists the frozen props.

### 6.3 How

`lib/cx.ts`:

```ts
/** Join class names, skipping falsy parts. No merging: never pass two classes for the same property. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
```

`components/ui/Container.tsx`:

```tsx
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type Tag = 'div' | 'section' | 'header' | 'footer' | 'nav' | 'article' | 'aside';

/**
 * The one page width: 1200px of content plus the gutter on each side
 * (20px at 390, 48px at 1440). Header, sections and footer all use it, so
 * every left edge lines up.
 */
export function Container({
  as: Tag = 'div',
  className,
  children,
  ...rest
}: { as?: Tag; className?: string; children: ReactNode } & Omit<HTMLAttributes<HTMLElement>, 'className' | 'children'>) {
  return (
    <Tag className={cx('mx-auto w-full max-w-page px-gutter', className)} {...rest}>
      {children}
    </Tag>
  );
}
```

`components/ui/Section.tsx`:

```tsx
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Container } from './Container';

/**
 * A page section: --section (64 → 104px) above it, content in the Container.
 * `rule` draws a hairline across the content width (not the gutters) at the
 * top. Lists and tables inside open with their own 1px ink rule.
 */
export function Section({
  id,
  labelledBy,
  rule = false,
  className,
  innerClassName,
  children,
}: {
  id?: string;
  /** id of the section's h2, for aria-labelledby. */
  labelledBy?: string;
  rule?: boolean;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx('pt-section', className)}>
      <Container>
        <div className={cx(rule && 'border-t border-line pt-8', innerClassName)}>{children}</div>
      </Container>
    </section>
  );
}
```

`components/ui/Arrow.tsx`:

```tsx
import { cx } from '@/lib/cx';

/**
 * → or ←, sliding 3px on hover/focus of the nearest .group. Only on
 * "Read the case study"-style text links, the next card and back/previous
 * links (DESIGN-SPEC §7.1 rule 6). An inline-block, so a parent's underline
 * doesn't run under it.
 */
export function Arrow({ direction = 'forward', className }: { direction?: 'forward' | 'back'; className?: string }) {
  return (
    <span aria-hidden="true" className={cx(direction === 'back' ? 'arrow-back' : 'arrow', className)}>
      {direction === 'back' ? '←' : '→'}
    </span>
  );
}
```

`components/ui/Button.tsx`:

```tsx
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { cx } from '@/lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type Tone = 'paper' | 'band';

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border font-sans font-medium leading-none no-underline ' +
  'transition-[background-color,border-color,color,translate] duration-(--dur-hover) ease-standard active:translate-y-px';

const HEIGHT: Record<ButtonSize, string> = {
  sm: 'min-h-touch text-small',
  md: 'min-h-touch text-ui',
  lg: 'min-h-12 text-ui',
};
const PADDING: Record<ButtonSize, string> = { sm: 'px-4', md: 'px-5', lg: 'px-6' };

const LOOK: Record<Tone, Record<ButtonVariant, string>> = {
  paper: {
    primary: 'border-transparent bg-ink text-on-ink hover:bg-ink-hover',
    secondary: 'border-ink bg-transparent text-ink hover:bg-sunk',
    quiet: 'border-transparent bg-transparent text-ink underline-offset-[0.22em] hover:underline',
  },
  band: {
    primary: 'border-transparent bg-band-text text-band hover:bg-sheet',
    secondary: 'border-control-band bg-transparent text-band-text hover:border-band-text hover:bg-band-raised',
    quiet: 'border-transparent bg-transparent text-band-text underline-offset-[0.22em] hover:underline',
  },
};

/**
 * Class string for a button-shaped control. One `primary` per screen (the
 * page's single filled element); everything else is secondary or quiet.
 * Client components that render their own <button>/<Link> use this directly.
 */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  tone = 'paper',
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; tone?: Tone; block?: boolean } = {}): string {
  return cx(BASE, HEIGHT[size], variant === 'quiet' ? 'px-2' : PADDING[size], LOOK[tone][variant], block && 'w-full');
}

/**
 * True for a path inside this app that next-intl should prefix with the
 * locale. Static files (/CV_….pdf, /og/x.png) and other origins are not.
 */
export function isAppPath(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const path = href.split(/[?#]/)[0];
  return !/\.[a-z0-9]{2,5}$/i.test(path);
}

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  tone?: Tone;
  /** Full width. */
  block?: boolean;
  className?: string;
  children: ReactNode;
};
type AsLink = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children' | 'href'> & {
    href: string;
    /** React view-transition types for this navigation (app paths only). */
    transitionTypes?: string[];
  };
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined };

/**
 * A button or a link that looks like one. With `href`: an app path becomes a
 * locale-aware <Link> (default prefetch; use HoverPrefetchLink +
 * buttonClasses() inside long lists), anything else a plain <a> in the same
 * tab. Without `href`: a <button type="button">.
 */
export function Button(props: AsLink | AsButton) {
  if (props.href !== undefined) {
    const { variant, size, tone, block, className, children, href, transitionTypes, ...rest } = props;
    const classes = cx(buttonClasses({ variant, size, tone, block }), className);
    if (isAppPath(href)) {
      return (
        <Link href={href} transitionTypes={transitionTypes} className={classes} {...rest}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }
  const { variant, size, tone, block, className, children, type = 'button', ...rest } = props;
  return (
    <button type={type} className={cx(buttonClasses({ variant, size, tone, block }), className)} {...rest}>
      {children}
    </button>
  );
}
```

`components/ui/TextLink.tsx`:

```tsx
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { cx } from '@/lib/cx';
import { Arrow } from './Arrow';
import { isAppPath, type Tone } from './Button';

/**
 * Links are underlined ink: 1px at 45%, full and 2px on hover. No hue means
 * "click" on this site; the underline does.
 */
export function textLinkClasses({ tone = 'paper', medium = false }: { tone?: Tone; medium?: boolean } = {}): string {
  return cx(
    'underline decoration-1 underline-offset-[0.22em] transition-[text-decoration-color] duration-(--dur-hover) ease-standard hover:decoration-2',
    tone === 'band'
      ? 'text-band-text decoration-band-text/45 hover:decoration-band-text'
      : 'text-ink decoration-ink/45 hover:decoration-ink',
    medium && 'font-medium'
  );
}

/**
 * An inline text link. `arrow` only for "Read the case study"-style primary
 * text links and back/previous links (DESIGN-SPEC §7.1 rule 6).
 */
export function TextLink({
  href,
  arrow,
  tone,
  medium,
  className,
  children,
  transitionTypes,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'> & {
  href: string;
  arrow?: 'forward' | 'back';
  tone?: Tone;
  medium?: boolean;
  className?: string;
  children: ReactNode;
  transitionTypes?: string[];
}) {
  const classes = cx(textLinkClasses({ tone, medium }), arrow && 'group', className);
  const content =
    arrow === 'back' ? (
      <>
        <Arrow direction="back" /> {children}
      </>
    ) : arrow === 'forward' ? (
      <>
        {children} <Arrow />
      </>
    ) : (
      children
    );
  if (isAppPath(href)) {
    return (
      <Link href={href} transitionTypes={transitionTypes} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={classes} {...rest}>
      {content}
    </a>
  );
}
```

`components/ui/Label.tsx`:

```tsx
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { Tone } from './Button';

type Tag = 'span' | 'p' | 'dt' | 'div' | 'h2' | 'h3';

/**
 * The 14px label: dt, column heads, status lines, captions' meta. Sentence
 * case, never uppercase or letter-spaced, never mono. `strong` is the 600 ink
 * variant for "On screen", "Key decisions", "In numbers".
 */
export function Label({
  as: Tag = 'span',
  tone = 'paper',
  strong = false,
  id,
  className,
  children,
}: {
  as?: Tag;
  tone?: Tone;
  strong?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  const colour =
    tone === 'band' ? (strong ? 'text-band-text' : 'text-band-subtle') : strong ? 'text-ink' : 'text-subtle';
  return (
    <Tag id={id} className={cx('font-sans text-label', strong && 'font-semibold', colour, className)}>
      {children}
    </Tag>
  );
}
```

`components/ui/Sheet.tsx`:

```tsx
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type Tag = 'div' | 'article' | 'section' | 'aside' | 'li';

/**
 * A white sheet on paper. White on paper is 1.11:1 and dissolves, so a sheet
 * ALWAYS has a 1px line border. `interactive` (the sheet is or contains the
 * card link) moves the border to `control` on hover and keyboard focus.
 * Square corners. Never put a sheet inside a sheet.
 */
export function Sheet({
  as: Tag = 'div',
  interactive = false,
  className,
  children,
  ...rest
}: { as?: Tag; interactive?: boolean; className?: string; children: ReactNode } & Omit<
  HTMLAttributes<HTMLElement>,
  'className' | 'children'
>) {
  return (
    <Tag
      className={cx(
        'border border-line bg-sheet',
        interactive && 'transition-colors duration-(--dur-hover) ease-standard hover:border-control focus-within:border-control',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
```

`components/ui/FolioMarks.tsx`:

```tsx
import { cx } from '@/lib/cx';

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;

/**
 * Four crop marks around the nearest positioned ancestor (which must not clip).
 * - mode 'always': 18px arms, 14px outside the frame (exhibit and hero plates).
 * - mode 'hover': 12px arms, 10px outside, hidden until the parent .group is
 *   hovered or holds focus, then they step 4px inward (the `mark` hover).
 *   Hidden below 640px.
 * - register: settle onto the plate once per tab (the page's one on-load moment).
 * - hideBelowSm: hide 'always' marks below 640px (the case hero goes edge to edge there).
 */
export function FolioMarks({
  mode = 'always',
  register = false,
  tone = 'paper',
  hideBelowSm = false,
}: {
  mode?: 'always' | 'hover';
  register?: boolean;
  tone?: 'paper' | 'band';
  hideBelowSm?: boolean;
}) {
  return (
    <>
      {CORNERS.map((c) => (
        <span
          key={c}
          aria-hidden="true"
          className={cx(
            'fm',
            `fm-${c}`,
            mode === 'hover' && 'fm-hover',
            register && 'fm-register',
            tone === 'band' && 'fm-band',
            hideBelowSm && 'fm-sm-hide'
          )}
        />
      ))}
    </>
  );
}
```

`components/ui/Plate.tsx`:

```tsx
import Image from 'next/image';
import { ViewTransition, type CSSProperties, type ReactNode } from 'react';
import Reveal from '@/components/Reveal';
import { cx } from '@/lib/cx';
import { FolioMarks } from './FolioMarks';

export interface PlateCrop {
  /** Crop box in the file's own pixels. h defaults to w × 9/16 (a 16:9 crop). */
  x: number;
  y: number;
  w: number;
  h?: number;
}

/**
 * Every screenshot frame (DESIGN-SPEC §2.8). Square corners, a 1px line
 * outline, the image never filtered, tinted or zoomed: the proof is never
 * altered. A crop is CSS over the original file, never a pre-cut image.
 *
 *   exhibit  <Plate ratio="video" crop={screen.preview} marks="always" morphName={`shot-${slug}`} />
 *   hero     <Plate ratio="native" marks="always" register hideMarksBelowSm priority morphName=… />
 *   card     <Plate ratio="video" src={thumb} focus="top left" marks="hover" />  (parent has .group)
 *   detail   <Plate crop={{ x, y, w, h }} />
 *   thumb    <Plate ratio="video" src={thumbSm} focus="top left" />
 *
 * Rules: `priority` for the one LCP image (it is never developed); `developId`
 * only for plates below the fold; `morphName` only where the view-transition
 * naming rules in docs/redesign/03-chrome.md (Task 8) allow it, one per page.
 * The parent of a plate with marks must not clip (overflow visible).
 */
export function Plate({
  src,
  alt,
  width,
  height,
  ratio = 'video',
  crop,
  focus = 'top',
  marks = 'none',
  register = false,
  hideMarksBelowSm = false,
  developId,
  priority = false,
  morphName,
  caption,
  className,
}: {
  src: string;
  alt: string;
  /** The file's intrinsic size. */
  width: number;
  height: number;
  /** 'video' = 16:9 frame; 'native' = the file's own ratio. Ignored when `crop` is set. */
  ratio?: 'video' | 'native';
  crop?: PlateCrop;
  /** object-position inside a 16:9 frame without a crop. */
  focus?: string;
  marks?: 'always' | 'hover' | 'none';
  register?: boolean;
  hideMarksBelowSm?: boolean;
  developId?: string;
  priority?: boolean;
  morphName?: string;
  caption?: ReactNode;
  className?: string;
}) {
  const cropH = crop ? (crop.h ?? (crop.w * 9) / 16) : 0;
  const aspectRatio = crop ? `${crop.w} / ${cropH}` : ratio === 'native' ? `${width} / ${height}` : '16 / 9';

  let imgClass = '';
  let imgStyle: CSSProperties | undefined;
  if (crop) {
    // width = W/w, left = -x/w, top = -y/h (percent of the frame).
    imgStyle = {
      position: 'absolute',
      maxWidth: 'none',
      height: 'auto',
      width: `${(width / crop.w) * 100}%`,
      left: `${(-crop.x / crop.w) * 100}%`,
      top: `${(-crop.y / cropH) * 100}%`,
    };
  } else if (ratio === 'native') {
    imgClass = 'block h-auto w-full';
  } else {
    imgClass = 'absolute inset-0 h-full w-full object-cover';
    imgStyle = { objectPosition: focus };
  }

  const image = (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      className={imgClass}
      style={imgStyle}
    />
  );

  const frameClass = 'relative overflow-hidden bg-sheet outline outline-line';
  const frameStyle: CSSProperties = { aspectRatio };
  // The LCP image is never developed: it must be opaque in the first frame.
  const frame =
    developId && !priority ? (
      <Reveal id={developId} className={frameClass} style={frameStyle}>
        {image}
      </Reveal>
    ) : (
      <div className={frameClass} style={frameStyle}>
        {image}
      </div>
    );

  return (
    <figure className={cx('relative', className)}>
      <div className="relative">
        {morphName ? (
          <ViewTransition name={morphName} share="morph" default="none">
            {frame}
          </ViewTransition>
        ) : (
          frame
        )}
        {marks !== 'none' && (
          <FolioMarks mode={marks} register={register} hideBelowSm={marks === 'always' && hideMarksBelowSm} />
        )}
      </div>
      {caption && (
        <figcaption className="mt-4.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
```

`components/ui/PlateFrame.tsx`:

```tsx
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { FolioMarks } from './FolioMarks';
import type { Tone } from './Button';

export type PlateVariant = 'exhibit' | 'hero' | 'card' | 'thumb' | 'detail';

/** 'video' = a 16:9 frame (the child fills it); 'native' = the child sets the height. */
const RATIO: Record<PlateVariant, 'video' | 'native'> = {
  exhibit: 'video',
  hero: 'native',
  card: 'video',
  thumb: 'video',
  detail: 'native',
};
const MARKS: Record<PlateVariant, 'always' | 'hover' | 'none'> = {
  exhibit: 'always',
  hero: 'always',
  card: 'hover',
  thumb: 'none',
  detail: 'none',
};

/**
 * The plate frame around children you render yourself: a <picture>, an
 * <Image fill>, a PrivateCover with `fill`, an image inside a lightbox link or
 * a <ViewTransition>. Same look as Plate (square, 1px line outline, white
 * ground, folio marks outside the corners); Plate is for a plain screen file.
 *
 *   exhibit  16:9, marks always         home preview pane, /work dossier
 *   hero     native, marks always (hidden below 640px)   case-study hero
 *   card     16:9, marks on hover (parent has .group)    lab cards, next card
 *   thumb    16:9, no marks              register and list thumbnails
 *   detail   native, no marks            case-study figures
 *
 * In a 16:9 frame the child must fill it (absolute / next/image `fill`,
 * object-cover); in a native frame it is `block h-auto w-full`. The outer
 * element must not be clipped by its parent, or the marks are cut off.
 */
export function PlateFrame({
  variant = 'card',
  marks,
  register = false,
  hideMarksBelowSm,
  tone = 'paper',
  className,
  frameClassName,
  children,
}: {
  variant?: PlateVariant;
  /** Overrides the variant's default marks. */
  marks?: 'always' | 'hover' | 'none';
  /** The marks settle once per tab (the page's one on-load moment). */
  register?: boolean;
  /** Hide 'always' marks below 640px. Default: true for hero, false otherwise. */
  hideMarksBelowSm?: boolean;
  tone?: Tone;
  className?: string;
  frameClassName?: string;
  children: ReactNode;
}) {
  const m = marks ?? MARKS[variant];
  return (
    <div className={cx('relative', className)}>
      <div
        className={cx(
          'relative overflow-hidden bg-sheet outline outline-line',
          RATIO[variant] === 'video' && 'aspect-video',
          frameClassName
        )}
      >
        {children}
      </div>
      {m !== 'none' && (
        <FolioMarks
          mode={m}
          register={register}
          tone={tone}
          hideBelowSm={m === 'always' && (hideMarksBelowSm ?? variant === 'hero')}
        />
      )}
    </div>
  );
}
```

### 6.4 Acceptance

Make a throwaway check page (do **not** commit it): `app/[locale]/ui-check/page.tsx` with `generateStaticParams` over `routing.locales`, `setRequestLocale(locale)`, and, inside a `<Container className="py-16 space-y-12">`:

- one of each button: `primary`, `secondary`, `quiet` × `sm`, `md`, `lg`; then the same three inside `<div data-tone="band" className="bg-band p-8">` with `tone="band"`;
- `<TextLink href="/work" arrow="forward">Read the case study</TextLink>` and `<TextLink href="/lab" arrow="back">All lab projects</TextLink>`;
- `<Label>Status</Label> <Label strong>In numbers</Label>`;
- `<Sheet interactive className="p-6">…</Sheet>`;
- `<div className="max-w-xl"><Plate src="/images/projects/aksara/hero.webp" alt="" width={1600} height={913} marks="always" /></div>`;
- `<div className="group max-w-xs"><Plate src="/images/projects/aksara/hero.webp" alt="" width={1600} height={913} marks="hover" focus="top left" /></div>`;
- `<div className="max-w-xl"><Plate src="/images/projects/aksara/hero.webp" alt="" width={1600} height={913} crop={{ x: 200, y: 120, w: 800 }} /></div>`;
- `<div className="max-w-xl"><PlateFrame variant="exhibit" register><Image src="/images/projects/aksara/hero.webp" alt="" fill sizes="36rem" className="object-cover object-top" /></PlateFrame></div>` (import `Image` from `next/image`);
- `<div className="group max-w-xs"><PlateFrame variant="card"><div className="absolute inset-0 bg-band" /></PlateFrame></div>`.

(Use whatever hero exists: `ls public/images/projects/aksara/`. After phase 2 the file moves to `screens/`.)

Build, open `/en/ui-check/` at 1440 and 390:

- primary is ink with a white label; secondary has a 1 px ink border; quiet underlines on hover; all at least 44 px tall (48 px for `lg`); `Tab` shows a 2 px ink ring 3 px out (paper-coloured ring on the band).
- The arrow slides 3 px right/left on hover.
- The `always` plate has four 18 px brackets 14 px outside its corners; the hover plate shows brackets only on hover, stepping inward; at 390 the hover marks never show.
- The cropped plate is 16:9 and shows the part of the screenshot starting 200 px in and 120 px down, not squashed.
- The `exhibit` frame is 16:9 with the image filling it and four brackets outside it (settling once on a fresh tab). The `card` frame shows its brackets only on hover. Both frames look exactly like the matching `Plate`.
- With DevTools → Rendering → `prefers-reduced-motion: reduce`, the hover marks appear in place without the step.

Delete `app/[locale]/ui-check/` before committing.

### 6.5 Verify

`npm run lint && npx tsc --noEmit --incremental false && npm run build`.

---

## Task 7 — The root redirect page (commit 1)

**What.** `public/index.html` (the meta-refresh front door) hardcodes the old navy and gold.

**Where.** `public/index.html`.

**How.** Replace

```css
      body {
        background: #0d1b2a;
        color: #e8e3d8;
```

with

```css
      body {
        background: #f3f3f0;
        color: #111416;
```

and replace

```css
      a { color: #c99a3e; }
```

with

```css
      a { color: #111416; text-decoration: underline; text-underline-offset: 0.22em; }
```

**Acceptance.** `http://127.0.0.1:4173/index.html` with JavaScript off and the refresh blocked (or read the file): ink on paper. `grep -c 'c99a3e\|0d1b2a' public/index.html` prints `0`.

---

## Task 8 — Docs: `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md` (commit 5)

### 8.1 What

Every later agent reads `CLAUDE.md` first and `DESIGN.md` for anything visual. Both still describe a dark navy/gold site with Fraunces, Geist and mono labels. Rewrite them for Kertas, and add a binding "UI, design and motion (every agent)" section to `CLAUDE.md` with a definition of done. `PRODUCT.md` names the old palette in one bullet.

### 8.2 `CLAUDE.md`

**a)** Replace the whole `## Design tokens` section (from the line `## Design tokens` down to, not including, `## Typography`) with:

````markdown
## Design tokens

`DESIGN.md` is the source of truth for the visual system ("Kertas", the paper
dossier); the measured values and their reasons are in
`docs/redesign/DESIGN-SPEC.md` §2. The tokens live in the `@theme` block of
`app/globals.css` (Tailwind v4). Never hardcode a hex value in a component.
Tailwind's default palette is switched off, so `bg-white` or `text-blue-500`
compile to nothing.

```css
--color-paper:   #F3F3F0;  /* page ground                                   */
--color-sheet:   #FFFFFF;  /* sheets, dialogs, plates: always border-line   */
--color-sunk:    #E7E8E4;  /* hover/active rows, chips, kbd, inline code    */
--color-band:    #16191C;  /* the back cover band, private covers           */
--color-line:    #D5D7D2;  /* hairlines (decorative)                        */
--color-control: #7E847D;  /* input and control borders (3:1)               */
--color-ink:     #111416;  /* text, links, primary button, focus ring       */
--color-prose:   #2A2F33;  /* long reading                                  */
--color-muted:   #4D5458;  /* secondary copy                                */
--color-subtle:  #5E666A;  /* captions, dt, column heads: the dimmest text  */
--color-gov:     #8E2A3B;  /* government marker: 8px square + word          */
--color-lab:     #0B6A61;  /* lab marker: 8px square + word                 */
--color-live:    #4F6410;  /* live dot: 8px circle + word                   */
```

Also: `band-raised`, `line-strong`, `line-band`, `control-band`, `ink-hover`,
`on-ink`, `band-text`, `band-muted`, `band-subtle` (see `app/globals.css`).

- Light-first. Paper is the page; the dark band is the back cover (footer).
  There is no theme toggle. The dark alternate palette "Tinta" is a drop-in
  token block in a comment at the end of `globals.css`, for the owner only.
- Ink is the only action colour. One filled (ink) button per screen; the
  header has none. Links are underlined; no hue means "click".
- No gradients, shadows, glow, blur or glass. Depth is paper → sheet (always
  with `border border-line`) → sunk, plus hairlines.
- Screenshots (plates), covers, sheets and the band are square. Controls 2px
  (`rounded-control`), dialogs 4px (`rounded-dialog`).
- Markers (`gov`, `lab`, `live`) are 8px shapes beside a word: never fills,
  links, buttons or text colour. Status is a glyph + a word, never colour
  alone. Errors are ink text with a glyph; there is no red.
- Old names (`navy`, `deck`, `deck-2`, `gold`, `cream`, `clay`, `lagoon`,
  `text-text-*`, `accent*`, `edge*`, `text-h1`, `text-stat`, `text-meta`,
  `rounded-media`) are aliases for one release. Don't write them in new code;
  the last redesign phase deletes them.
````

**b)** Replace the whole `## Typography` section (from `## Typography` down to, not including, `## Routing structure`) with:

````markdown
## Typography

```ts
// app/fonts.ts (next/font/google); variables set on <html> in app/[locale]/layout.tsx
serif         Newsreader, variable (opsz axis), roman  --nf-serif          → font-heading  preloaded
sans          Hanken Grotesk, variable (400/500/600)   --nf-sans           → font-sans     preloaded
mono          IBM Plex Mono 400                        --nf-mono           → font-mono     lazy, code only
serifFallback Source Serif 4 400 (Greek, ḥ, ẓ)         --nf-serif-fallback   inside font-heading, lazy
serifItalic   Newsreader italic 400 (case studies)     --nf-serif-italic   app/[locale]/work/[slug]/fonts.ts, lazy
```

- The name, headings, standfirsts, figures and case-study prose use
  Newsreader (`font-heading`) at 400. Weight 300 only where the rendered size
  is 48px or more: `text-name` and `text-display` switch by themselves. Never
  add `font-light` by hand.
- UI, body, nav, buttons, labels and tables use Hanken Grotesk (the body
  default), 400 / 500 / 600. Never heavier.
- Mono is for code in "Under the hood" only. Never for labels, dates,
  timeframes, numbers or metrics.
- Use the scale tokens (`text-name`, `text-display`, `text-claim`,
  `text-part`, `text-h2`, `text-h3`, `text-h4`, `text-standfirst`,
  `text-result`, `text-figure`, `text-metric`, `text-reg`, `text-reading`,
  `text-decision`, `text-lead`, `text-body`, `text-ui`, `text-small`,
  `text-label`, `text-code`), not `text-sm` / `text-xl`. Nothing below 14px
  (`text-label`). `text-prose` is the prose **colour**; the prose size is
  `text-reading`.
- No uppercase, no letter-spaced or mono labels, no styled `<em>` in
  headlines. `font-synthesis: none`: never fake bold or italic.
- Tabular lining figures everywhere (set on `body`). Curly quotes are written
  in source.
- Preload budget: ≤ 165 KiB of font files per route (measured 162.7). Don't
  add preloaded fonts, weights or axes.
````

**c)** In `## Components to build`, replace

```markdown
- `TechStackChips` — reusable small pill row, mono font.
```

with

```markdown
- `TechStackChips` — reusable chip row: Hanken at `text-label`, 1px `line-strong` border, 2px radius.
- Base primitives live in `components/ui/` (`Container`, `Section`, `Button`,
  `TextLink`, `Label`, `Sheet`, `Plate`, `PlateFrame`, `FolioMarks`, `Arrow`),
  all named exports. Build pages from them; don't re-type button or container
  class strings. Their props are frozen in `docs/redesign/CONTRACTS.md`.
```

**d)** In `## Things to explicitly NOT build`, replace

```markdown
- Header wordmark pairs the brand mark (`public/images/brand/logo-mark.svg` — navy square,
  gold corner brackets, serif "A") with the "AFM Studio" text, per the exported
  `exports/afmstudio/` lockup set. Favicon/apple-icon use the same mark
  (`app/icon.png`, `app/apple-icon.png`). Don't introduce a second, different
  mark elsewhere — this is the one logo for the site.
```

with

```markdown
- Header wordmark pairs the brand mark with the "AFM Studio" text. The mark is
  an ink square, paper corner brackets and an outlined Newsreader "A":
  `public/images/brand/logo-mark.svg` (as a file) and `components/BrandMark.tsx`
  (the same paths inline, coloured by tokens). Favicon and apple-icon are
  rendered from the SVG (`app/icon.png`, `app/apple-icon.png`,
  `app/favicon.ico`). Don't introduce a second, different mark elsewhere; this
  is the one logo for the site. Its corner brackets are also the site's
  pattern ("folio marks", `public/images/patterns/folio.svg`, `pattern-folio`).
```

**e)** Add this section directly before `## Things to explicitly NOT build`:

````markdown
## UI, design and motion (every agent)

This is binding for every change to the site's UI, whoever makes it. The
standard is the same whatever model or person does the work.

- **Read first.** `DESIGN.md` in full, and the `docs/redesign/DESIGN-SPEC.md`
  section for the page or component you touch. DESIGN.md wins over taste; if
  a change needs something it doesn't allow, change DESIGN.md in the same
  commit and say why.
- **Tokens only.** Colours, sizes, spacing, radii and durations come from
  `app/globals.css`. No hex values, no Tailwind default colours, no arbitrary
  colours (`bg-[#…]`), no old alias names in new code.
- **Colour.** Ink is the only action colour; one filled button per screen.
  Markers are 8px shapes with a word. No gradients, shadows, glow, blur or
  glass. Sheets always carry a 1px `line` border.
- **Type.** Newsreader for the name, headings and reading; Hanken for UI;
  Plex Mono for code only. Weights 300 (≥ 48px only), 400, 500, 600. Nothing
  below 14px. No uppercase or letter-spaced labels.
- **Proof.** Screenshots are never filtered, tinted, zoomed or auto-cycled;
  crops are CSS over the original file (`Plate`). No screen with a colleague's
  name, NIP or message ever renders.
- **Motion.** Only what DESIGN.md "Motion" allows, built from the classes and
  tokens in `globals.css` and `components/Reveal.tsx`. CSS and React
  `<ViewTransition>` only; no animation library, no smooth-scroll library.
  Base styles are the final state: with motion off, JS off or no support the
  page is complete. **The h1, the LCP image and every button are opaque in
  the first frame**: never start them at `opacity: 0`, never wrap them in
  `Reveal`. No count-ups, animated data, scroll-scrubbed text, parallax,
  staggered section fade-ups, hover loops or auto-rotating media. One
  `shot-<slug>` view-transition name per page. Keyboard-initiated actions are
  instant.
- **Layout.** Build with `components/ui/` (`Container`, `Section`, `Button`,
  `TextLink`, `Label`, `Sheet`, `Plate`, `PlateFrame`). Touch targets at least 44×44px
  (`min-h-touch`, `min-w-touch`). Focus visible on every control (never
  `outline-none` without a `:focus-visible`/`:focus-within` replacement). No
  layout shift on load or on a state change.
- **Copy.** `VOICE.md`. EN and ID together in the same commit. Never invented
  numbers, testimonials, logos or popularity; every number is read from a
  manifest or a message file.
- **Stack.** No `app/page.tsx`; no `redirect()`, config redirects, rewrites or
  headers; no cookies, headers, server actions, forms, ISR, `'use cache'`,
  PPR. Every `app/[locale]` page calls `setRequestLocale` before next-intl.
  Client components read only the namespaces in `CLIENT_NAMESPACES`
  (`app/[locale]/layout.tsx`) and import only types from `lib/content.ts`.
  Never import `simple-icons`, `StackIcon` or `SocialLinks` into a
  `'use client'` file. Long lists and grids use `HoverPrefetchLink`.
- **Definition of done for a UI change:**
  1. Screenshots before and after, at **390×844** and **1440×900**, EN and
     ID, of every page touched, taken from the built site
     (`npm run build`, then `npm run qa:shots`; the PNGs are in
     `qa-output/shots/`), and actually looked at.
  2. Every new or changed animation checked twice: with motion on (does it
     do only what DESIGN.md allows?) and with reduced motion (the final state
     at first paint). The QA kit's motion check (`QA_PHASE=NN npm run qa`)
     must show the h1, the LCP image and every button fully drawn in the
     first frame.
  3. `npm run lint`, `npx tsc --noEmit --incremental false` and
     `npm run build` pass. Validate on the built site, never on `next dev`
     alone.
  4. A keyboard pass: every control reachable, focus ring visible, Esc closes
     what it opened.
  5. DESIGN.md still describes what you built.
````

### 8.3 `DESIGN.md`

Replace the entire file with:

````markdown
---
name: AFM Studio
description: A light, printed dossier for a fullstack developer who builds government systems for Indonesia's new capital, with a register in front. "Kertas".
colors:
  paper: "#F3F3F0"
  sheet: "#FFFFFF"
  sunk: "#E7E8E4"
  band: "#16191C"
  band-raised: "#1F2327"
  line: "#D5D7D2"
  line-strong: "#AEB2AC"
  control: "#7E847D"
  line-band: "#343A3F"
  control-band: "#7D858B"
  ink: "#111416"
  ink-hover: "#2A2F33"
  on-ink: "#FFFFFF"
  prose: "#2A2F33"
  muted: "#4D5458"
  subtle: "#5E666A"
  band-text: "#F3F3F0"
  band-muted: "#B4B9BB"
  band-subtle: "#9AA0A3"
  gov: "#8E2A3B"
  lab: "#0B6A61"
  live: "#4F6410"
typography:
  name:       { fontFamily: "Newsreader", fontSize: "clamp(2.75rem, 1.5rem + 5vw, 5.5rem)", fontWeight: "400; 300 from 30rem", lineHeight: 0.98, letterSpacing: "-0.025em" }
  display:    { fontFamily: "Newsreader", fontSize: "clamp(2.375rem, 1.7rem + 2.75vw, 4rem)", fontWeight: "400; 300 from 47.5rem", lineHeight: 1.03, letterSpacing: "-0.02em" }
  claim:      { fontFamily: "Newsreader", fontSize: "clamp(1.625rem, 1.2rem + 1.7vw, 2.5rem)", fontWeight: 400, lineHeight: 1.15 }
  part:       { fontFamily: "Newsreader", fontSize: "clamp(1.875rem, 1.5rem + 1.5vw, 2.75rem)", fontWeight: 400, lineHeight: 1.08 }
  h2:         { fontFamily: "Newsreader", fontSize: "clamp(1.625rem, 1.4rem + 0.95vw, 2.125rem)", fontWeight: 400, lineHeight: 1.12 }
  h3:         { fontFamily: "Newsreader", fontSize: "clamp(1.375rem, 1.2rem + 0.75vw, 1.875rem)", fontWeight: 400, lineHeight: 1.1 }
  h4:         { fontFamily: "Newsreader", fontSize: "clamp(1.1875rem, 1.12rem + 0.3vw, 1.375rem)", fontWeight: 400, lineHeight: 1.2 }
  standfirst: { fontFamily: "Newsreader", fontSize: "clamp(1.25rem, 1.13rem + 0.5vw, 1.5rem)", fontWeight: 400, lineHeight: 1.38 }
  reading:    { fontFamily: "Newsreader", fontSize: "clamp(1.1875rem, 1.15rem + 0.15vw, 1.25rem)", fontWeight: 400, lineHeight: 1.66 }
  lead:       { fontFamily: "Hanken Grotesk", fontSize: "1.125rem", fontWeight: 400, lineHeight: 1.6 }
  body:       { fontFamily: "Hanken Grotesk", fontSize: "1.0625rem", fontWeight: 400, lineHeight: 1.6 }
  small:      { fontFamily: "Hanken Grotesk", fontSize: "0.9375rem", fontWeight: "400/500", lineHeight: 1.45 }
  label:      { fontFamily: "Hanken Grotesk", fontSize: "0.875rem", fontWeight: 500, lineHeight: 1.35 }
  code:       { fontFamily: "IBM Plex Mono", fontSize: "0.875rem", fontWeight: 400, lineHeight: 1.6 }
rounded:
  plate: "0"
  control: "2px"
  dialog: "4px"
spacing:
  container: "75rem"
  gutter: "clamp(1.25rem, 0.6rem + 2.6vw, 3rem)"
  col-gap: "clamp(1rem, 0.75rem + 1vw, 1.5rem)"
  measure: "40rem"
  section: "clamp(4rem, 2.8rem + 4.6vw, 6.5rem)"
  header: "4rem (3.75rem below 640px)"
  touch: "2.75rem"
---

# Design System: AFM Studio

## Overview

**Creative North Star: "Kertas, the register"**

The site is a printed dossier with a register in front. The page is neutral
archival paper, the type is near-black ink, and the only action colour is
ink. The first screen says who he is in his own name at letterhead scale, one
positioning line and the CV, and then, without a scroll, the government
register: the systems as ruled rows with one number a user would feel and one
plain status, beside a preview plate framed by the corner brackets of the AFM
mark. After the register come the dated career record, the lab by the problem
each project solves, and the dark back cover: contact, colophon, footer. Case
studies read like report cards.

Colour comes from the screenshots and three 8px marks (government, lab,
live). Everything else is paper and ink.

The full specification, page by page, with measurements and mocks, is
`docs/redesign/DESIGN-SPEC.md`. This file is the short, binding version.

**Principles**

1. Name first, proof second, both on the first screen.
2. Every number is read from a file (manifests, messages). Never typed into a
   component, never invented, never animated.
3. One status vocabulary: `statusOf()` decides every label, glyph, count and
   sentence.
4. Objects arrive, words stay put. Only marks and screenshots move.
5. Ink is the only action colour. One filled button per screen.
6. The proof is never altered: no filters, zoom or tint on screenshots.
7. Privacy before polish: no screen with a colleague's name, NIP or message.

## Colors

| Token | Hex | Job |
| --- | --- | --- |
| `paper` | `#F3F3F0` | Page ground |
| `sheet` | `#FFFFFF` | Sheets, dialogs, ⌘K, plate ground, CV sheet. Always with a 1px `line` border |
| `sunk` | `#E7E8E4` | Hover/active rows, chips, `kbd`, inline code |
| `band` / `band-raised` | `#16191C` / `#1F2327` | The back cover band, private covers / copy button and chips on the band |
| `line` / `line-strong` | `#D5D7D2` / `#AEB2AC` | Hairlines, sheet borders, plate outlines / chip borders, past-role bars |
| `control` | `#7E847D` | Input and select borders, sheet border on hover (3.44:1) |
| `line-band` / `control-band` | `#343A3F` / `#7D858B` | The same two jobs on the band |
| `ink` / `ink-hover` / `on-ink` | `#111416` / `#2A2F33` / `#FFFFFF` | Headings, UI text, links, primary fill, focus ring / primary hover / label on primary |
| `prose` | `#2A2F33` | Long reading |
| `muted` | `#4D5458` | Secondary copy |
| `subtle` | `#5E666A` | The dimmest text: captions, `dt`, column heads |
| `band-text` / `band-muted` / `band-subtle` | `#F3F3F0` / `#B4B9BB` / `#9AA0A3` | Text on the band |
| `gov` | `#8E2A3B` | Government marker |
| `lab` | `#0B6A61` | Lab marker |
| `live` | `#4F6410` | Live dot |

Every text pairing is at least 4.5:1 on every surface it can sit on; every
control border and focus ring at least 3:1; every accent at least 15 ΔE00 away
from OIKN's khatulistiwa blue and terakota gold. Numbers: DESIGN-SPEC §2.2.

### Named rules

**The Ink Rule.** Ink is the only colour that says "act here" or "you are
here". One filled (ink) button per screen; the header has none. Links are
underlined. No hue means "click".

**The Marker Rule.** `gov`, `lab` and `live` are 8px shapes (square, square,
circle) next to a word. They never fill an area, never colour text, never
become a button or a link. Status is a glyph and a word, never colour alone.

**The Sheet Rule.** White on paper is 1.11:1 and dissolves, so every sheet has
a 1px `line` border; a sheet that is a link moves its border to `control` on
hover and keyboard focus. No sheet inside a sheet.

**The Contrast Floor Rule.** No text below 4.5:1 and no opacity-based text
colours.

**Alternate palette.** "Tinta" (ink and bone, dark) is a drop-in token block at
the end of `app/globals.css`. It is for the owner to switch the whole site,
not a theme toggle.

## Typography

- **Newsreader** (variable, optical sizing on) for the name, headings,
  standfirsts, figures and case-study prose. Weight 400; 300 only where the
  rendered size is 48px or more (`text-name`, `text-display` switch at their
  own breakpoints). Italic only in case studies, from a lazy file.
- **Hanken Grotesk** for nav, buttons, labels, tables, decks and home copy:
  400 / 500 / 600.
- **IBM Plex Mono** for code in "Under the hood" only.
- **Source Serif 4** is a lazy glyph fallback for Greek and ḥ/ẓ inside the
  serif stack. Nobody styles with it.
- No uppercase, no letter-spaced or mono labels. Labels sit below titles as
  decks. Headlines are one colour, no `<em>` styling. `text-wrap: balance` on
  headings, `pretty` on paragraphs. Tabular lining figures everywhere. Curly
  quotes written in source. Nothing below 14px.

### Hierarchy

| Token | Family | 390 → 1440 | Used for |
| --- | --- | --- | --- |
| `text-name` | Newsreader | 44 → 88 | Home h1 (the name) |
| `text-display` | Newsreader | 38 → 64 | Page h1 |
| `text-claim` | Newsreader | 26 → 40 | Home positioning line |
| `text-part` | Newsreader | 30 → 44 | Back-cover question |
| `text-h2` | Newsreader | 26 → 34 | Section, chapter and shelf heads |
| `text-h3` | Newsreader | 22 → 30 | Dossier, next card, band links |
| `text-h4` | Newsreader | 19 → 22 | Register, list and card titles |
| `text-standfirst` | Newsreader | 20 → 24 | Case tagline |
| `text-result` / `text-figure` / `text-metric` / `text-reg` | Newsreader | 24→34 / 32→44 / 30 / 22 | At-a-glance result / cover fact / "In numbers" value / register number |
| `text-reading` | Newsreader | 19 → 20 | Case prose at `max-w-measure` (40rem) |
| `text-decision` | Hanken 600 | 20 | `###` decision heads |
| `text-lead` | Hanken | 18 | Home sub, back-cover sub |
| `text-body` | Hanken | 17 | UI copy, decks |
| `text-ui` | Hanken 500 | 16 | Buttons, inputs |
| `text-small` | Hanken | 15 | Nav, captions, table cells |
| `text-label` | Hanken 500 | 14 | `dt`, column heads, status. The floor |
| `text-code` | Plex Mono | 14 | Code only |

## Layout

- One container: `max-w-page px-gutter`, 1200px of content with 20 → 48px
  gutters (`components/ui/Container`). Header, sections and footer share it.
- A 12-column grid, gap `gap-x-col-gap` (16 → 24px).
- Sections are `pt-section` apart (64 → 104px); hairlines (`border-line`)
  where a divider helps. Lists and tables open with a 1px ink rule; rows are
  separated by 1px `line`.
- Prose is never wider than `max-w-measure` (40rem).
- Breakpoints: 640 (`sm`), 900 (`nav:` full nav), 1024 (`lg`: preview pane and
  dossier), 1100 (`search:` search label), 1200 (`claim:`).
- Every control is at least 44×44px.

## Elevation and depth

Depth is tone and hairlines: paper → sheet (with its border) → sunk. No
shadow, gradient, glow, blur or glass anywhere, including the header and
dialog backdrops (the backdrop is paper at 80%).

## Shapes

| Thing | Radius |
| --- | --- |
| Screenshots (plates), covers, sheets, the band | 0, square wherever folio marks can appear |
| Buttons, inputs, chips, `kbd` | 2px (`rounded-control`) |
| Dialogs (⌘K, lightbox, filter sheet) | 4px (`rounded-dialog`) |
| Status | no shape: a glyph and a word |

## Pattern: folio marks

The four L-brackets of the logo, read as printer's crop marks
(`public/images/patterns/folio.svg`, the `pattern-folio` utility, `FolioMarks`
around plates). Placements: around exhibit and hero plates (always), card
plates (on hover), the private-cover field (14%), the home binding strip (7%),
the 404 band (6%), the "no results" strip (6%), share images and the printed CV
header (10%). Never behind prose, metrics or screenshots; never animated except
the one `register` settle. The walasuji lattice replaces it only if the owner
confirms the heritage connection (DESIGN-SPEC §4.4).

## Components

Primitives in `components/ui/`; page components in `components/`. The full
inventory with props is DESIGN-SPEC §5.

- **Button.** Primary: `bg-ink text-on-ink`, hover `ink-hover`, one per
  screen. Secondary: 1px ink border, hover `sunk`. Quiet: text, underline on
  hover. On the band: primary is `band-text` on `band`, secondary a
  `control-band` border. 44px (48px `lg`), 2px radius, presses 1px down.
- **Text link.** Ink, underlined 1px at 45%, full and 2px on hover. → / ← only
  on "Read the case study" links and next/previous.
- **Plate.** Every screenshot: square, 1px `line` outline, white ground, 16:9
  or native ratio, crops in CSS from the original file, folio marks where the
  spec puts them. Never filtered, tinted, zoomed or cycled.
- **Status mark.** A glyph (filled circle live, lock internal/private,
  half circle staging, open circle waiting) and a word.
- **Header.** 64px, sticky, paper. Brand mark + "AFM Studio" (Newsreader).
  Text nav with a 2px ink underline on the current page; Contact as a
  secondary button; search with ⌘K; EN / ID. Below 900px: brand, search and
  menu icons; the menu is a full sheet.
- **Back cover.** The ink band on every page: the contact question, channels
  (email, WhatsApp, CV) with a live WITA clock, the colophon on home, and the
  footer row.

## Motion

Objects arrive, words stay put. Every motion answers one of four questions:
where did my click go, what just changed, which item is active, how far am I.
CSS and React `<ViewTransition>` only. Tokens: `--ease-standard`,
`--ease-enter`, `--ease-exit`; `--dur-press` 120, `--dur-hover` 180,
`--dur-state` 220, `--dur-exit` 160, `--dur-move` 320, `--dur-morph` 460,
`--dur-register` 720, `--dur-develop` 900.

| Name | What moves | Where |
| --- | --- | --- |
| register | the four folio marks settle onto a plate, once per tab | home preview plate, case hero on direct load, 404 mark |
| develop | a below-the-fold screenshot fades up from 1.025 scale, once | lab shelves, case figures, next card |
| mark | card crop marks fade in and step 4px inward on hover/focus | lab cards, next card |
| swap | the incoming preview layer fades in 120ms after it has decoded | home preview, /work dossier |
| tick | the active row's 2px ink rule grows | register, /work list |
| morph | the clicked screenshot travels into the case-study hero | card/row/plate → case study |
| pop | dialogs scale from 0.98 and fade; keyboard-opened is instant | ⌘K, lightbox |
| sheet | the mobile menu slides 8px and fades in (enter only) | mobile menu |
| condense | the header hairline fades in over 96px of scroll | header |
| progress | a 2px rule grows with scroll | case-study running head |
| rise | content fades up 4px | Under the hood when opened |
| reflow | cards move when a lab filter changes (never while typing) | /lab |

Rules:
1. Base styles are the final state; keyframes have only a `from`.
2. The h1, the LCP image and every button are opaque in the first frame.
3. One on-load moment per page at most (`register`), once per tab session.
4. Never: count-ups, animated data, scroll-scrubbed text, parallax, staggered
   section fade-ups, custom cursors, animated patterns, hover loops,
   auto-rotating media, image zoom, filters on screenshots, route-wide slides.
5. Reduced motion shows the final state at first paint.
6. Keyboard-initiated actions (⌘K, Esc) are instant.

## Do's and don'ts

**Do**

- Put the name and the government register on the first screen.
- Read every number from a manifest or a message file.
- Use the markers only as 8px shapes with a word.
- Give every sheet its border and every control 44px.

**Don't**

- Don't add shadows, gradients, glow, blur or glass.
- Don't use a second action colour, or more than one filled button per screen.
- Don't use mono, uppercase or letter-spacing for labels.
- Don't alter a screenshot or round its corners.
- Don't drift toward OIKN's "Nusantara" government palette (khatulistiwa
  blue, terakota gold, pertiwi cream). This is a personal identity.

## Copy

How the site reads is defined in `VOICE.md`.
````

### 8.4 `PRODUCT.md`

Replace

```markdown
- Deliberately visually distinct from OIKN's "Nusantara" government design
  system (khatulistiwa blue, terakota gold, pertiwi cream, buana dark) —
  the navy/gold/clay/cream palette here is personal/freelance identity,
  not government-affiliated, despite a coincidentally similar warm/editorial
  spirit.
```

with

```markdown
- Deliberately visually distinct from OIKN's "Nusantara" government design
  system (khatulistiwa blue, terakota gold, pertiwi cream, buana dark). The
  "Kertas" palette here (archival paper, near-black ink, and three small
  markers: seal red, lagoon, olive; see DESIGN.md) is a personal identity, not
  government-affiliated. Every accent sits at least 15 ΔE00 from the OIKN
  blue and gold (docs/redesign/DESIGN-SPEC.md §2.2).
```

### 8.5 Acceptance

- `grep -n -i 'navy\|gold\|fraunces\|geist\|dark-first' CLAUDE.md DESIGN.md PRODUCT.md` prints only: the alias list in CLAUDE.md ("Old names (`navy`, … `gold` …"), DESIGN.md's "terakota gold" line, and PRODUCT.md's "terakota gold, … buana dark" line.
- `CLAUDE.md` has a `## UI, design and motion (every agent)` section with the five-step definition of done.

---

## Task 9 — Mechanical class renames, and the migration list (commit 4)

### 9.1 What

Rename the old utility classes that have exactly one Kertas meaning, everywhere in `app/` and `components/`. This is a search-and-replace, not a redesign: the aliases already render them identically. What it buys: new code reads the new names, and the alias block shrinks to what still needs a design decision. Classes that need a decision (a gold-filled button, a navy panel, a mono uppercase kicker) are **not** touched here; 9.4 lists each one with its successor and the phase that replaces it.

### 9.2 How

Run from the repo root (the script lives in a temp folder, never in the repo):

```bash
cat > "${TMPDIR:-/tmp}/kertas-rename.mjs" <<'EOF'
// One-to-one Kertas renames in app/ and components/ (.ts, .tsx).
// Order matters: longer names first.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAP = [
  ['text-text-prose', 'text-prose'],
  ['text-text-muted', 'text-muted'],
  ['text-text-subtle', 'text-subtle'],
  ['text-cream', 'text-ink'],
  ['bg-cream', 'bg-ink'],
  ['border-cream', 'border-ink'],
  ['text-gold', 'text-ink'],
  ['border-gold', 'border-ink'],
  ['outline-gold', 'outline-ink'],
  ['text-accent-2', 'text-gov'],
  ['text-accent-3', 'text-lab'],
  ['text-accent', 'text-ink'],
  ['bg-clay', 'bg-gov'],
  ['bg-lagoon', 'bg-lab'],
  ['bg-deck-2', 'bg-sunk'],
  ['border-line-muted', 'border-line'],
  ['border-edge-strong', 'border-ink'],
  ['border-edge-accent', 'border-ink'],
  ['border-edge', 'border-control'],
];

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mdx?)$/.test(name) && !p.endsWith('.d.ts')) files.push(p);
  }
};
walk('app');
walk('components');

let total = 0;
for (const file of files) {
  const before = readFileSync(file, 'utf8');
  let after = before;
  for (const [from, to] of MAP) {
    // A whole class token: not preceded by a letter, digit or '-', not followed
    // by one. Variants (hover:, group-hover:) and opacity (/50) are kept.
    const re = new RegExp(`(?<![\\w-])${from}(?![\\w-])`, 'g');
    after = after.replace(re, () => {
      total++;
      return to;
    });
  }
  if (after !== before) {
    writeFileSync(file, after);
    console.log('renamed in', file);
  }
}
console.log(total, 'replacements');
EOF
node "${TMPDIR:-/tmp}/kertas-rename.mjs"
git diff --stat
```

Expected: about 330 replacements across about 30 files (74 `text-text-subtle`, 73 `text-cream`, 66 `text-text-muted`, 33 `text-gold`, 22 `border-edge`, 17 `border-edge-strong`, 9 `border-edge-accent`, 7 `outline-gold`, 7 `text-text-prose`, …).

Read the diff once. Every changed line must only swap class names. If a replacement landed inside a string that isn't a class list (a message, a comment that names the token), revert that hunk with `git checkout -p`.

### 9.3 Verify

```bash
# Nothing one-to-one left:
grep -rnoP '(?<![\w-])(text-text-(prose|muted|subtle)|text-cream|bg-cream|border-cream|text-gold|border-gold|outline-gold|text-accent(-2|-3)?|bg-clay|bg-lagoon|bg-deck-2|border-line-muted|border-edge(-strong|-accent)?)(?![\w-])' app components
# → prints nothing
npm run lint && npx tsc --noEmit --incremental false && npm run build
```

Then compare "after" screenshots of the eight pages with the ones from the end of Task 2: they must be pixel-identical apart from anti-aliasing (the aliases mapped to the same values).

### 9.4 The migration list (what's left, and who changes it)

Find every remaining old usage with:

```bash
grep -rnoP '(?<![\w-])(bg-gold(/\d+)?|text-navy(/\d+)?|bg-navy(/\d+)?|bg-deck(/\d+)?|rounded-media|rounded-2xl|rounded-full|font-mono|uppercase|tracking-wid(e|er|est)|backdrop-blur(-\w+)?|text-(xs|sm|base|lg|xl|meta|stat|h1)|max-w-prose|anim-[\w-]+|nav-link)(?![\w-])' app components | sort | uniq -c | sort -rn
grep -rnP '(?<![\w-])reveal(?![\w-])' app components        # the deleted scroll fade's class
grep -rnE '#[0-9A-Fa-f]{3,8}\b|rgba?\(' app components lib public/index.html --include='*.ts' --include='*.tsx' --include='*.html'
grep -rn 'priority' app components --include='*.tsx'       # next/image priority is deprecated
```

| Old | Count today | Becomes | Changed in |
| --- | --- | --- | --- |
| `bg-gold text-navy … hover:bg-gold/90` (primary button, 8 copies) | 19 `bg-gold*`, 12 `text-navy*` | `<Button>` (primary) or `buttonClasses()` | The phase that rebuilds each file: Header (03), Hero/home (home phase), AtAGlance + case page (case-study phase), contact, about, cv (their phases). The skip link is done in Task 2. |
| `bg-gold/10 text-ink border-ink` (active filter chip) | 1 (WorkGallery) | `bg-sunk text-ink font-medium` + inset 2px ink underline (`aria-pressed`) | Lab phase (`LabBrowser`) |
| `bg-navy/90 backdrop-blur-sm` (header), `backdrop:bg-navy/80 backdrop:backdrop-blur-sm` (dialogs) | 3 `backdrop-blur*`, 12 `bg-navy*` | header `bg-paper` + `.site-header`; dialogs `.pop` (backdrop paper 80%, no blur) | 03 (header, ⌘K); case-study phase (lightbox in ScreenshotGallery) |
| `bg-navy/60` badges on images (StatusPill, MetricsStrip) | 4 | removed: `StatusMark` beside the title, never on the image | Status/card phases (StatusPill and MetricsStrip are removed) |
| `bg-deck` (panels, card frames, rows) | 16 | `Sheet` (`bg-sheet border border-line`) for panels; `Plate` for screenshot frames; plain paper for rows | Each page's phase |
| `rounded-media` | 17 | none (plates and sheets are square); `rounded-dialog` on dialogs | Each component's phase |
| `rounded-full` (Live pill, availability pill, chips) | 7 | `StatusMark` / live dot `size-2 rounded-full bg-live` (the dot is the one round thing) | Status/home phases |
| `rounded-2xl` (About portrait, home photo) | 3 | square, 4:5 frame | About and home phases |
| `font-mono … uppercase tracking-widest` (kickers, labels, dates) | 57 `font-mono`, 28 `uppercase`, 28 `tracking-wid*` | `<Label>` (`text-label font-medium text-subtle`) or `text-small text-muted`; numbers stay Hanken with tabular figures | Each component's phase; Footer/LocaleSwitcher/CommandPalette in 03 |
| `text-xs`, `text-sm`, `text-base`, `text-xl` | 33, 65, 1, 1 | `text-label` (14, the floor; `text-xs` 12px is below it), `text-small` (15), `text-body`, `text-h4` | Each component's phase. `text-xs` first: it breaks the 14px floor |
| `text-h1`, `text-stat`, `text-meta` (aliases) | 6, 3, 27 | `text-display`, `text-figure`, `text-label` | Each page's phase |
| `max-w-prose` (alias 40rem) | 2 | `max-w-measure` | Each page's phase |
| `.anim-fade-up`, `.anim-delay-*` (CSS deleted in Task 1) | 6 + 4 | delete the classes with `Hero.tsx` | Home phase |
| `.reveal` (CSS deleted in Task 1) | 5 | delete; screenshots below the fold use `Plate developId=…` | Home phase (ProcessSection is removed) |
| `.nav-link` (legacy CSS in Task 1) | 1 | `.nav-item` | 03 |
| `next/image priority` | 5 | `fetchPriority="high"` + `loading="eager"` (`Plate priority`) | Header (03), others with their phase |
| `public/og.png` (dark, stale numbers) | 1 file | generated share image (`app/og/…`) | The share-image phase (see 02 hand-off) |
| `exports/afmstudio/*` lockups (git-ignored) | — | unchanged; not shipped | none |

When the last row with a "phase" is done, the final redesign phase deletes the alias `@theme` block and the "LEGACY" CSS, and this grep must print nothing:

```bash
grep -rnoP '(?<![\w-])(bg|text|border|outline|divide|fill|stroke|decoration|ring)-(navy|deck|deck-2|gold|cream|clay|lagoon|text|accent(-2|-3)?|line-muted|edge(-strong|-accent)?)(?![\w-])' app components
```

---

## Task 10 — (removed) Screenshots come from the QA kit

An earlier draft added `scripts/shoot.mjs` here, driven by the global Playwright through `NODE_PATH`. Don't create it. The QA kit from 08 Part A (merged before this phase) does the same job with the repo's own Playwright devDependency: `npm run qa:shots` for the 390×844 and 1440×900 screenshots, and the motion check in `QA_PHASE=1 npm run qa` for the first-frame and reduced-motion checks.

---

## Done when

- [ ] `app/globals.css` is the Task 1 file: Kertas `@theme` first, aliases, motion classes, `pattern-folio`, print, Tinta comment last.
- [ ] Fonts: Newsreader + Hanken preloaded (≤ 165 KiB), Plex Mono / Source Serif 4 / Newsreader italic lazy; `--nf-*` variables; `font-synthesis: none`; Lighthouse mobile performance recorded in the PR (≥ 90, or the static fallback applied and both scores recorded).
- [ ] `IntroGate`, `Reveal`, `BrandMark` and the ten `components/ui/` primitives (named exports, props as in `CONTRACTS.md` §2) exist and pass the Task 6 check page (deleted before commit).
- [ ] `public/images/patterns/folio.svg` is the PROMPT-PATTERN reference tile.
- [ ] The logo is the Kertas mark with an outlined "A"; `icon.png`, `apple-icon.png`, `favicon.ico` regenerated.
- [ ] One-to-one class renames done; the Task 9.3 grep prints nothing.
- [ ] `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md` describe Kertas; `CLAUDE.md` has the binding UI section.
- [ ] Before/after screenshots at 390×844 and 1440×900 (EN and ID) from `npm run qa:shots` attached to the PR. No `scripts/shoot.mjs` exists.
- [ ] Every page renders (light, legible, nothing blank) in EN and ID; `/en/cv/` still prints with its name block.
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass.

## Commits

On `redesign/01-foundations`, in this order:

```
feat(design): Kertas tokens, fonts, intro gate and base styles, with the old names aliased
feat(ui): base primitives and the folio pattern
feat(brand): the AFM mark redrawn for paper, with an outlined A
refactor(design): rename one-to-one token classes to Kertas names
docs(design): CLAUDE.md, DESIGN.md and PRODUCT.md describe Kertas
```

(Tasks 1, 2, 3 and 7 go in the first commit, so it builds on its own; Tasks 4 and 6 in the second; Task 5 in the third; Task 9 in the fourth; Task 8 in the fifth. Run `npm run build` before each commit.) End each message with the attribution lines your session requires. Open one PR; the owner merges (merging to `main` deploys). In the PR description: the font preload total, the Lighthouse score, the before/after screenshots, and the sentence "Pages keep their old layouts on the new palette until phases 3+ rebuild them."

## Hand-off notes

- **Phase 2 (content model)** reads `--color-<name>: #xxxxxx` from the first `@theme` block for its brand-colour check. Don't move the Tinta comment above it.
- **Phase 3 (chrome)** uses: `.site-header` (condense), `#mobile-nav` (sheet), `.pop` and `data-instant` (⌘K), the `site-header` view-transition anchor and the `instant` transition type (both already in `globals.css`), `BrandMark` (with `register` on the 404), `buttonClasses`, `Container`, `pattern-folio`. It deletes the `.nav-link` LEGACY block and sets `--spacing-page-top: 3rem` / `--spacing-hero-top: 4rem` when the header becomes sticky.
- **Page phases** build with `components/ui/`, as frozen in `CONTRACTS.md` §2 (named imports; `Arrow direction=`, never `dir=`). `Plate` (from a file) and `PlateFrame` (around children) are the only ways to show a screenshot or a cover; `Reveal` only through `Plate developId`. A morph name goes through `Plate morphName` and follows the naming rules in `03-chrome.md` Task 8. `HoverPrefetchLink` (phase 2) + `buttonClasses()` / `textLinkClasses()` for links inside long lists.
- `text-reading` is the case-prose size (DESIGN-SPEC calls it `prose`; that name is the colour here).
- The hero `<em>` (`components/Hero.tsx`) now renders upright: there is no italic file outside case studies and `font-synthesis: none` forbids a fake one. DESIGN-SPEC strips the `<em>` at render in the home phase anyway.
- `.impeccable/design.json` (untracked, stale August-2026 palette) is not touched; an agent using the impeccable skill should be pointed at `DESIGN.md` instead.
- The alias `@theme` block, the `LEGACY` CSS block and the `[class*='bg-navy'|'bg-deck'|'bg-gold'|'bg-cream']` print selectors are deleted in the last redesign phase, after the 9.4 grep prints nothing.
