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

- **Newsreader** (static 300 and 400; the variable optical-size file failed
  the mobile performance gate) for the name, headings,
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
