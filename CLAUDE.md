# CLAUDE.md — AFM Studio Portfolio Website

This file gives Claude Code the technical instructions to build the site
described in `PRD.md`. Read `PRD.md` first — this file covers *how* to build
it; the PRD covers *what* and *why*.

## Stack

- **Next.js 14+** (App Router), static export (`output: 'export'` in
  `next.config.js`) — no backend, no database, no API routes that require a
  server at runtime.
- **TypeScript** throughout.
- **Tailwind CSS** for styling.
- **next-intl** (or an equivalent lightweight route-based i18n library) for
  the `/en/` and `/id/` locale routing. Do not implement i18n as a
  client-side text-swap — every page must be a real, statically-generated
  route per locale.
- **MDX or structured Markdown + gray-matter** (or Contentlayer, or a similar
  content-as-files approach) for case study content — see "Content model"
  below. Do not hardcode project content directly into JSX components.
- **Deployment target**: Vercel (static export works fine on Vercel without
  any special config).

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
- The one-release aliases (navy, deck, gold, cream, clay, lagoon, text-text-*, accent*, edge*, text-h1, text-stat, text-meta, max-w-prose, rounded-media) were removed in 08 Part C. Use the Kertas names only.

## Typography

```ts
// app/fonts.css: self-hosted woff2 in public/fonts/, @font-face + --nf-* on :root.
// Not next/font/google: Turbopack's Google loader fails builds intermittently.
// Preloads (latin files only) are react-dom preload() calls in app/[locale]/layout.tsx.
serif         Newsreader 300 + 400, roman              --nf-serif          → font-heading  preloaded
sans          Hanken Grotesk, variable (400/500/600)   --nf-sans           → font-sans     preloaded
mono          IBM Plex Mono 400                        --nf-mono           → font-mono     lazy, code only
serifFallback Source Serif 4 400 (Greek, ḥ, ẓ)         --nf-serif-fallback   inside font-heading, lazy
serifItalic   Newsreader italic 400 (case studies)     --nf-serif-italic   lazy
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
- Preload budget: ≤ 165 KiB of font files per route (measured 90.6 with the
  static Newsreader files the phase-1 Lighthouse gate chose). Don't add
  preloaded fonts, weights or axes.

## Routing structure

```
app/
  [locale]/
    layout.tsx              — locale-aware root layout, header, footer
    page.tsx                — home
    lab/
      page.tsx               — independent project index (grid / list, search)
    cv/
      page.tsx               — printable HTML résumé built from the manifests
    work/
      page.tsx               — government systems (feature rows)
      [slug]/
        page.tsx              — case study detail (generateStaticParams
                                 from content files, see Content model)
    about/
      page.tsx
    contact/
      page.tsx
```

Locale list: `['en', 'id']`. Generate static params for both at build time.
Every route must exist for both locales before this is considered complete
— do not ship with one locale partially translated.

## Content model

Project case studies live as content files, not components, per PRD Section 8:

```
content/
  projects/
    _placeholder/
      meta.json            — { slug, title, tagline, categoryTags[],
                                techStack[], status: "placeholder",
                                liveUrl: null, githubUrl: null,
                                heroImage: "/images/projects/_placeholder/hero.jpg" }
      en.mdx                — English case study body (problem/approach/outcome)
      id.mdx                — Indonesian case study body
    [future-project-slug]/
      meta.json
      en.mdx
      id.mdx
      PRD.md                — (optional) source PRD, not rendered on site
      CLAUDE.md              — (optional) source CLAUDE.md, same as above
      PORTFOLIO_CONTEXT.md   — (optional) distilled context file, same as above
```

- `meta.json` drives the quick-facts strip, the work-index card, and
  conditional rendering of "View live" / "View on GitHub" buttons.
- `en.mdx` / `id.mdx` follow the Section 6.3 case study template.
- `PRD.md` / `CLAUDE.md` / `PORTFOLIO_CONTEXT.md` inside a project folder are
  **source material only** — never rendered on the public site.
- **Copy follows `VOICE.md`.** Read it before writing or editing any case study,
  tagline or UI string. Case studies use the sections it defines (The problem /
  What I built / Result / Under the hood, and their Indonesian
  equivalents). `meta.json` carries `glance`, `skills`, impact-first `metrics`,
  and an `id` block with the Indonesian versions of those fields plus the
  tagline. Run `npm run lint:voice -- <slug>` after editing.
- **New or updated project facts arrive as `PORTFOLIO_CONTEXT.md` (schema
  `portfolio-context/v2`)**, exported from each project's own repo with
  `docs/portfolio-intake/EXPORT_PROMPT.md`. Turn them into site copy with the
  `portfolio-intake` skill (`/portfolio-intake <slug>`, or no slug for all
  pending). Never write case-study copy from a context that fails
  `npm run check:context -- <slug>`.
- Build the case study page component to read whatever projects exist in
  `content/projects/` and generate routes dynamically.

## Components to build

- `Header` — logo mark + wordmark, nav links, locale switcher.
- `BackCover` — the ink band that is the footer on every page: channels, colophon
  (home), foot row. `components/BackCoverSwitch.tsx` picks the variant per path.
- `Hero` — home page hero with positioning statement + two CTAs.
- `ServiceCard` — small card for the services grid.
- `ProjectCard` — thumbnail, title, tagline, category tags, tech stack chips.
- `CaseStudyLayout` — shared layout for `/work/[slug]` pages.
- `QuickFactsStrip` — role / timeframe / stack chips / action links / private badge.
- `TechStackChips` — reusable chip row: Hanken at `text-label`, 1px `line-strong` border, 2px radius.
- Base primitives live in `components/ui/` (`Container`, `Section`, `Button`,
  `TextLink`, `Label`, `Sheet`, `Plate`, `PlateFrame`, `FolioMarks`, `Arrow`),
  all named exports. Build pages from them; don't re-type button or container
  class strings. Their props are frozen in `docs/redesign/CONTRACTS.md`.
- `ProcessSection` — home page section explaining the workflow.
- `LocaleSwitcher` — EN/ID text toggle, preserves current path.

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

## Things to explicitly NOT build

- No backend, no API routes requiring a server, no database.
- No contact form — contact page is `mailto:` + WhatsApp links only.
- No CMS or admin UI.
- No guestbook or comments.
- No live third-party API integrations.
- Header wordmark pairs the brand mark with the "AFM Studio" text. The mark is
  an ink square, paper corner brackets and an outlined Newsreader "A":
  `public/images/brand/logo-mark.svg` (as a file) and `components/BrandMark.tsx`
  (the same paths inline, coloured by tokens). Favicon and apple-icon are
  rendered from the SVG (`app/icon.png`, `app/apple-icon.png`,
  `app/favicon.ico`). Don't introduce a second, different mark elsewhere; this
  is the one logo for the site. Its corner brackets are also the site's
  pattern ("folio marks", `public/images/patterns/folio.svg`, `pattern-folio`).

## Project asset sizes

- `public/images/projects/<slug>/icon.webp` — **128×128 WebP**. Icons render at
  32px on cards and 56px on case study headers, so 128 covers 2× DPR with
  headroom. They were once 512–1024px PNGs totalling 1.78 MB for 35 projects;
  `images.unoptimized` is required for static export, so whatever is committed
  is what ships byte-for-byte. Size a new project's icon before committing it.
- `getProjectIcon()` resolves `svg → png → webp` in that order, so don't leave a
  large PNG beside a small WebP — the PNG wins.
