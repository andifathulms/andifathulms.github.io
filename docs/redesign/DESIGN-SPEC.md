# AFM Studio redesign: final design spec ("Kertas, the register")

Written 12 Dec 2026 by the synthesis designer. This file is the single source of truth for the plan writers (`docs/redesign/NN-*.md`). It wins over `wf2/paper|deep|ink/spec.md`. Where it is silent, `wf2/DECISIONS.md` applies, then `wf2/paper/spec.md`.

**Files next to this one** (all paths relative to `S/wf2/final/`, where `S = /private/tmp/claude-501/s/529416387435/scratchpad`):

| Path | What it is |
| --- | --- |
| `mock/home.html`, `mock/home-id.html`, `mock/work.html`, `mock/lab.html`, `mock/case.html` | Final HTML mocks, generated from the repo's real manifests and messages. Open from disk; every path is relative. |
| `mock/kertas.css` | The mock stylesheet. Custom-property names equal the `@theme` names in §2, so values lift straight into `app/globals.css`. |
| `mock/kertas.js` | Mock behaviour: intro gate, develop, preview swap, running head, copy, WITA clock. |
| `mock/img/` | Project heroes (no privacy-flagged files), icons, portrait, brand SVGs, pattern tiles. |
| `tools/build.cjs` | Rebuilds the mocks (`node tools/build.cjs`). Holds every NEW string draft and the v2 field drafts (`EXTRA`, `TOPICS`, `SHAPES`, `SHOWCASE`). |
| `tools/shoot.cjs`, `tools/swap-check.cjs` | Screenshots (reduced motion) and the swap/morph-name probe (motion on). |
| `check-colour.cjs`, `colour-report.txt` | Contrast and CIEDE2000 checks for Kertas and Tinta. |
| `shots/` | Screenshots of the mocks. |

Measured in the mocks (1440 × 900 unless noted): home **3,915 px** desktop (EN), 4,040 px (ID), 6,153 px at 390 px. /work 2,027 px. /lab 4,602 px. Case study 6,772 px. Primary CTA top: 295 px desktop, 458 px (EN) / 517 px (ID) at 390 × 844.

---

## 1. Concept

### 1.1 In one paragraph

The site is a **printed dossier with a register in front**. The page is neutral archival paper; type is near-black ink; the only action colour is ink. The first screen says who he is in his own name at letterhead scale, one positioning line, the CV, and then, without a scroll, the **government register**: all ten systems as ruled rows with one number a user would feel and one honest status, and a sticky **preview plate** framed by the four corner brackets of the AFM mark ("folio marks"). After the register comes the dated **career record**, then the lab as **five typographic rows by the problem they solve**, then the dark **back cover** (contact, colophon, footer). Case studies read like report cards. Colour comes from the screenshots and three 8 px marks (government, lab, live).

### 1.2 Principles

1. **Name first, proof second, both on the first screen.** Name (h1), claim, CV, then the register.
2. **Every number is read from a file.** Manifests and messages only; never typed into components, never invented, never animated.
3. **One status vocabulary.** `statusOf()` decides every label, glyph, count and sentence.
4. **Objects arrive, words stay put.** Only marks and screenshots move. Text, numbers and bars are static.
5. **Ink is the only action colour.** One filled button per screen. Links are underlined. No hue means "click".
6. **The proof is never altered.** No filters, zoom, tint or brightness on screenshots; crops are CSS, from the original file.
7. **Privacy before polish.** No screen with a colleague's name, NIP or message ever renders.

### 1.3 What changes against today

| Area | Today | After |
| --- | --- | --- |
| Theme | Dark navy, gold actions, clay/lagoon markers | Light paper (Kertas), ink actions, seal-red/lagoon/olive marks. Dark "Tinta" kept as a drop-in token block, not a toggle |
| Fonts | Fraunces + Geist + Geist Mono (315–322 KiB preload) | Newsreader + Hanken Grotesk (162.7 KiB preload); IBM Plex Mono for code only, lazy |
| Home first screen | Headline, 3 stats, collage | Name h1, claim, sub, View CV + Contact, availability, then the register of all ten with a sticky preview plate |
| Home sections | Hero, flagship row + minis, lab tabs, How I work, What I build with, CTA card, footer | First screen + register, career record, binding strip, lab map (5 rows), back cover |
| /work | Alternating feature rows (5,902 px) | List and sticky dossier (2,027 px) |
| /lab | One grid with Track/Status/Type filters | Start here (3), one-line toolbar, five topic shelves with "Show all", list view for search |
| Case study | Kicker, quick facts strip, TOC, gallery | Report-card masthead, hero plate with folio marks, At a glance (In numbers), hanging chapter heads, decision index, detail plates, running head, next card, compact back cover |
| Status | `StatusPill` + ad-hoc checks, "51 live" | `statusOf()` with `release` + `statusNote`; "2 live, 1 with open registration…" |
| Private systems | `cover.svg` placeholders | Generated `PrivateCover` from data |
| Header | Filled Contact button, broken active state | Text nav, ink underline active state, no filled button |
| Footer | Three columns after a 192 px gap | The back cover band on every page |
| Pattern | none | Folio marks (logo brackets); walasuji only if the owner confirms |
| ⌘K index | ~21 KB in every page | `/[locale]/search-index.json`, fetched on first open |

---

## 2. Tokens

### 2.1 Colour: Kertas (default)

Names are Tailwind v4 `@theme` variables (`--color-*` generates `bg-*`, `text-*`, `border-*`). The "alias" column is the old name kept for one release (§2.3).

| `@theme` variable | Hex | Role | Aliased old name |
| --- | --- | --- | --- |
| `--color-paper` | `#F3F3F0` | Page ground | `--color-navy` |
| `--color-sheet` | `#FFFFFF` | Sheets: next-system card, dialogs, ⌘K, plate backgrounds, CV sheet. Always with a 1 px `line` border | `--color-deck` |
| `--color-sunk` | `#E7E8E4` | Hover/active rows, chips, `kbd`, inline code | `--color-deck-2` |
| `--color-band` | `#16191C` | The back cover band; private-cover ground | — |
| `--color-band-raised` | `#1F2327` | Copy button and chips on the band | — |
| `--color-line` | `#D5D7D2` | Hairlines, sheet borders, plate outlines (decorative) | `--color-line`, `--color-line-muted` |
| `--color-line-strong` | `#AEB2AC` | Chip borders, past-role bars, search button border | `--color-line-strong` |
| `--color-control` | `#7E847D` | Input/select borders, sheet border on hover (3.44:1) | `--color-edge` |
| `--color-line-band` | `#343A3F` | Hairlines on the band | — |
| `--color-control-band` | `#7D858B` | Control borders on the band (4.71:1) | — |
| `--color-ink` | `#111416` | Headings, UI text, primary button fill, link colour, focus ring | `--color-cream`, `--color-gold`, `--color-text`, `--color-accent`, `--color-edge-strong` |
| `--color-ink-hover` | `#2A2F33` | Primary button hover fill only | — |
| `--color-on-ink` | `#FFFFFF` | Label on the primary button | — |
| `--color-prose` | `#2A2F33` | Long reading: case prose, sub, problem lines | `--color-text-prose` |
| `--color-muted` | `#4D5458` | Secondary copy | `--color-text-muted` |
| `--color-subtle` | `#5E666A` | Dimmest text: captions, `dt`, column heads | `--color-text-subtle` |
| `--color-band-text` | `#F3F3F0` | Text on the band | — |
| `--color-band-muted` | `#B4B9BB` | Secondary text on the band | — |
| `--color-band-subtle` | `#9AA0A3` | Labels on the band | — |
| `--color-gov` | `#8E2A3B` | Government marker (8 px square + word) | `--color-clay`, `--color-accent-2` |
| `--color-lab` | `#0B6A61` | Lab marker (8 px square + word) | `--color-lagoon`, `--color-accent-3` |
| `--color-live` | `#4F6410` | Live dot (8 px circle + word) | — |

`--color-edge-accent` (gold at 55%) has no successor: delete its uses and use `border-ink`.

Rules:
- `color-scheme: light`; `<meta name="theme-color" content="#F3F3F0">`; `::selection { background: ink; color: on-ink }`.
- No gradients, shadows, glow, blur or glass. Depth = paper → sheet (with border) → sunk, plus hairlines.
- **Sheets** (DECISIONS fix): every `bg-sheet` element also has `border border-line`; when the sheet is a link (or contains the card link) it gets `hover:border-control focus-within:border-control` with `transition-colors duration-(--dur-hover)`.
- One filled button per screen, always ink. The header has none.
- Markers and the live dot are shapes with a word next to them. Never fills, buttons, links or text colour for sentences.
- Errors ("no results") are ink text with a glyph; there is no red.

### 2.2 Contrast and CIEDE2000 (output of `node check-colour.cjs`)

```
CIEDE2000 self-test (Sharma et al. 2005, Table 1):
  want 2.0425  got 2.0425  ok
  want 2.3669  got 2.3669  ok
  want 27.1492  got 27.1492  ok
  want 0.9082  got 0.9082  ok

=== KERTAS ===
Contrast (WCAG 2.2):
  ink          #111416 on paper        #F3F3F0  16.64:1  min 4.5 pass  text
  ink          #111416 on sheet        #FFFFFF  18.49:1  min 4.5 pass  text
  ink          #111416 on sunk         #E7E8E4  15.03:1  min 4.5 pass  text
  prose        #2A2F33 on paper        #F3F3F0  12.16:1  min 4.5 pass  text
  prose        #2A2F33 on sheet        #FFFFFF  13.52:1  min 4.5 pass  text
  prose        #2A2F33 on sunk         #E7E8E4  10.99:1  min 4.5 pass  text
  muted        #4D5458 on paper        #F3F3F0   6.93:1  min 4.5 pass  text
  muted        #4D5458 on sheet        #FFFFFF   7.71:1  min 4.5 pass  text
  muted        #4D5458 on sunk         #E7E8E4   6.26:1  min 4.5 pass  text
  subtle       #5E666A on paper        #F3F3F0   5.27:1  min 4.5 pass  text
  subtle       #5E666A on sheet        #FFFFFF   5.86:1  min 4.5 pass  text
  subtle       #5E666A on sunk         #E7E8E4   4.76:1  min 4.5 pass  text
  gov          #8E2A3B on paper        #F3F3F0   7.42:1  min 3   pass  marker (non-text, 8px shape + word)
  gov          #8E2A3B on sheet        #FFFFFF   8.25:1  min 3   pass  marker (non-text, 8px shape + word)
  lab          #0B6A61 on paper        #F3F3F0   5.81:1  min 3   pass  marker (non-text, 8px shape + word)
  lab          #0B6A61 on sheet        #FFFFFF   6.46:1  min 3   pass  marker (non-text, 8px shape + word)
  live         #4F6410 on paper        #F3F3F0   5.97:1  min 3   pass  marker (non-text, 8px shape + word)
  live         #4F6410 on sheet        #FFFFFF   6.64:1  min 3   pass  marker (non-text, 8px shape + word)
  on-ink       #FFFFFF on ink          #111416  18.49:1  min 4.5 pass  label on primary button
  band-text    #F3F3F0 on band         #16191C  15.87:1  min 4.5 pass  text on band
  band-muted   #B4B9BB on band         #16191C   8.91:1  min 4.5 pass  text on band
  band-subtle  #9AA0A3 on band         #16191C   6.67:1  min 4.5 pass  text on band
  band-text    #F3F3F0 on band-raised  #1F2327  14.22:1  min 4.5 pass  text on band-raised
  band-muted   #B4B9BB on band-raised  #1F2327   7.98:1  min 4.5 pass  text on band-raised
  band         #16191C on band-text    #F3F3F0  15.87:1  min 4.5 pass  label on primary button on band
  control      #7E847D on paper        #F3F3F0   3.44:1  min 3   pass  control border
  control      #7E847D on sheet        #FFFFFF   3.83:1  min 3   pass  control border
  control      #7E847D on sunk         #E7E8E4   3.11:1  min 3   pass  control border
  control-band #7D858B on band         #16191C   4.71:1  min 3   pass  control border on band
  ink          #111416 on paper        #F3F3F0  16.64:1  min 3   pass  focus ring
  ink          #111416 on sheet        #FFFFFF  18.49:1  min 3   pass  focus ring
  band-text    #F3F3F0 on band         #16191C  15.87:1  min 3   pass  focus ring on band
  line         #D5D7D2 on paper        #F3F3F0   1.30:1  min 0   info  sheet border / hairline (decorative)
  line         #D5D7D2 on sheet        #FFFFFF   1.45:1  min 0   info  hairline on sheet (decorative)
  line-strong  #AEB2AC on paper        #F3F3F0   1.93:1  min 0   info  rule (decorative)
  line-band    #343A3F on band         #16191C   1.53:1  min 0   info  hairline on band (decorative)
  sheet        #FFFFFF on paper        #F3F3F0   1.11:1  min 0   info  sheet tone step (border carries the edge)
  sunk         #E7E8E4 on paper        #F3F3F0   1.11:1  min 0   info  sunk tone step
CIEDE2000 vs #185088 / #DBAF6C / #D97757 (min 15):
  action  #111416  LCh(6.1, 1.9, 246.9)     26  64.3    51  pass
  gov     #8E2A3B  LCh(33.4, 45.3, 17.7)   36.8  49.9  29.8  pass
  lab     #0B6A61  LCh(40, 27.4, 184.5)   26.9  45.4  49.8  pass
  live    #4F6410  LCh(39.3, 45.8, 116.2)   50.5  37.5  44.9  pass
Marker ΔE00 normal: {"gov-lab":51.4,"lab-live":23.8,"gov-live":49.5}
Marker ΔE00 simulated CVD: {"deuteranopia":{"gov-lab":18.4,"lab-live":26.5,"gov-live":8.9},"protanopia":{"gov-lab":12.1,"lab-live":22,"gov-live":22.2}}

=== TINTA ===
Contrast (WCAG 2.2):
  ink          #EEEBE5 on paper        #0E1114  15.92:1  min 4.5 pass  text
  ink          #EEEBE5 on sheet        #191D22  14.23:1  min 4.5 pass  text
  ink          #EEEBE5 on sunk         #23292F  12.35:1  min 4.5 pass  text
  prose        #C9CAC7 on paper        #0E1114  11.50:1  min 4.5 pass  text
  prose        #C9CAC7 on sheet        #191D22  10.29:1  min 4.5 pass  text
  prose        #C9CAC7 on sunk         #23292F   8.92:1  min 4.5 pass  text
  muted        #A3A7AA on paper        #0E1114   7.81:1  min 4.5 pass  text
  muted        #A3A7AA on sheet        #191D22   6.99:1  min 4.5 pass  text
  muted        #A3A7AA on sunk         #23292F   6.06:1  min 4.5 pass  text
  subtle       #8F9498 on paper        #0E1114   6.18:1  min 4.5 pass  text
  subtle       #8F9498 on sheet        #191D22   5.53:1  min 4.5 pass  text
  subtle       #8F9498 on sunk         #23292F   4.80:1  min 4.5 pass  text
  gov          #E46A85 on paper        #0E1114   6.04:1  min 3   pass  marker (non-text, 8px shape + word)
  gov          #E46A85 on sheet        #191D22   5.40:1  min 3   pass  marker (non-text, 8px shape + word)
  lab          #72BBAE on paper        #0E1114   8.51:1  min 3   pass  marker (non-text, 8px shape + word)
  lab          #72BBAE on sheet        #191D22   7.61:1  min 3   pass  marker (non-text, 8px shape + word)
  live         #A9D677 on paper        #0E1114  11.34:1  min 3   pass  marker (non-text, 8px shape + word)
  live         #A9D677 on sheet        #191D22  10.14:1  min 3   pass  marker (non-text, 8px shape + word)
  on-ink       #0E1114 on ink          #EEEBE5  15.92:1  min 4.5 pass  label on primary button
  band-text    #EEEBE5 on band         #07090B  16.76:1  min 4.5 pass  text on band
  band-muted   #B4B9BB on band         #07090B  10.06:1  min 4.5 pass  text on band
  band-subtle  #9AA0A3 on band         #07090B   7.53:1  min 4.5 pass  text on band
  band-text    #EEEBE5 on band-raised  #14181C  14.99:1  min 4.5 pass  text on band-raised
  band-muted   #B4B9BB on band-raised  #14181C   9.00:1  min 4.5 pass  text on band-raised
  band         #07090B on band-text    #EEEBE5  16.76:1  min 4.5 pass  label on primary button on band
  control      #6E7781 on paper        #0E1114   4.16:1  min 3   pass  control border
  control      #6E7781 on sheet        #191D22   3.72:1  min 3   pass  control border
  control      #6E7781 on sunk         #23292F   3.23:1  min 3   pass  control border
  control-band #6E7781 on band         #07090B   4.39:1  min 3   pass  control border on band
  ink          #EEEBE5 on paper        #0E1114  15.92:1  min 3   pass  focus ring
  ink          #EEEBE5 on sheet        #191D22  14.23:1  min 3   pass  focus ring
  band-text    #EEEBE5 on band         #07090B  16.76:1  min 3   pass  focus ring on band
  line         #2A3036 on paper        #0E1114   1.42:1  min 0   info  sheet border / hairline (decorative)
  line         #2A3036 on sheet        #191D22   1.27:1  min 0   info  hairline on sheet (decorative)
  line-strong  #3A4148 on paper        #0E1114   1.83:1  min 0   info  rule (decorative)
  line-band    #262B30 on band         #07090B   1.40:1  min 0   info  hairline on band (decorative)
  sheet        #191D22 on paper        #0E1114   1.12:1  min 0   info  sheet tone step (border carries the edge)
  sunk         #23292F on paper        #0E1114   1.29:1  min 0   info  sunk tone step
CIEDE2000 vs #185088 / #DBAF6C / #D97757 (min 15):
  action  #EEEBE5  LCh(93.1, 3.3, 90.7)   55.6    23  33.2  pass
  gov     #E46A85  LCh(60.3, 50.6, 9.5)   45.5  37.2  18.2  pass
  lab     #72BBAE  LCh(71, 25.9, 181.3)   45.7    32  45.5  pass
  live    #A9D677  LCh(80.7, 52, 126)   66.2  24.9  48.4  pass
Marker ΔE00 normal: {"gov-lab":54.2,"lab-live":22.4,"gov-live":62.1}
Marker ΔE00 simulated CVD: {"deuteranopia":{"gov-lab":14.5,"lab-live":26.1,"gov-live":17.2},"protanopia":{"gov-lab":15.8,"lab-live":21.9,"gov-live":32.8}}

All required checks pass.
```

Every text pairing is ≥ 4.5:1; every control border and focus ring ≥ 3:1; every accent is ≥ 15 ΔE00 from the three locked-out references in both palettes. The low deuteranopia gov/live pair (8.9) is covered by shape (square vs circle) and the word.

### 2.3 Alias block (one release only)

Paste after the Kertas `@theme` block in phase 0, delete in the last phase. It keeps every unmigrated `bg-navy`, `text-gold`, `border-edge` etc. legible.

```css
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
}
```

Known side effect: `bg-gold text-navy` buttons render ink on paper (correct contrast). `text-navy` on gold-filled elements becomes paper on ink. Both are legible; both are replaced in the component phases.

### 2.4 Alternate palette "Tinta" (drop-in, not a toggle)

If the owner wants to stay dark, replace the Kertas colour lines with this block. Same names, so no component changes. Also set `color-scheme: dark`, `theme-color #0E1114`, `::selection { background: #3A4048; color: #EEEBE5 }`. The folio-mark opacities in §4.3 use the Tinta column. Print stays Kertas (print CSS sets its own colours).

```css
@theme {
  --color-paper: #0E1114;
  --color-sheet: #191D22;
  --color-sunk: #23292F;
  --color-band: #07090B;
  --color-band-raised: #14181C;
  --color-line: #2A3036;
  --color-line-strong: #3A4148;
  --color-control: #6E7781;
  --color-line-band: #262B30;
  --color-control-band: #6E7781;
  --color-ink: #EEEBE5;
  --color-ink-hover: #FFFFFF;
  --color-on-ink: #0E1114;
  --color-prose: #C9CAC7;
  --color-muted: #A3A7AA;
  --color-subtle: #8F9498;
  --color-band-text: #EEEBE5;
  --color-band-muted: #B4B9BB;
  --color-band-subtle: #9AA0A3;
  --color-gov: #E46A85;
  --color-lab: #72BBAE;
  --color-live: #A9D677;
}
```

### 2.5 Type

#### 2.5.1 Families

| Role | Family | Used for |
| --- | --- | --- |
| Display, headings, reading | **Newsreader** roman, variable (opsz 6–72, wght 200–800) | Name, claim, h1–h4, standfirsts, figures, case prose, captions' translations (italic, case studies only) |
| Text and UI | **Hanken Grotesk**, variable (400/500/600 used) | Nav, buttons, labels, tables, decks, home copy |
| Code | **IBM Plex Mono** 400 | Code in "Under the hood" only. Never labels, dates or metrics |
| Glyph fallback | **Source Serif 4** 400 (latin-ext, greek) | Greek and ḥ/ẓ that Newsreader lacks (hadith, physics, falak prose). Lazy via `unicode-range` |

All names and weights verified in `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json` (Newsreader: weights 200–800 + variable, axes opsz/wght, styles normal/italic; Hanken Grotesk: 100–900 + variable; IBM Plex Mono: static 100–700; Source Serif 4: 200–900 + variable, subsets include greek and latin-ext).

#### 2.5.2 Exact `next/font/google` calls

```ts
// app/fonts.ts — imported ONLY by app/[locale]/layout.tsx
import { Newsreader, Hanken_Grotesk, IBM_Plex_Mono, Source_Serif_4 } from 'next/font/google';

export const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal'],
  axes: ['opsz'],            // no `weight`: custom axes require the variable file
  display: 'swap',
  variable: '--nf-serif',
  fallback: ['Iowan Old Style', 'Georgia', 'serif'],
  adjustFontFallback: true,
});                           // measured 131,848 B = 128.8 KiB, preloaded

export const sans = Hanken_Grotesk({
  subsets: ['latin'],
  style: ['normal'],          // no `weight`: the variable file covers 400/500/600
  display: 'swap',
  variable: '--nf-sans',
  fallback: ['Helvetica Neue', 'Arial', 'sans-serif'],
});                           // measured 34,664 B = 33.9 KiB, preloaded

export const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-mono',
  fallback: ['ui-monospace', 'Menlo', 'monospace'],
});                           // measured 10,016 B = 9.8 KiB, not preloaded

export const serifFallback = Source_Serif_4({
  subsets: ['latin-ext', 'greek'],
  weight: ['400'],
  style: ['normal'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-fallback',
});                           // latin subset of the same call measured 20,112 B; latin-ext/greek
                              // files are fetched only when such glyphs appear (unicode-range)
```

```ts
// app/[locale]/work/[slug]/fonts.ts — imported ONLY by the case-study page
import { Newsreader } from 'next/font/google';
export const serifItalic = Newsreader({
  subsets: ['latin'],
  weight: ['400'],
  style: ['italic'],
  display: 'swap',
  preload: false,
  variable: '--nf-serif-italic',
});                           // measured 24,408 B = 23.8 KiB, not preloaded
```

Layout: `<html lang={locale} className={`${serif.variable} ${sans.variable} ${mono.variable} ${serifFallback.variable}`} data-scroll-behavior="smooth">`. The case page puts `serifItalic.variable` on its `<article>`.

```css
@theme {
  --font-heading: var(--nf-serif), var(--nf-serif-fallback), 'Iowan Old Style', Georgia, serif;
  --font-sans: var(--nf-sans), 'Helvetica Neue', Arial, sans-serif;
  --font-mono: var(--nf-mono), ui-monospace, Menlo, monospace;
}
html { font-synthesis: none; }
body { font-family: var(--font-sans); font-variant-numeric: lining-nums tabular-nums; }
.prose em, .prose i, .tr { font-family: var(--nf-serif-italic), var(--nf-serif-fallback), Georgia, serif; font-style: italic; }
```

The `--nf-*` names never collide with Tailwind's `--font-*` theme variables (the cycle the engineering judge found).

**Preload budget** (measured from the files Google serves on 12 Dec 2026): every route **162.7 KiB** (128.8 + 33.9), under the 165 KiB budget; today 315–322 KiB. Case studies add no preload (italic is lazy).

**Fallback if phase-1 Lighthouse mobile performance < 90**: replace `serif` with
`Newsreader({ subsets: ['latin'], weight: ['300', '400'], style: ['normal'], display: 'swap', variable: '--nf-serif', fallback: [...] })` — two static files, measured 23,000 B for 300 alone, about 45 KiB for both (≈ 79 KiB total preload). Optical sizing is lost; everything else is unchanged.

#### 2.5.3 Scale

Sizes are px at 390 → 1440. Weight rule (DECISIONS): **Newsreader 300 only where the rendered size is ≥ 48 px; 400 from 28–47 px.** Implemented with a media query at the width where each clamp crosses 48 px.

| Token (`@theme --text-*`) | Family | Size | clamp() | Line height | Weight | Tracking | Used for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `name` | Newsreader | 44 → 88 | `clamp(2.75rem, 1.5rem + 5vw, 5.5rem)` | 0.98 | 400; **300 at ≥ 30rem** (480 px, where it reaches 48) | −0.025em | Home h1 (the name) |
| `display` | Newsreader | 38 → 64 | `clamp(2.375rem, 1.7rem + 2.75vw, 4rem)` | 1.03 | 400; **300 at ≥ 47.5rem** | −0.02em | Page h1: /work, /lab, case title, About name, CV name |
| `claim` | Newsreader | 26 → 40 | `clamp(1.625rem, 1.2rem + 1.7vw, 2.5rem)` | 1.15 | 400 | −0.012em | Home positioning line; one line at ≥ 1200 px |
| `part` | Newsreader | 30 → 44 | `clamp(1.875rem, 1.5rem + 1.5vw, 2.75rem)` | 1.08 | 400 | −0.015em | Back-cover question |
| `h2` | Newsreader | 26 → 34 | `clamp(1.625rem, 1.4rem + 0.95vw, 2.125rem)` | 1.12 | 400 | −0.012em | Section heads, chapter heads, shelf heads |
| `h3` | Newsreader | 22 → 30 | `clamp(1.375rem, 1.2rem + 0.75vw, 1.875rem)` | 1.1 | 400 | −0.01em | Dossier title, next-card title, Start-here titles, band-link heads |
| `h4` | Newsreader | 19 → 22 | `clamp(1.1875rem, 1.12rem + 0.3vw, 1.375rem)` | 1.2 | 400 | −0.005em | Register/list titles, card titles, lab-map labels |
| `standfirst` | Newsreader | 20 → 24 | `clamp(1.25rem, 1.13rem + 0.5vw, 1.5rem)` | 1.38 | 400 | 0 | Case tagline |
| `result` | Newsreader | 24 → 34 | `clamp(1.5rem, 1.25rem + 1vw, 2.125rem)` | 1.25 | 400 | −0.01em | At-a-glance result sentence |
| `figure` | Newsreader | 32 → 44 | `clamp(2rem, 1.7rem + 1.2vw, 2.75rem)` | 1.0 | 400 | −0.02em | Private-cover fact, lab-map counts (36 px fixed) |
| `metric` | Newsreader | 30 | `1.875rem` | 1.0 | 400 | −0.015em | Case "In numbers" values; values > 6 characters use `h4` |
| `reg-value` | Newsreader | 18 → 22 | `1.125rem` (< 1024) / `1.375rem` | 1.2 | 400 | −0.01em | Register number column |
| `prose` | Newsreader | 19 → 20 | `clamp(1.1875rem, 1.15rem + 0.15vw, 1.25rem)` | 1.66 | 400 | 0 | Case prose, `max-w-(--measure)` = 40rem |
| `decision` | Hanken | 20 | `1.25rem` | 1.35 | 600 | 0 | `###` decision heads, hairline above |
| `lead` | Hanken | 18 | `1.125rem` | 1.6 | 400 | 0 | Home sub, back-cover sub |
| `body` | Hanken | 17 | `1.0625rem` | 1.6 | 400 | 0 | UI copy, decks, problem lines |
| `ui` | Hanken | 16 | `1rem` | 1 | 500 | 0 | Buttons, inputs |
| `small` | Hanken | 15 | `0.9375rem` | 1.45 | 400/500 | 0 | Nav, captions, table cells, summary lines |
| `label` | Hanken | 14 | `0.875rem` | 1.35 | 500 (600 for "On screen", "Key decisions", "In numbers") | 0 | `dt`, column heads, status, meta. **Floor: nothing below 14 px** |
| `code` | Plex Mono | 14 | `0.875rem` | 1.6 | 400 | 0 | Code only |

Typography rules: headlines one colour, no `<em>` styling (strip `<em>` from `home.hero.headline` at render); no uppercase, no letter-spaced or mono labels; labels sit below titles as decks; `text-wrap: balance` on headings, `pretty` on paragraphs; tabular lining figures everywhere; weights 300 (as above), 400, 500, 600 only; curly quotes are **written in source** (no build-time transform).

### 2.6 Spacing, containers, grid

| Token | Value | Notes |
| --- | --- | --- |
| `--container` | `75rem` (1200 px) | `max-w-[calc(var(--container)+2*var(--gutter))] mx-auto px-(--gutter)`: one `.wrap` for header, sections, footer |
| `--gutter` | `clamp(1.25rem, 0.6rem + 2.6vw, 3rem)` | 20 → 48 px (120 px margins at 1440) |
| `--col-gap` | `clamp(1rem, 0.75rem + 1vw, 1.5rem)` | 12-column grid gap |
| `--measure` | `40rem` | Prose width; never `max-w-prose` |
| Spacing scale | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128 | Tailwind default steps 1,2,3,4,6,8,12,16,24,32 |
| `--section` | `clamp(4rem, 2.8rem + 4.6vw, 6.5rem)` | 64 → 104 px between sections |
| `--header-h` | `4rem` (`3.75rem` < 640 px) | Sticky header height |
| `--touch` | `2.75rem` | 44 px minimum target everywhere |

Breakpoints: 640 (`sm`), 900 (`nav` → menu), 1024 (`lg`: preview pane and dossier appear), 1100 (search label hides), 1200 (claim one line).

### 2.7 Radii, surfaces, borders

| Thing | Radius | Border |
| --- | --- | --- |
| Screenshots, plates, covers, sheets, band | **0** (square wherever folio marks can appear) | Plate: 1 px `line` outline. Sheet: 1 px `line` border, `control` on hover |
| Buttons, inputs, chips, kbd | 2 px (`--radius-control`) | Primary: none. Secondary: 1 px ink. Inputs/selects: 1 px `control` |
| Dialogs (⌘K, lightbox, filter sheet) | 4 px (`--radius-dialog`) | 1 px `line` |
| Status | — | Glyph + word, no pill |

Lists and tables open with a **1 px ink rule**; rows are separated by 1 px `line`. No cards inside cards: a sheet holds plates and ruled lists, never another sheet.

### 2.8 Plates (screenshot frames)

One component, `Plate`, four variants. All carry `shot-<slug>` only where §7.4 allows.

| Variant | Ratio | Image | Folio marks | Where |
| --- | --- | --- | --- | --- |
| `exhibit` | 16:9 | Full screen file with a **CSS crop** from `screens[hero].preview {x,y,w}` (h = w × 9/16); else `thumb-lg.webp` 960 × 540 with `object-position: screens[hero].focus` (default `top center`) | Always on, ink, 18 px arms, 1.25 px, 14 px outside | Home preview plate, /work dossier |
| `hero` | Native (from file header) | Full screen | Always on (hidden < 640 px; plate goes edge to edge) | Case-study hero |
| `card` | 16:9 | `thumb.webp` 800 × 450, `object-position: top left` | Hidden at rest; `mark` hover (12 px arms, 10 px outside) | Lab cards, Start here, next card |
| `detail` | Crop ratio | CSS crop of the full screen from `screens[].detail {x,y,w,h}` + locator thumbnail | None | Case decision figures |
| `thumb` | 16:9 | `thumb-sm.webp` 240 × 135 | None | Register/list rows below 1024 px, ⌘K rows, lab list view |

CSS crop formula (no pre-cut files, no sharp at build):

```css
/* frame: position:relative; overflow:hidden; aspect-ratio: 16/9 (or w/h for detail) */
.crop-img { position: absolute; max-width: none; height: auto;
  width: calc(W / w * 100%); left: calc(-x / w * 100%); top: calc(-y / h * 100%); }
```

Daily Taqwa exhibit: `screens[hero] = { file: "screens/beranda.webp", W: 1600, H: 917, preview: { x: 265, y: 330, w: 866 } }` (shows the "Absensi via Aplikasi Mobile" banner and the WITA prayer windows; hides the zero counters). Detail after decision 1: `{ x: 265, y: 330, w: 866, h: 360 }`.

Never: zoom, brightness/contrast filters, tint, auto-cycling previews, device chrome, traffic-light dots, rounded corners on plates.

### 2.9 Motion tokens

```css
@theme {
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
  --default-transition-duration: 180ms;
  --default-transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
}
:root {
  --dur-press: 120ms;
  --dur-swap: 120ms;      /* preview plate new-layer fade */
  --dur-hover: 180ms;
  --dur-state: 220ms;
  --dur-exit: 160ms;
  --dur-move: 320ms;
  --dur-morph: 460ms;
  --dur-register: 720ms;
  --dur-develop: 900ms;
  --swap-intent: 80ms;    /* hover-intent debounce (JS constant, documented here) */
}
```

---

## 3. Layout at the four reference widths

| Width | Gutter | Header | Home register | /work | /lab cards | Case facts |
| --- | --- | --- | --- | --- | --- | --- |
| 390 | 20 px | brand + search + menu (60 px) | rows with 96 px thumbs, no pane | list rows with thumbs | 1 column, thumb rows | 2 × 2, actions full width |
| 768 | 40 px | same as 390 | same as 390 | same | 2 columns | 4 columns, actions row |
| 1024 | 47 px | full nav, search icon only | list cols 1–7 (number stacked above its label from 1024 to 1199 px) + sticky pane cols 8–12 | list cols 1–6 + dossier cols 7–12 | 4 columns (Start here 3) | 4 columns, actions row |
| 1440 | 48 px (120 px margins) | full nav, "Search ⌘K" | same as 1024, 1200 px container | same | 4 columns | 5 columns |

---

## 4. Pattern

### 4.1 Folio marks (default)

The four L-brackets of the logo, as printer's crop marks. File `public/images/patterns/folio.svg` (225 B):

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="#000" stroke-width="1.25" stroke-linecap="square"><path d="M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12V98"/></svg>
```

Registration variant `public/images/patterns/folio-reg.svg` (430 B, 404 page only):

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none" stroke="#000" stroke-width="1.25"><g stroke-linecap="square"><path d="M10 22V10h12M98 10h12v12M10 98v12h12M98 110h12V98"/><path d="M130 22V10h12M218 10h12v12M130 98v12h12M218 110h12V98"/><path d="M10 142v-12h12M98 130h12v12M10 218v12h12M98 230h12v-12"/></g><circle cx="180" cy="180" r="7"/><path d="M180 164v32M164 180h32"/></svg>
```

### 4.2 How it is shipped

```css
/* app/globals.css, after @theme */
@utility pattern-folio {
  position: absolute;
  pointer-events: none;
  background-color: currentColor;
  -webkit-mask: url('/images/patterns/folio.svg') var(--seed, 0 0) / var(--tile, 6rem) var(--tile, 6rem) repeat;
          mask: url('/images/patterns/folio.svg') var(--seed, 0 0) / var(--tile, 6rem) var(--tile, 6rem) repeat;
}
@utility pattern-folio-reg {
  position: absolute; pointer-events: none; background-color: currentColor;
  -webkit-mask: url('/images/patterns/folio-reg.svg') 0 0 / 12rem 12rem repeat;
          mask: url('/images/patterns/folio-reg.svg') 0 0 / 12rem 12rem repeat;
}
```

Always on an `aria-hidden` empty `<span>` with `opacity-*` and a text colour; never on an element that contains text. Never animated, never `background-attachment: fixed`. The crop marks around plates are 4 `<span>`s with borders (§5 `FolioMarks`), not the mask.

### 4.3 Placements and opacities

| # | Where | Form | Kertas | Tinta |
| --- | --- | --- | --- | --- |
| 1 | Exhibit and hero plates | `FolioMarks` (4 spans, ink) | 100% ink | 100% ink (bone) |
| 2 | Card plates | `FolioMarks` on hover only (`mark`) | 100% ink | 100% |
| 3 | Private cover | `pattern-folio` 6rem tiles, upper-right field `inset: 0 0 40% 60%`, `--seed` from slug hash | 14% `band-text` | 10% `band-text` |
| 4 | Home binding strip (48 px, between hairlines, whole tiles: `--tile: 3rem`, `repeat-x`) | `pattern-folio` | 7% ink | 8% ink |
| 5 | 404 band (96 px) | `pattern-folio-reg` | 6% ink | 8% ink |
| 6 | ⌘K / lab "no results" strip (48 px) | `pattern-folio` | 6% ink | 8% ink |
| 7 | OG images (`/og/*`) and printed CV header strip | drawn in `next/og` JSX / print CSS | 10% ink | n/a (OG and print stay light) |

Never behind prose, metrics or screenshots.

Seed: `const h = [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const seed = `${h % 96}px ${(h >> 7) % 96}px`;` (Montara and Edutara give different offsets.)

### 4.4 Walasuji signature (pending owner, default OFF)

Only if the owner confirms a Bugis–Makassar heritage connection ("Andi" is a Bugis title). Max three placements, each replacing a folio placement:
1. Home binding strip (#4 above): 48 px, `--tile: 3rem`, whole cells, 7% ink, bounded by hairlines.
2. OG images for home and default: lower 120 px band, 10% ink.
3. About, beside a one-sentence heritage note the owner approves: a 160 × 160 figure, 100% ink at 1.2 stroke, credited.

Tile: owner runs the Gemini prompt in `wf2/paper/spec.md` §7.2 (4 variations), then redraw as `public/images/patterns/walasuji.svg`: 64 × 64 viewBox, integer coordinates, ≤ 4 paths, stroke 1.2 `#000`, no transforms, ≤ 1 KB, seamless at 3 × 3 / 400%. Never: IKN contours, pucuk rebung, kawung, nitik, ceplok, lereng, tumpal, wajik, Lontara letterforms, OIKN motifs. Switch: `content/site.json` `{"signature": "folio" | "walasuji"}`, default `"folio"`.

---

## 5. Components

Inventory against the real `components/` folder (26 files). "Client" = needs `'use client'`.

| Component | Status | Client | Replaces / notes |
| --- | --- | --- | --- |
| `Analytics` | kept | yes | unchanged |
| `AtAGlance` | **removed** | | → `GlanceBand` |
| `CardPreview` | **removed** | | hover cycling is banned |
| `CaseStudyToc` | **removed** | | → `RunningHead` contents popover |
| `CommandPalette` | changed | yes | §6.12 |
| `CopyButton` | kept (restyle) | yes | 44 px, band and paper variants |
| `FlagshipRow` | **removed** | | → `GovRegister` |
| `Footer` | changed → `BackCover` | no | full/compact variants |
| `Header` | changed | yes | §6.10; contains `MobileMenu` |
| `Hero` | **removed** | | → `FirstScreen` |
| `LabShelf` | **removed** | | → `LabMap` (home) |
| `LocaleSwitcher` | changed | yes | EN / ID underline; full names in menu/footer |
| `MetricsStrip` | changed → `MetricLedger` | no | 2-col ruled ledger, long-value rule |
| `PrintButton` | kept (restyle) | yes | secondary button |
| `ProcessSection` | **removed** | | sentence moves to `Colophon` and About |
| `ProjectCard` | changed → `LabCard` | no | §5.12 |
| `ReadingProgress` | **removed** | | → CSS progress rule in `RunningHead` |
| `ScreenshotGallery` | changed | yes | "More screens" strip; captions/alt from `screens[]`; lightbox `pop` |
| `SectionHeading` | **removed** | | kickers banned; inline `h2` + deck |
| `SocialLinks` | kept | no | server only (imports simple-icons) |
| `StackIcon` | kept | no | About only; never in client files |
| `StackUsageList` | kept (moves to About) | no | |
| `StatusPill` | **removed** | | → `StatusMark` |
| `TechStackChips` | kept (restyle) | no | chips link to `/[locale]/lab?q=<tech>` (skill pages later) |
| `TrackMark` | kept | no | 8 px square, `bg-gov` / `bg-lab` |
| `WorkGallery` | changed → `LabBrowser` | yes | §5.13 |

New components (all in `components/`):

| New | Client | Purpose |
| --- | --- | --- |
| `BrandMark` | no | SVG logo (ink square, paper brackets, outlined "A") |
| `Plate` | no | All screenshot frames (§2.8) |
| `FolioMarks` | no | 4 bracket spans; `mode: 'always' \| 'hover'`, `register?: boolean` |
| `PrivateCover` | no | Generated cover, sizes `lg` / `md` / `mono` |
| `StatusMark` | no | Glyph + word from `statusOf()` |
| `FirstScreen` | no | Home name, claim, sub, actions, availability, `LocalTime` |
| `LocalTime` | yes | `Intl.DateTimeFormat('en-GB'|'id-ID', { timeZone: 'Asia/Makassar', hour:'2-digit', minute:'2-digit', hour12:false })`; SSR renders nothing inside `<time>` (no mismatch) |
| `GovRegister` | no | Home register list + summary + foot |
| `PreviewPane` | yes | Sticky preview plate + "On screen" label; swap logic (§7.3) |
| `CareerRecord` | no | Ruled table + static timeline |
| `LabMap` | no | Five problem-type rows |
| `WorkIndex` | yes | /work list + dossier (shares swap logic with `PreviewPane` via `useSwap()` in `lib/use-swap.ts`) |
| `Dossier` | no | One system's dossier panel (rendered ×10, one visible) |
| `StartHere` | no | 3 lab cards |
| `TopicShelf` | no (button is a tiny client child `ShowAll`) | Shelf head + 4 cards + "Show all N" |
| `LabCard` | no | Card plate + title + tagline + fact + exception note |
| `FactRow` | no | Case masthead `dl` + gated actions |
| `GlanceBand` | no | Result sentence, "In numbers" ledger, skills, Built with |
| `DecisionIndex` | no | "Key decisions" anchor list |
| `DetailFigure` | no | CSS-cropped detail + locator + caption with italic translation |
| `RunningHead` | yes | Sticky case bar, chapter name, contents popover, CSS progress |
| `NextCard` | no | Sheet with card plate, "Next in …", title + arrow |
| `BackCover` | no (CopyButton child is client) | Band with channels, colophon, foot |
| `Colophon` | no | Process sentence + computed facts |
| `BindingStrip` | no | Folio (or walasuji) band |
| `Reveal` | yes | `develop` arming (from `wf1/motion/Reveal.tsx`) |
| `IntroGate` | no | Inline `<script>` in layout: `try{if(sessionStorage.getItem('afm-intro'))document.documentElement.dataset.intro='seen'}catch(e){}` + client effect that sets the key after 1,400 ms |
| `HoverPrefetchLink` | yes | `<Link prefetch={false}>` that calls `router.prefetch(href)` on `pointerenter`/`focus`; used by every grid, index row and map link |

### 5.1 Shared props: `CardDTO`

Client components never receive full manifests. `lib/content.ts` exports (server only):

```ts
export type Release = 'live' | 'registration' | 'internal' | 'staging' | 'unreleased' | 'private';
export type CardDTO = {
  slug: string; title: string; tagline: string; track: 'government' | 'lab';
  problemShape: 'workflow' | 'data' | 'explainer' | 'tool' | 'game';
  topics: string[]; release: Release; statusLabel: string;  // already localised by statusOf()
  domain?: string; headline?: { value?: string; label?: string; text?: string };
  thumb: string | null; thumbSm: string | null; isPrivate: boolean; when: string; // formatted timeframe
};
export function toCardDTO(p: Project, locale: Locale): CardDTO;
```

Types live in `lib/project.ts` (client-safe); `toCardDTO` lives in `lib/content.ts` (imports fs).

### 5.2 `StatusMark`

Props `{ release: Release; label: string; tone?: 'paper' | 'band' }`. Glyph map: `live`, `registration` → filled 8 px circle `text-live`; `internal`, `private` → lock (12 px, 1.3 stroke); `staging` → half-filled circle; `unreleased` → open circle. Word: `text-label font-medium text-ink` (`text-muted` for staging/unreleased).

```tsx
<span className="inline-flex items-center gap-2 text-label font-medium text-ink">
  <StatusGlyph kind={glyph} className="size-3 shrink-0" />{label}
</span>
```

### 5.3 `FolioMarks`

```tsx
// mode 'always': 18px arms at -14px; 'hover': 12px arms at -10px, opacity 0 → 1 and 4px inward on .group hover/focus-within
export function FolioMarks({ mode = 'always', register = false }: { mode?: 'always' | 'hover'; register?: boolean }) {
  return (<>{(['tl','tr','bl','br'] as const).map((c) => <span key={c} aria-hidden className={`fm fm-${c} fm-${mode}${register ? ' fm-register' : ''}`} />)}</>);
}
```

CSS is `.crop*` and `.mk .crop` in `mock/kertas.css`, renamed `fm-*`. The parent must be `relative` and must not clip (`overflow: visible`).

### 5.4 `PrivateCover`

Props `{ project: CardDTO & { outcome: { value: string; label: string } }; size: 'lg' | 'md' | 'mono' }`. Markup (`md`/`lg`):

```html
<div role="img" aria-label="{title}. {coverLabel}. {value} {label}. {coverNote}." class="relative isolate grid aspect-video grid-rows-[auto_1fr_auto] overflow-hidden bg-band p-[clamp(1rem,0.5rem+1.6vw,1.75rem)] text-band-text [container-type:inline-size]">
  <span aria-hidden class="pattern-folio inset-[0_0_40%_60%] -z-10 opacity-14 text-band-text" style="--seed:…"></span>
  <div aria-hidden class="flex items-center gap-2 text-label text-band-muted">{lock} {coverLabel}</div>
  <div aria-hidden class="self-end"><p class="font-heading text-[clamp(1.75rem,8cqi,3.5rem)] leading-none">{title}</p><p class="mt-2 text-small text-band-muted">{domain}</p></div>
  <div aria-hidden class="mt-4 border-t border-line-band pt-3.5">
    <p class="flex items-baseline gap-3"><span class="font-heading text-[clamp(1.5rem,6cqi,2.5rem)] leading-none">{value}</span><span class="text-label text-band-muted">{label}</span></p>
    <p class="mt-2 flex items-center gap-2 whitespace-nowrap text-label text-band-subtle">{lock} {coverNote}</p>
  </div>
</div>
```

Title weight 300 only at container ≥ 36rem (`@container (min-width:36rem)`). Below 22rem container width the domain and bottom block hide. `mono` = band square with the first letter in Newsreader 24 px, centred. No CONFIDENTIAL, no AFM wordmark, no fake UI. Delete `public/images/projects/{montara,edutara}/cover.svg`.

### 5.5 `GovRegister` + `PreviewPane` (home)

`GovRegister` props `{ rows: CardDTO[]; summary: string; locale }`. Server-rendered `<ol>`; each row:

```html
<li class="group relative grid grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_minmax(0,1fr)] gap-x-4 items-baseline min-h-19 px-3 py-3.5 border-b border-line hover:bg-sunk focus-within:bg-sunk focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink data-[active]:bg-sunk" data-preview="{slug}">
  <div class="hidden max-lg:block [grid-area:thumb]"><Plate variant="thumb" … /></div>
  <div><HoverPrefetchLink href="/work/{slug}" class="font-heading text-h4 text-ink no-underline after:absolute after:inset-0 group-hover:underline focus-visible:outline-none">{title}</HoverPrefetchLink>
       <small class="block text-label text-muted">{domain}</small></div>
  <div class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 items-baseline">
     <span class="font-heading text-[1.375rem] text-right whitespace-nowrap">{value}</span><span class="text-small text-muted">{label}</span></div>
  <div class="flex flex-col gap-1"><StatusMark …/><span class="text-label text-subtle">{when}</span></div>
</li>
```

When `headline.text` is set (Aksara), the number cell is one span across both columns in `text-prose`. Active row: `::before` 2 px ink rule on the left (`scale-y-0` → `scale-y-100`, `--dur-state`). No arrows.

`PreviewPane` props `{ items: { slug, title, domain, metricText, statusLabel, release, host?, image: { src, W, H, preview? } | null, cover?: PrivateCoverProps }[]; defaultSlug }`. Renders one layer per item; only the default layer is visible and eager (`fetchPriority="high"`), others `hidden` with `loading="lazy"`. `aria-hidden="true"` (the rows carry the information). Layer markup:

```html
<div class="preview__layer" data-slug hidden?>
  <div class="relative" style="view-transition-name: shot-{slug} | none"><Plate variant="exhibit" register={isDefault}/><FolioMarks/></div>
  <div class="mt-5.5 border-t border-line pt-3.5">
    <p class="text-label font-semibold text-ink">{onScreen}</p>
    <p class="mt-1 text-small text-prose"><b class="font-semibold text-ink">{title}</b>, {domain lowercased first letter}. {metricText}.</p>
    <p class="mt-2 flex flex-wrap items-center gap-4"><StatusMark/>{host && <span class="text-label text-subtle">{host}</span>}</p>
  </div>
</div>
```

Below 1024 px the pane is `display:none` and never mounts its swap listeners (`matchMedia('(min-width:1024px)')`).

### 5.6 `CareerRecord`

Props `{ roles: Role[]; education: string; locale; axis: { from: 'YYYY-MM'; to: 'YYYY-MM' } }`, `Role = { org, role, place, start: 'YYYY-MM', end: 'YYYY-MM' | null }`. Grid columns `minmax(0,2.6fr) minmax(0,3fr) minmax(0,5fr) minmax(0,1.9fr)`; axis row with year labels centred in each year; bars 8 px tall at true month positions (`left = (start − axisFrom)/(axisTo − axisFrom)`), current role `bg-ink`, past `bg-line-strong`; dashed/plain 1 px baseline `bg-line`; year ticks 1 px `bg-line`. **Static. Never animated.** Mobile (< 640): org + dates on one line, role + place under, full-width 16 px track.

### 5.7 `LabMap`

Props `{ rows: { key, label, desc, count, examples: {slug,title}[], govCount, allHref }[]; total }`. Each row `grid grid-cols-12 items-baseline py-5 border-b border-line`: label + desc (cols 1–4), count (col 5, Newsreader 36 px, right-aligned), examples (cols 6–11, Newsreader 19 px, comma-separated underlined links, then "Plus {n} of the government systems above" in `text-label text-subtle` when `govCount > 0`), "All {n}" (col 12, only when `count > 4`). Mobile: label/desc + count on one row, examples, then "All n". Links are `HoverPrefetchLink`. No thumbnails, no arrows.

### 5.8 `WorkIndex` + `Dossier` (/work)

Grid 12: list cols 1–6, dossier column cols 7–12 with **`contain: size`** so the grid row height comes from the list only; the dossier panel inside is `absolute inset-0 overflow-auto`. Result: the dossier column is exactly as tall as the list and scrolls with it; no dead block (deep's must-fix). List row: title + domain (left), status + built (right), 64 px min height, same hover/active/focus treatment as the register. Dossier:

```html
<article class="dossier" aria-labelledby="d-{slug}">
  <Plate variant="exhibit" /> + <FolioMarks/>         <!-- or PrivateCover md -->
  <h2 id="d-{slug}" class="mt-6 font-heading text-h3">{title}</h2>
  <p class="mt-1 text-small text-muted">{domain}</p>
  <p class="mt-3.5 text-body text-prose">{problem}</p>
  <dl class="mt-4 grid grid-cols-2 gap-x-(--col-gap) gap-y-3 border-t border-line pt-3.5">
    For (glance.for) · Result (glance.result) · In numbers (outcome metric; omitted for private and for text headlines) · Status
  </dl>
  {private && <p class="mt-3.5 text-small text-muted">{case_study.private_line}</p>}
  <div class="mt-5 flex flex-wrap gap-3"><a class="btn-primary">{readCase}</a>{private && <a class="btn-secondary" href="mailto:…?subject=Walkthrough: {title}">{walkthrough}</a>}</div>
</article>
```

The dossier is `aria-hidden` except the visible one; its title link and buttons are reachable by Tab after the list (they are the same destinations). Below 1024: list only, rows with thumbs, each row links to its case study.

### 5.9 `LabCard`

```html
<article class="card group relative flex flex-col">
  <figure class="relative" style="view-transition-name: shot-{slug}"><Plate variant="card"/><FolioMarks mode="hover"/></figure>
  <h3 class="mt-4 font-heading text-h4"><HoverPrefetchLink class="no-underline after:absolute after:inset-0 group-hover:underline group-focus-within:underline">{title}</HoverPrefetchLink></h3>
  <p class="mt-1.5 text-small text-prose">{tagline}</p>
  <p class="mt-2 text-label text-muted"><b class="font-semibold text-ink">{metric.value}</b> {metric.label}</p>
  {exception && <span class="mt-1.5 inline-flex items-center gap-1.5 text-label text-muted"><StatusGlyph/>{statusLabel}</span>}
</article>
```

No pill, year, type chip or "Live" label; only exceptions (unreleased, internal) show a status line. Start-here variant: title `text-h3`. Mobile (< 640): 120 px thumb left, title + fact right, tagline hidden, hairline between, marks hidden.

### 5.10 `LabBrowser` (/lab, replaces `WorkGallery`)

Keeps today's URL state (`?q= &topic= &type= &sort= &view=`) and the cross-axis count logic; drops the Track and "Live only" axes. Toolbar (sticky under the header, `bg-paper`, ink top rule, line bottom rule):
- Search field: `label.field` with icon, input, `kbd /`. **Focus**: `.field:focus-within { border-color: ink; outline: 2px solid ink; outline-offset: 2px }`; the input's own `outline: none` is allowed only because of this rule.
- Topic ▾, Type ▾, Sort ▾ (Newest / A–Z): popover listboxes with counts.
- View: segmented "Shelves | List" (`aria-pressed`; pressed = `bg-sunk text-ink font-medium` + 2 px ink underline inset; not a filled ink control, so the page keeps one filled button at most).
- Count `role="status"` (`work.results_count`).
- < 900 px: search + "Filters" button opening a bottom-sheet `<dialog>` (`pop`/`sheet`).
- Typing in search switches to List view automatically and never starts a view transition.

### 5.11 `FactRow` (case masthead)

`dl` grid `[2fr_3fr_1.8fr_1.6fr_2.2fr]`, ink top rule, line bottom rule: **Status** (release line, e.g. "In production", + `StatusMark`) · **Primary users** (`glance.for`) · **My role** (`role`, localised via `id.role`) · **Built** (formatted `dates`) · **Actions**. Actions table:

| Condition | Action |
| --- | --- |
| `release: live` with `liveUrl` | Primary "Open the live site" (`case_study.view_live`). The page's one filled button |
| `release: registration` | Secondary "Open the live site" + hint `access_registration_hint` |
| `release: internal` | Secondary **"Staff sign-in"** (NEW) + hint "{host}, OIKN login" (NEW pattern) |
| `release: staging` | Secondary "Open staging" + hint `staging_hint` |
| `release: unreleased` / `private` | Secondary **"Ask for a walkthrough"** (`mailto:` subject "Walkthrough: {title}") |
| each `repos[]` with `public: true` | Secondary "Source on GitHub" (or `label`), one per repo. Repos with `public: false` render nothing |

No ↗ glyphs; external buttons open in the same tab. < 1100 px: 4-column facts, actions on their own row. < 640: 2 × 2 + full-width actions.

### 5.12 `GlanceBand`, `MetricLedger`, `DecisionIndex`, `DetailFigure`, `RunningHead`, `NextCard`

- `GlanceBand`: h2 `case_study.at_a_glance` (cols 1–3); body cols 4–12: result sentence (`text-result`), label **"In numbers"** (NEW, replaces "Outcome"), `MetricLedger` 2-col ruled (value 30 px Newsreader, `text-h4` if > 6 chars), Skills chips, "Built with" chips.
- `DecisionIndex`: label "Key decisions" (`text-label font-semibold`), ink rule, `###` headings as 48 px anchor rows, `hover:bg-sunk`, no numbers, no arrows.
- `DetailFigure`: props `{ src, W, H, crop:{x,y,w,h}, caption, translation?, alt }`; aside cols 1–3 (locator thumb with 1.5 px ink box, caption, translation in `.tr` italic), crop cols 4–12. < 900 px: locator hidden, caption under the crop.
- `RunningHead`: fixed under the header, 44 px, `bg-paper border-b border-line`; title (Newsreader 16) · current chapter (`text-label text-muted`) · "{n} min read" · "Contents ▾" popover (44 px rows of h2/h3 anchors). Shows when the masthead leaves the viewport (IntersectionObserver); 2 px ink progress rule at its bottom edge driven by `animation-timeline: scroll(root block)`; hidden where unsupported. Replaces `ReadingProgress` and `CaseStudyToc`.
- `NextCard`: `sheet` (white, line border, control on hover) grid 12: card plate cols 1–5 (carries `shot-<next>`), text cols 7–12: "Next in government systems, {i} of {n}" (`text-label text-subtle`), title `text-h3` + **→ arrow** (allowed here), tagline, `StatusMark`. Under it: "← Previous: {title}" (text link, no plate, no second morph) and "All {n} government systems". Wraps at the end of the track.

### 5.13 `BackCover`

Props `{ variant: 'home' | 'compact'; locale; stats }`. Band `bg-band text-band-muted mt-(--section)`. Home: portrait cols 1–3 (4:5 crop of `public/images/about/photo.jpg`, `scale(1.6)` origin `52% 14%` until a high-res original exists), body cols 5–12. Compact: no portrait, body cols 1–9, no colophon. Body: h2 (`text-part`), sub, reply line with `LocalTime`, channels `dl`:

```html
<div class="channel grid grid-cols-[8.5rem_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 min-h-16 py-2 border-b border-line-band last:border-b-0">
  <dt class="text-label font-medium text-band-subtle">WhatsApp</dt>
  <dd class="font-heading text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] text-band-text"><a class="whitespace-nowrap underline …">+62 813-5505-6456</a></dd>
  <span class="text-label text-band-subtle">{waAside}</span>
</div>
```

< 640 px: `grid-template-areas: "k btn" "v btn" "a a"` — the aside drops under the value; phone number and email keep `white-space: nowrap` (email allows `overflow-wrap:anywhere` only on the `dd` if it overflows at 320 px). Channel order: EN Email, WhatsApp, CV; ID WhatsApp, Email, CV. Copy button 44 px. Colophon (home only): label cols 1–3, process sentence cols 5–10 (Newsreader 18), facts line cols 5–12. Foot row: pages, LinkedIn/GitHub/TikTok, "English / Bahasa Indonesia" (current underlined 2 px), copyright, "Back to top"; every link ≥ 44 × 44.

---

## 6. Pages

Content sources: `meta` = `content/projects/<slug>/meta.json` (v2, localised by `id` block); `msg` = `messages/{en,id}.json`; `profile` = `content/profile.json`; `showcase` = `content/showcase.json`; `taxonomy` = `content/taxonomy.json`. "computed" = derived at build. NEW strings are in §11.

Every `app/[locale]` page calls `setRequestLocale(locale)` before any next-intl call. Client components read only `CLIENT_NAMESPACES` (add `home_register`, `lab_browser`, `status` — §11) or receive strings as props.

### 6.1 Home `/[locale]/` (mocks `home.html`, `home-id.html`)

`<title>`: `meta.home_title`. JSON-LD Person stays. `<link rel="preload" as="image" media="(min-width:1024px)">` for the default preview screen.

**H1 First screen** (`FirstScreen`)
- Content: h1 `profile.name` "Andi Fathul Mukminin"; right meta: `profile.location` (NEW) + "WITA, UTC+8, {LocalTime} {local_time}" (NEW); claim `msg home.hero.headline` with `<em>` stripped, as a `<p class="claim">`; sub `home.hero.subheadline`; actions **View CV** (`home.hero.cta_cv_view`, primary, → `/[locale]/cv/`) and **Contact** (`nav.contact`, secondary, → `/[locale]/contact/`); availability `home.hero.availability` with an 8 px live dot.
- Layout: 1440: name 88 px left, meta right-aligned top; claim one line; row: sub cols 1–6, actions + availability cols 8–12, bottom-aligned. 1024: claim two lines, same row. 768: sub and actions stack full width. 390: name two lines (44 px, weight 400), meta left under the name, claim 3 lines, sub, two equal 48 px buttons side by side, availability. Measured CTA top: 295 px (1440), 458/517 px EN/ID (390 × 844).
- Motion: none (the h1 and buttons are final at first paint).

**H2 Government register** (`GovRegister` + `PreviewPane`)
- Content: h2 `home.register.title`; summary computed from `statusOf()` buckets (zero groups dropped, joined with `Intl.ListFormat(locale, {type:'conjunction'})`): EN "10 systems: 2 live, 1 with open registration, 3 behind the OIKN login, 1 on staging, and 3 waiting to launch." Column heads `home.register.col_*`. Rows in `showcase.work` order: `title`, `domain`, headline (`meta.headline` index into `metrics`, or `"result"` → `glance.result` as text), `StatusMark`, formatted `dates`. Foot: `home.flagship.view_all` → `/work` and `home.register.note`.
- Preview: default `showcase.homePreview` = `daily-taqwa`; "On screen" label sentence `{title}, {domain}. {headline}.` + status + host. Private systems show `PrivateCover md`.
- Layout: list cols 1–7 (ink top rule, rows ≥ 76 px), pane cols 8–12 sticky `top: calc(var(--header-h) + 1.75rem)`, 14 px inner padding so the marks sit in the gutter. 1024: same, pane narrower. < 1024: no pane; rows become thumb (96 px, 16:9) + title/domain + number + status/built; every row is a link.
- Motion: `register` on the default plate (once per tab), `swap`, `tick` (active rule), `morph` from the visible plate to the case hero.

**H3 Career record** (`CareerRecord`)
- Content: h2 `home.career.title` with `{year}` = earliest `profile.experience[].start` year (2021); link `home.career.link` → `/cv`; four rows from `profile.experience`; education line `cv.education` re-formatted (`profile.education`).
- Layout: §5.6. Motion: none.

**H4 Binding strip** (`BindingStrip`): 48 px, hairlines top/bottom, folio at 7%. `role="presentation"`. Motion: none.

**H5 Lab map** (`LabMap`)
- Content: h2 `home.lab.map_title` with `{count}` = lab total (47); deck `home.lab.subtitle`; rows in order workflow, data, tool, explainer, game: label `work.shape_*`, desc `home.lab.shape_desc_*` (NEW), count (lab projects with that `problemShape`: 1, 5, 9, 30, 2), up to 4 example titles (order: rank in `showcase.selected`, then newest `source.generated`, then title), "Plus {n} of the government systems above" when government systems share the shape (workflow 7, data 3), "All {n}" → `/lab?type=<shape>` when count > 4. Foot: `home.lab.map_foot` + `home.lab.view_all` → `/lab`.
- Government titles never appear here (no system twice on home).
- Motion: none (hover underline only).

**H6 Back cover** (`BackCover variant="home"`): `home.cta.title`, `home.cta.subtitle`, reply line, channels, colophon (`home.process.note` + `footer.colophon_facts` with `{count}` = all projects, `{date}` = newest `source.generated` formatted long in the locale).

Removed from home: stats row, collage, flagship row/minis, lab tabs, How I work, What I build with, CTA card, 192 px gap.

Heights: 3,915 px (EN) / 4,040 px (ID) at 1440; 6,153 / 6,358 px at 390. Budget ≤ 5,000 px desktop.

### 6.2 Government systems `/[locale]/work/` (mock `work.html`)

- Masthead: h1 `work.title` (cols 1–6); deck `work.subtitle` with `{count}` (cols 7–12); summary line = the same computed sentence as home.
- `WorkIndex`: §5.8. Default active row = `showcase.work[0]`. Hint under the list `work.dossier_hint` (desktop only).
- Band link: h2 `work.lab_link_title`, `work.lab_subtitle` with count, secondary `work.lab_link` → `/lab`.
- Back cover compact (`case_study.cta_title` / `cta_body`).
- 390: list rows with thumbs only; 768: same at 2 lines per row; 1024+: list + dossier.
- Motion: `swap`, `tick`, `morph`. Measured 2,027 px at 1440 (today 5,902).

### 6.3 Lab `/[locale]/lab/` (mock `lab.html`)

- Masthead: h1 `home.lab.title` (cols 1–6), deck `work.lab_subtitle` (cols 7–12); topic links with counts from `taxonomy.topics` (anchors `#<key>`; underlined, count in `text-subtle`).
- Start here: head "Start here" / `lab.start_note`; 3 `LabCard`s from `showcase.selected` filtered to lab, ranks 1–3 (ClimateWatch, Falak, Nusantara Languages), 3 columns ≥ 900, 1 column below.
- Toolbar: §5.10.
- Shelves (`TopicShelf`, one per topic in taxonomy order): h2 topic label + "{n} projects" (`lab.topic_count`), blurb (`taxonomy.blurb`), 4 cards (selected rank, then newest; Start-here items skipped), "Show all {n}" (secondary button, expands in place, writes `?topic=`), "Also in this topic: {a}, {b}, {c} and {n} more" (`lab.also_in_topic`).
- List view (search active or `view=list`): rows with `thumb-sm` 96 × 54, title + one-line tagline, topic, type, month, exception; < 768 no table.
- Band link: `lab.gov_link_title` + first sentence of `work.subtitle` + secondary `home.hero.cta_work` → `/work`.
- 390: one column, cards become thumb rows; 768: 2 columns; 1440: 4 columns.
- Motion: `reflow` (topic/type/sort/view/Show all), `develop` (shelf plates below the fold, once), `mark` hover. Acceptance: ≤ 30 RSC fetches for a full scroll (HoverPrefetchLink).

### 6.4 Case study, public `/[locale]/work/[slug]/` (mock `case.html`, Daily Taqwa)

1. **Crumb**: ← + `TrackMark` + track name (`case_study.crumb_gov` / `crumb_lab`); right: `case_study.position_gov` "System {i} of {n}" (or `position_lab` "Project {i} of {n}").
2. **Title** h1 `title` (`text-display`), **standfirst** `tagline`.
3. **FactRow** (§5.11). Daily Taqwa: Status "In production" + "Login required"; Primary users `glance.for`; My role "Fullstack developer"; Built "Apr – Jun 2026"; action "Staff sign-in" + "dailytaqwa.kotacerdas.id, OIKN login". No GitHub button until the owner marks `thdoikn/daily-taqwa` public.
4. **Hero plate**: `Plate variant="hero"` full container width, native ratio, `FolioMarks register` (direct load only; skipped after a morph), `shot-<slug>`, `fetchPriority="high"`. Caption `screens[hero].caption` + host right. < 640: edge to edge, marks hidden.
5. **GlanceBand**.
6. **Reading**: chapters from MDX `##` (VOICE.md names). Chapter h2 hangs in cols 1–3, sticky `top: calc(var(--header-h) + 3.75rem)`; prose cols 4–10 at 40rem. "What I built" opens with `DecisionIndex`; after each `###` decision come the figures whose `screens[].decision` equals its 1-based index (`DetailFigure` when `detail` is set, else `Plate hero` cols 4–12 with caption in the aside). Remaining screens → `ScreenshotGallery` "More screens".
7. **Under the hood**: `<details>` closed, ink top rule, summary h2 + `under_the_hood_hint` + "+"; body Hanken 16, 2 columns ≥ 1024; opens for `#under-the-hood` and print.
8. **NextCard** + prev/all row.
9. **Back cover compact**.
10. **RunningHead**.
- Responsive: 1440 facts 5 columns; 1024 facts 4 + actions row; 768 hanging heads stack above prose; 390 facts 2 × 2, plate edge to edge.
- Motion: `register` (hero, direct load), `develop` (figures, next plate), `disclose`, `running-head`, `progress`, `mark` (next card), `morph` in and out.
- Daily Taqwa copy: keep it factual: "attendance for ~2,000 OIKN employees at Masjid Negara IKN". Its current `en.mdx` problem section says OIKN wanted "to know whether they did" pray; flag to the owner (§12) — reword in the intake phase, not in a component.
- Print: hide `[data-site-chrome]`, running head, gallery buttons; keep h1 + standfirst on page 1; flatten band to white; expand the hood; print captions; final block with email, WhatsApp, canonical URL.

### 6.5 Case study, private (Montara, Edutara, future)

Same template, with: Status "Private, awaiting launch" (from `statusNote`); no live/GitHub buttons; action "Ask for a walkthrough"; hero slot = `PrivateCover lg` (16:9, full width, carries `shot-<slug>`); line `case_study.private_line` under it; optional `surfaces[]` as a ruled list "Inside the system" (`case_study.inside_system`) with a lock glyph per row; no figures, no gallery; OG image = `/og/<slug>.png` drawn from the same data.

### 6.6 About `/[locale]/about/`

- Masthead: h1 `profile.name` (`text-display`), lead `about.intro`; portrait 4:5 (420 × 525) cols 8–12 with caption `about.portrait_caption` (NEW).
- Body cols 1–7: h2 `about.h_oikn` → `bio_1`, `bio_2`, then the ten systems as a ruled 2-column list (title + `StatusMark`, `HoverPrefetchLink`); h2 `about.h_before` → `CareerRecord`; h2 `about.h_after_hours` → `bio_3` + lab count + topic links; h2 `home.process.title` → `bio_4`; h2 `about.stack_title` → `StackUsageList` (canonical names, counts).
- Sticky fact sheet cols 9–12 (`top: 96px`, a `sheet` with border): Role `about.role_value`, Directorate, Based in (`profile.location` + WITA), Languages, Education, Availability, then **View CV** (primary) and Email (secondary).
- Walasuji heritage figure only if confirmed (§4.4). Motion: none.

### 6.7 Contact `/[locale]/contact/`

- h1 `contact.subtitle`; availability line; reply line `contact.reply_line` with `LocalTime` (fixes "WIB, UTC+7" in `contact.body`, which is rewritten to `contact.body_v2`).
- Channels as large ruled rows (BackCover channel styling on paper: `text-ink`, `border-line`), ordered EN Email → WhatsApp → LinkedIn → CV; ID WhatsApp → Email → LinkedIn → CV.
  - Email: address (`mailto:` + `contact.email_subject`), Copy, templates `contact.tpl_role` / `contact.tpl_project` as `mailto:?subject=&body=` links (44 px).
  - WhatsApp: number (nowrap), templates via `wa.me/<n>?text=`. The page's filled button: EN "Email me" (`contact.email_me`), ID "Chat di WhatsApp" (`contact.whatsapp_cta` without ↗).
  - LinkedIn, CV (View / PDF) as quiet rows.
- `contact.note_role`, `contact.note_project` (split of `contact.note`). No form. Motion: copy label swap only.

### 6.8 CV `/[locale]/cv/`

- Screen: a `sheet` (white, line border) `max-w-[48rem]` on paper. Header: name (`text-display`), `cv.headline_v2` "Fullstack developer at Otorita IKN", location + WITA; contact row (email, WhatsApp, LinkedIn, GitHub) 44 px on mobile. Sections in a 9rem label rail (Hanken 600 14): Summary (`cv.summary`, counts computed), Experience (Otorita IKN with the ten systems as a 2-column list title + domain + status; then Kubikasi, Platon, PLN with points), Selected lab work (6 from `showcase.selected` lab), Skills (by `stack.json` category), Education, Languages. Dates right-aligned tabular Hanken 14. Actions: "Download CV (PDF)" (`cv.download`, primary) + "Print" (secondary).
- Print: `@page { size: A4; margin: 14mm 16mm }`, 10 pt, black on white, folio strip at 10% ink in the header, no `break-inside: avoid` on sections, two pages, `cv.generated_note` at the foot. The PDF is printed from the built page by a documented **local** step (`npm run cv:pdf`, uses the developer's installed Chrome; not in CI).

### 6.9 404 (`app/global-not-found.tsx` → `out/404.html`)

96 px band of `pattern-folio-reg` at 6% ink; 56 px `BrandMark` whose brackets `register` once; bilingual h1 `notfound.title` EN + ID (order and `lang` set by a 6-line inline script reading `location.pathname.startsWith('/id/')`); "Did you mean {title}?" from an inlined slug→title map (Levenshtein ≤ 3); links Home, Work, Lab, CV, Contact; "Search the lab for '{q}'". `noindex`. Uses literal strings (no next-intl in global-not-found).

### 6.10 Header (all pages)

64 px, `sticky top-0 z-50 bg-paper`, `::after` hairline that fades in over the first 96 px of scroll (`condense`). Brand: `BrandMark` 28 px + "AFM Studio" Newsreader 19 px weight 450. Nav (Hanken 500 15, 44 px targets): Work, Lab, About, CV, Contact; active = 2 px ink underline; compare paths with trailing slash stripped; case studies mark Work or Lab from `track`. Search button (icon + "Search" + `kbd` ⌘K/Ctrl K on `pointer: fine`; label and kbd hide < 1100). EN / ID links (current ink + 2 px underline; others `text-subtle`). No filled button. < 900: brand, search icon 44 × 44, menu icon 44 × 44.

### 6.11 Mobile menu (< 900 px)

Full sheet `fixed inset-x-0 bottom-0 top-(--header-h) bg-paper`. Nav items Newsreader 30 px, 56 px rows, current with a 2 px ink rule on the left. After a hairline: full-width **View CV** (primary), "Email" (secondary), "Chat on WhatsApp" (secondary), two-segment "English | Bahasa Indonesia" (each ≥ 44 px), availability line at the bottom. Focus trap, Esc, inert page, scroll lock (existing plumbing). Motion: `sheet` (enter only).

### 6.12 ⌘K palette

Native `<dialog class="pop">`, `bg-sheet border border-line rounded-[4px]`, 640 px wide at 12vh; backdrop `color-mix(in srgb, var(--color-paper) 80%, transparent)`, no blur. Index fetched from `/[locale]/search-index.json` (force-static route handler, built from `toCardDTO` + pages) on first open; a "Loading" row for ≤ 1 frame. Input placeholder `palette.placeholder_v2` "Search {count} projects". Empty state order: Quick actions (View CV, Copy email, Chat on WhatsApp, Switch to {language}), Government systems (all, with `StatusMark`), Lab picks (6 from `showcase.selected`), Pages ("Home"/"Beranda"). Rows: 28 px icon or monogram, title with `<mark>` underline (no background colour), tagline one line, right: `TrackMark` + "Work"/"Lab" + year. No results: `palette.no_results_v2` + "Browse the lab", over a 48 px folio strip at 6%. Phones: full screen + 44 px "Close". Motion: `pop`; opened by keyboard = instant.

### 6.13 Footer

The back cover is the footer everywhere: `variant="home"` on home, `compact` elsewhere (case studies use `case_study.cta_title`). The old three-column footer and its `mt-24` gap go.

---

## 7. Motion

### 7.1 Global rules

1. CSS + React `<ViewTransition>` only. No animation library, no smooth-scroll library.
2. Base styles are the final state; keyframes have only a `from`. With motion off, JS off or no support, the page is complete.
3. The h1, the LCP image and every button are opaque in the first frame (measured `opacity: 1` at 60 ms in `tools/swap-check.cjs`).
4. One on-load moment per page at most: `register` (home preview plate; case hero on direct load; 404 mark). Once per tab session (`IntroGate`).
5. Never: count-ups, animated data (career bars, metrics), scroll-scrubbed text, parallax, staggered section fade-ups, custom cursor, animated pattern, hover loops, auto-rotating media, image zoom, filters on screenshots, route-wide crossfades.
6. Arrows only on "Read the case study"-style primary text links and the next card (→) and the back/previous link (←). Rows, tiles, buttons and the lab map have none.
7. Keyboard-initiated actions (⌘K, Esc) are instant.

### 7.2 CSS (lift into `app/globals.css`; based on `wf1/motion/motion.css`)

```css
@keyframes register { from { opacity: 0; translate: var(--rx) var(--ry); } }
@keyframes develop  { from { opacity: 0; scale: 1.025; } }
@keyframes settle-sm { from { opacity: 0; translate: 0 4px; } }
@keyframes fade-in  { from { opacity: 0; } }
@keyframes fade-out { to { opacity: 0; } }
@keyframes grow-x   { from { transform: scaleX(0); } to { transform: scaleX(1); } }

/* register: the four folio marks settle onto the plate (once per tab) */
.fm-tl { --rx: -0.625rem; --ry: -0.625rem; } .fm-tr { --rx: 0.625rem; --ry: -0.625rem; }
.fm-bl { --rx: -0.625rem; --ry: 0.625rem; }  .fm-br { --rx: 0.625rem; --ry: 0.625rem; }
@media (prefers-reduced-motion: no-preference) {
  html:not([data-intro="seen"]) .fm-register { animation: register var(--dur-register) var(--ease-enter) both 140ms; }
  html:not([data-intro="seen"]) .fm-register.fm-tr { animation-delay: 190ms; }
  html:not([data-intro="seen"]) .fm-register.fm-br { animation-delay: 240ms; }
  html:not([data-intro="seen"]) .fm-register.fm-bl { animation-delay: 290ms; }
}

/* mark: hover/focus on cards — brackets fade in and step 4px inward */
.fm-hover { opacity: 0; translate: calc(var(--rx) * 0.4) calc(var(--ry) * 0.4);
  transition: opacity var(--dur-hover) var(--ease-standard), translate var(--dur-hover) var(--ease-standard); }
.group:hover .fm-hover, .group:focus-within .fm-hover { opacity: 1; translate: 0 0; }

/* swap: the incoming preview layer only */
.preview__layer { transition: opacity var(--dur-swap) var(--ease-standard); }
.preview__layer.is-entering { opacity: 0; }

/* tick: active register/list row */
.row-tick::before { transform: scaleY(0); transition: transform var(--dur-state) var(--ease-standard); }
.row-tick[data-active]::before { transform: scaleY(1); }

/* develop: below-the-fold screenshots (Reveal arms them) */
@media (prefers-reduced-motion: no-preference) {
  [data-reveal="armed"] > img, [data-reveal="armed"] > .cover { opacity: 0; scale: 1.025; }
  [data-reveal="shown"] > img, [data-reveal="shown"] > .cover {
    transition: opacity var(--dur-develop) var(--ease-enter), scale var(--dur-develop) var(--ease-enter); }
}

/* condense: header hairline */
@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    .site-header::after { animation: fade-in linear both; animation-timeline: scroll(root block); animation-range: 0px 96px; }
  }
}

/* progress: running-head rule */
.running .progress { transform-origin: 0 50%; transform: scaleX(0); }
@supports (animation-timeline: scroll()) { .running .progress { animation: grow-x linear both; animation-timeline: scroll(root block); } }
@supports not (animation-timeline: scroll()) { .running .progress { display: none; } }

/* running-head */
.running { translate: 0 -110%; visibility: hidden; transition: translate 240ms var(--ease-standard), visibility 0s linear 240ms; }
.running[data-on] { translate: 0 0; visibility: visible; transition: translate 240ms var(--ease-standard), visibility 0s; }

/* morph (React <ViewTransition name="shot-<slug>" share="morph" default="none">) */
::view-transition { pointer-events: none; }
::view-transition-old(root) { animation: var(--dur-exit) var(--ease-exit) both fade-out; }
::view-transition-group(.morph) { animation-duration: var(--dur-morph); animation-timing-function: var(--ease-standard); }
::view-transition-old(.morph), ::view-transition-new(.morph) { height: 100%; object-fit: cover; object-position: top; }

/* reflow (/lab) */
::view-transition-group(.reflow-move) { animation-duration: var(--dur-move); animation-timing-function: var(--ease-standard); }
::view-transition-old(.reflow-out) { animation: var(--dur-exit) var(--ease-exit) both fade-out; }
::view-transition-new(.reflow-in)  { animation: var(--dur-state) var(--ease-enter) 80ms both fade-in; }

/* pop: dialogs (geometry pinned in both states) */
.pop { position: fixed; inset: 12vh 0 auto 0; margin-inline: auto; opacity: 1; scale: 1;
  transition: opacity var(--dur-state) var(--ease-enter), scale var(--dur-state) var(--ease-enter),
              display var(--dur-state) allow-discrete, overlay var(--dur-state) allow-discrete; }
.pop:not([open]) { opacity: 0; scale: 0.98; pointer-events: none; transition-duration: var(--dur-exit); transition-timing-function: var(--ease-exit); }
@starting-style { .pop[open] { opacity: 0; scale: 0.98; } }
.pop::backdrop { background-color: color-mix(in srgb, var(--color-paper) 0%, transparent);
  transition: background-color var(--dur-move) var(--ease-standard), display var(--dur-move) allow-discrete, overlay var(--dur-move) allow-discrete; }
.pop[open]::backdrop { background-color: color-mix(in srgb, var(--color-paper) 80%, transparent); }
@starting-style { .pop[open]::backdrop { background-color: color-mix(in srgb, var(--color-paper) 0%, transparent); } }

/* sheet: mobile menu enters only */
#mobile-nav { transition: opacity var(--dur-move) var(--ease-enter), translate var(--dur-move) var(--ease-enter); }
@starting-style { #mobile-nav { opacity: 0; translate: 0 -8px; } }

/* disclose: Under the hood */
@media (prefers-reduced-motion: no-preference) { details[open] > .disclose-body { animation: settle-sm var(--dur-state) var(--ease-enter); } }

/* hover / press / arrow */
.arrow, .arrow-back { display: inline-block; transition: translate var(--dur-hover) var(--ease-standard); }
.group:hover .arrow, .group:focus-visible .arrow { translate: 3px 0; }
.group:hover .arrow-back, .group:focus-visible .arrow-back { translate: -3px 0; }
.btn:active { translate: 0 1px; transition: translate var(--dur-press) var(--ease-standard); }

/* reduced motion: final state at first paint */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-delay: 0ms !important;
    animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; transition-delay: 0ms !important; scroll-behavior: auto !important; }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
  .fm-hover { translate: 0 0; }     /* marks appear in place, no step */
}
@media print {
  [data-reveal], [data-reveal] > * { animation: none !important; transition: none !important; opacity: 1 !important; scale: none !important; }
  .running { display: none !important; }
}
```

### 7.3 Swap (home preview, /work dossier) — exact behaviour

Implemented once in `lib/use-swap.ts` (client), used by `PreviewPane` and `WorkIndex`:
1. Active only when `matchMedia('(min-width: 1024px)').matches`.
2. `pointerenter` on a row starts an **80 ms** timer; `pointerleave` cancels it. `focusin` swaps at once.
3. Swap: unhide the target layer with `is-entering` (opacity 0), set its image `loading="eager"`, `await img.decode()` (errors ignored); if another swap started meanwhile, re-hide and stop.
4. Move `view-transition-name` from the old layer's plate to the new one (exactly one `shot-<slug>` on the page at any moment; names are assigned after mount, never server-rendered twice).
5. Next frame: remove `is-entering` (120 ms fade of the new layer only; the old layer stays opaque underneath). After 140 ms (0 under reduced motion) hide the old layer.
6. Set `data-active` on the row (tick). Caption text swaps with the layer (no text animation). No scale, no timers that loop.

Verified in the mock with motion on: at 60 ms after hover the old layer is still shown; at 500 ms only the new one; focus swaps; one `shot-` name on the page.

### 7.4 View-transition names

| Page | Element carrying `shot-<slug>` |
| --- | --- |
| Home ≥ 1024 | The visible preview-plate layer only |
| Home < 1024 | The register row thumbnail (assigned after mount via `matchMedia`) |
| /work ≥ 1024 | The visible dossier plate; < 1024 the row thumbnail |
| /lab | Each card plate (Start-here items are excluded from shelves, so names are unique) |
| Case study | Hero plate (or private cover) = `shot-<slug>`; next card plate = `shot-<next>` |

`<html data-scroll-behavior="smooth">` is required for the morph (P0 fix).

---

## 8. IA and routes

| Route | Status | Notes |
| --- | --- | --- |
| `/` (`public/index.html`) | kept | meta refresh to `/en/` |
| `/[locale]/` | changed | §6.1 |
| `/[locale]/work/` | changed | §6.2 |
| `/[locale]/work/[slug]/` | kept URL, new template | **every existing slug keeps working, both tracks**; prev/next within the track in `showcase.work` / lab default order; `_placeholder` no longer generated |
| `/[locale]/lab/` | changed | §6.3 |
| `/[locale]/about/`, `/contact/`, `/cv/` | changed | §6.6–6.8 |
| `/[locale]/search-index.json` | **new** | `export const dynamic = 'force-static'`; `generateStaticParams` over locales |
| `/og/[file]` | **new** | `app/og/[file]/route.tsx`, `next/og` `ImageResponse` → **PNG only**; inputs PNG/JPEG data URLs only (never WebP); force-static; files `home-en.png`, `home-id.png`, `<slug>.png` |
| `404.html` | **new** | `experimental.globalNotFound` + `app/global-not-found.tsx` |
| `/[locale]/stack/[tech]/` | deferred (recommended later) | chips link to `/[locale]/lab?q=<tech>` until then |
| `/llms.txt` | optional | build-time from manifests |

No redirects, rewrites, headers, server actions, cookies, ISR, `'use cache'` or PPR (static export). No `app/page.tsx`.

Titles: home `meta.home_title`; pages "{Page}, Andi Fathul Mukminin"; case studies "{title}, a case study by Andi Fathul Mukminin" (`meta.case_title`).

---

## 9. Content model v2 (summary)

Based on `wf1/results/audit-content-model.json`, adjusted to DECISIONS.

### 9.1 `meta.json` v2 (new or changed fields)

| Field | Type | Default / adapter source (v1 → v2 in `normalizeManifest()`) |
| --- | --- | --- |
| `manifest` | `2` | absent = v1 |
| `track` | `'government' \| 'lab'` | `categoryTags` includes "Government"; wa-scrum-bot = `lab` (owner default) |
| `release` | `'live' \| 'registration' \| 'internal' \| 'staging' \| 'unreleased' \| 'private'` | `status: private` → private; `liveIsStaging` → staging; `liveUrl` + `access: internal` → internal; `liveUrl` + `access: registration` → registration; other `liveUrl` → live; no URL → unreleased. **Override**: dashboard-sakti `unreleased`; wa-scrum-bot `internal` |
| `statusNote` | `{en, id}` optional | Dashboard SAKTI "Awaiting Ministry credentials" / "Menunggu kredensial Kemenkeu"; Montara "Private, awaiting launch" / "Privat, menunggu peluncuran"; Edutara "Private, switch-over pending" / "Privat, peralihan tertunda"; Quranlytics, Sanad "Not online yet, source open" / "Belum online, kode terbuka"; wa-scrum-bot "Team tool, no public link" / "Alat tim, tanpa tautan publik" |
| `domain` | `{en, id}` ≤ 4 words | Government only; drafts in `tools/build.cjs` `EXTRA` |
| `problem` | `{en, id}` ≤ 24 words | Government only; drafts in `EXTRA` |
| `headline` | integer index or `"result"` | 0; ekiosk 1, emonev 2, jdih 1, aksara `"result"` |
| `outcome` | integer index or `"result"` | = `headline`; lantara 1, emonev 0 |
| `dates` | `{start:'YYYY-MM', end:'YYYY-MM'\|'ongoing', launched?:'YYYY-MM-DD'}` | parsed from `timeframe` |
| `role` / `id.role` | string | `id.role` NEW ("Fullstack developer" stays in both today) |
| `topics` | keys from `taxonomy.json`, ≤ 2 | lab only; mapping in `tools/build.cjs` `TOPICS` |
| `repos` | `[{url, label?:{en,id}, public:boolean}]` | from `githubUrl` (string or array), `public: false` until the owner confirms |
| `liveUrl`, `stagingUrl` | url \| null | lantara's URL moves to `stagingUrl` |
| `media` | `{hero, focus?, privacyReviewed?, screens:[{file, W, H, device, caption{en,id}, alt?{en,id}, decision?, preview?{x,y,w}, detail?{x,y,w,h}, data?:'real'\|'demo'\|'blurred'}]}` | from `heroImage` + `screenshots/` (captions from filenames until written) |
| `surfaces` | `[{name{en,id}, what{en,id}}]` | private only, optional |

Removed after migration: `order`, `featured`, `heroImage`, `status`, `liveIsStaging`, `githubUrl`, `timeframe`.

`statusOf(p, locale)` in `lib/project.ts` returns `{ key: Release, bucket: 'live'|'registration'|'internal'|'staging'|'waiting', glyph, label }`; label = `statusNote[locale]` when present, else `status.<key>` message. `getPortfolioStats()` counts `live + registration` as live (47 today: 44 lab + aksara, jdih, jejak-penanaman).

### 9.2 Site files

- `content/showcase.json`: `{ "work": ["daily-taqwa","aksara","lantara","ekiosk","emonev","jdih","jejak-penanaman","dashboard-sakti","montara","edutara"], "homePreview": "daily-taqwa", "selected": ["climate-watch","falak-visualizer","nusantara-languages","aksara","jdih","lantara","scimotion","doserx","anatomi-rupiah","quranlytics","gempa-watch","zero-shadow-day","pola-hujan","cubiq"] }`. Daily Taqwa is first so the strongest people number opens the register; the owner reorders freely.
- `content/profile.json`: name, location `{en,id}`, timezone `Asia/Makassar`, availability `{en,id}`, experience `[{org, role{en,id}, place{en,id}, start, end, points{en,id}[]}]`, education, languages, contact.
- `content/taxonomy.json`: five topics `{key, en, id, blurb{en,id}}` (keys `indonesia-in-data`, `how-software-works`, `money-work-daily-life`, `culture-faith-language`, `science-and-play`; all five blurbs drafted in `tools/build.cjs`) + `shapeDesc{workflow,data,tool,explainer,game}{en,id}` for the home lab map.
- `content/stack.json`: canonical names + aliases.
- `scripts/check-content.mjs` in `prebuild` (plain Node, no sharp): schema, `release`/URL agreement, repo labels, files exist, EN/ID captions, decision indexes, `privacyReviewed` (warning first pass), showcase slugs, canonical stack names.

### 9.3 Media sizes (generated locally by `npm run media -- <slug>`, committed; budgets in `scripts/check-assets.mjs`)

| File | Size | Budget | Used by |
| --- | --- | --- | --- |
| `screens/<name>.webp` | ≤ 1600 wide | ≤ 180 KB | Case hero, figures, exhibit CSS crop |
| `screens/<name>.thumb.webp` (`thumb`) | 800 × 450 | ≤ 48 KB | Lab cards, next card |
| `thumb-lg.webp` | 960 × 540 | ≤ 60 KB | Exhibit plate when no `preview` crop |
| `thumb-sm.webp` | 240 × 135 | ≤ 12 KB | Register/list rows < 1024, ⌘K, list view |
| `icon.webp` | 128 × 128 | ≤ 12 KB | Product's own mark only; else monogram |
| OG | `/og/<file>.png` 1200 × 630 via `next/og` | — | share images; never `og.jpg` |

`npm run media` uses sharp from Next's optional dependency or `cwebp` on the developer machine. Never in `prebuild` or CI.

### 9.4 Privacy gate

- Delete (default) `daily-taqwa/screenshots/2_Peringkat.webp`, `7_Admin Log Absensi.webp`, `8_Admin Pengguna.webp` and every `wa-scrum-bot` screenshot and hero (wa-scrum-bot gets a monogram).
- Review: `dashboard-sakti/screenshots/5_Log Aktivitas.webp` (colleague's name), `dashboard-sakti/hero.webp` (owner's email), `daily-taqwa/4_Pengaturan` and `3_Profil`, `aksara/11_Portal Verifikator`.
- `media.privacyReviewed` set by the owner only; `check-content` warns, then fails, for government or non-public projects with screens and no date.
- Purging git history: owner's call (default: no).

---

## 10. Accessibility rules (binding)

- Focus: `outline: 2px solid ink; outline-offset: 3px` on everything; rows use an inset outline (`-2px`) via `:focus-within`; inputs get it on their wrapper (`.field:focus-within`). Never `outline: none` without that replacement.
- Targets ≥ 44 × 44: buttons, copy buttons, footer links, locale links, "All n", "Show all", chips under `pointer: coarse`.
- The preview pane and hidden dossiers are `aria-hidden`; every fact they show is also in the row or on the case study.
- Status is never colour alone (glyph + word). Track markers always sit next to the track name.
- Private covers have `role="img"` and an `aria-label` that reads the same text.
- Reduced motion: final state at first paint (§7.2).

---

## 11. NEW strings (EN and ID, per VOICE.md)

No ICU `spellout`. Numbers are plain digits. Curly quotes written in source.

| Key | EN | ID |
| --- | --- | --- |
| `meta.home_title` | Andi Fathul Mukminin, fullstack developer at Otorita IKN | Andi Fathul Mukminin, fullstack developer di Otorita IKN |
| `meta.case_title` | {title}, a case study by Andi Fathul Mukminin | {title}, studi kasus oleh Andi Fathul Mukminin |
| `profile.location` | Nusantara, East Kalimantan | Nusantara, Kalimantan Timur |
| `home.hero.local_time` | WITA, UTC+8, {time} local time | WITA, UTC+8, {time} waktu setempat |
| `home.hero.cta_cv_view` | View CV | Lihat CV |
| `home.register.title` | Government systems for Otorita IKN | Sistem pemerintahan untuk Otorita IKN |
| `home.register.col_system` / `col_number` / `col_status` | System / What users notice / Status | Sistem / Yang dirasakan pengguna / Status |
| `home.register.total` | {count} systems: | {count} sistem: |
| `home.register.part_live` | {n} live | {n} live |
| `home.register.part_registration` | {n} with open registration | {n} dengan pendaftaran terbuka |
| `home.register.part_internal` | {n} behind the OIKN login | {n} di balik login OIKN |
| `home.register.part_staging` | {n} on staging | {n} di staging |
| `home.register.part_waiting` | {n} waiting to launch | {n} menunggu peluncuran |
| `home.register.note` | Every number comes from the system’s own case study. | Setiap angka berasal dari studi kasus sistemnya sendiri. |
| `home.register.on_screen` | On screen | Di layar |
| `home.career.title` | Shipping software to production since {year} | Merilis perangkat lunak ke produksi sejak {year} |
| `home.career.link` | The full CV | CV lengkap |
| `home.career.col_org` / `col_role` / `col_years` | Organisation / Role / Years | Organisasi / Peran / Tahun |
| `home.lab.map_title` | {count} lab projects, by the problem they solve | {count} proyek lab, menurut masalah yang diselesaikan |
| `home.lab.shape_desc_workflow` | Tools that move a task between people and keep the record. | Alat yang memindahkan tugas antarorang dan menyimpan catatannya. |
| `home.lab.shape_desc_data` | Public data turned into maps and charts anyone can check. | Data publik yang diolah menjadi peta dan grafik yang bisa diperiksa siapa saja. |
| `home.lab.shape_desc_tool` | Calculators and converters for everyday questions: dates, doses, mortgages, numbers in words. | Kalkulator dan pengonversi untuk pertanyaan sehari-hari: tanggal, dosis obat, KPR, angka jadi kata. |
| `home.lab.shape_desc_explainer` | Interactive walk-throughs of how something works, from Git to rainfall. | Penjelasan interaktif tentang cara kerja sesuatu, dari Git sampai curah hujan. |
| `home.lab.shape_desc_game` | Games you can play in the browser. | Game yang bisa dimainkan di browser. |
| `home.lab.map_also` | Plus {n} of the government systems above | Ditambah {n} sistem pemerintahan di atas |
| `home.lab.map_all` | All {n} | Semua {n} |
| `home.lab.map_foot` | Search all of them by name, topic or stack in the lab. | Cari semuanya berdasarkan nama, topik, atau stack di lab. |
| `status.live` / `registration` / `internal` / `staging` | Live / Open registration / Login required / Staging | Live / Pendaftaran terbuka / Perlu login / Staging |
| `work.dossier_hint` | Point at a system, or tab through the list, to see its dossier. Each name opens the full case study. | Arahkan ke sebuah sistem, atau tekan Tab di daftar, untuk melihat ringkasannya. Setiap nama membuka studi kasus lengkapnya. |
| `work.in_numbers` / `case_study.in_numbers` | In numbers | Dalam angka |
| `lab.start_here` / `lab.start_note` | Start here / Three to open first | Mulai dari sini / Tiga untuk dibuka lebih dulu |
| `lab.topic_count` | {count} projects | {count} proyek |
| `lab.show_all` | Show all {count} | Tampilkan semua {count} |
| `lab.also_in_topic` | Also in this topic: {list} | Juga di topik ini: {list} |
| `lab.and_more` | and {count} more | dan {count} lainnya |
| `lab.search_placeholder` | Search {count} projects by name, topic or stack | Cari {count} proyek berdasarkan nama, topik, atau stack |
| `lab.sort_newest` / `lab.sort_az` | Newest / A–Z | Terbaru / A–Z |
| `lab.view_shelves` | Shelves | Rak |
| `lab.filters` | Filters | Filter |
| `lab.gov_link_title` | Looking for the government systems? | Mencari sistem pemerintahan? |
| `topics.*` | Indonesia in data; How software works; Money, work and daily life; Culture, faith and language; Science and play | Indonesia dalam data; Cara kerja perangkat lunak; Uang, kerja, dan keseharian; Budaya, iman, dan bahasa; Sains dan permainan |
| `topics.*.blurb` | five blurbs in `tools/build.cjs` `TOPICS` | five blurbs in `TOPICS` |
| `case_study.crumb_gov` / `crumb_lab` | Government systems / Lab | Sistem pemerintahan / Lab |
| `case_study.position_gov` / `position_lab` | System {i} of {n} / Project {i} of {n} | Sistem {i} dari {n} / Proyek {i} dari {n} |
| `case_study.primary_users` | Primary users | Pengguna utama |
| `case_study.key_decisions` | Key decisions | Keputusan utama |
| `case_study.built_with` | Built with | Dibangun dengan |
| `case_study.staff_signin` | Staff sign-in | Masuk staf |
| `case_study.login_hint` | {host}, OIKN login | {host}, login OIKN |
| `case_study.walkthrough` | Ask for a walkthrough | Minta penjelasan langsung |
| `case_study.walkthrough_subject` | Walkthrough: {title} | Penjelasan sistem: {title} |
| `case_study.private_line` | The screens hold staff data, so this case study describes them instead. I can walk you through the system in an interview. | Layarnya memuat data pegawai, jadi studi kasus ini menjelaskannya dengan kata-kata. Saya bisa memandu Anda melihat sistemnya saat wawancara. |
| `case_study.inside_system` | Inside the system | Di dalam sistem |
| `case_study.next_in_track` | Next in government systems, {i} of {n} | Berikutnya di sistem pemerintahan, {i} dari {n} |
| `case_study.next_in_lab` | Next in the lab, {i} of {n} | Berikutnya di lab, {i} dari {n} |
| `case_study.previous` | Previous: {title} | Sebelumnya: {title} |
| `case_study.all_gov` | All {n} government systems | Semua {n} sistem pemerintahan |
| `case_study.contents` | Contents | Isi |
| `cover.label` | Internal system, Otorita IKN | Sistem internal, Otorita IKN |
| `cover.note` | Screens stay internal | Layar tetap internal |
| `contact.reply_line` | It’s {time} in Nusantara (WITA, UTC+8). I usually reply within one working day. | Sekarang pukul {time} di Nusantara (WITA, UTC+8). Saya biasanya membalas dalam satu hari kerja. |
| `contact.body_v2` (replaces WIB) | Email or WhatsApp is fastest. I’m in Nusantara (WITA, UTC+8) and usually reply within one working day. | Email atau WhatsApp paling cepat. Saya berada di Nusantara (WITA, UTC+8) dan biasanya membalas dalam satu hari kerja. |
| `contact.wa_aside` | Opens with a short message ready to send | Langsung terisi pesan singkat siap kirim |
| `contact.email_me` | Email me | Kirim email |
| `contact.tpl_role` / `tpl_project` | About a role / About a project | Soal posisi / Soal proyek |
| `contact.note_role` | For a role, a link to the job description is enough. | Untuk posisi, tautan ke deskripsi pekerjaannya sudah cukup. |
| `contact.note_project` | For a project, a few sentences about what you’re building and your timeline. | Untuk proyek, beberapa kalimat tentang apa yang dibangun dan tenggat waktunya. |
| `contact.cv_view` / `cv_pdf` | View the CV / PDF, 2 pages | Lihat CV / PDF, 2 halaman |
| `footer.colophon_title` | Colophon | Kolofon |
| `footer.colophon_facts` | Set in Newsreader and Hanken Grotesk. {count} projects, the newest added on {date}. Every number on this site is read from the project files at build time. | Huruf: Newsreader dan Hanken Grotesk. {count} proyek, yang terbaru ditambahkan pada {date}. Setiap angka di situs ini dibaca dari berkas proyek saat build. |
| `footer.back_top` | Back to top | Kembali ke atas |
| `about.portrait_caption` | Nusantara, East Kalimantan, WITA (UTC+8) | Nusantara, Kalimantan Timur, WITA (UTC+8) |
| `about.h_oikn` / `h_before` / `h_after_hours` | At Otorita IKN / Before / After hours | Di Otorita IKN / Sebelumnya / Di luar jam kerja |
| `cv.headline_v2` | Fullstack developer at Otorita IKN | Fullstack developer di Otorita IKN |
| `palette.placeholder_v2` | Search {count} projects | Cari {count} proyek |
| `palette.no_results_v2` | Nothing matches “{q}”. Try a topic (maps, permits, Quran) or a tool (Django, Leaflet). | Tidak ada yang cocok dengan “{q}”. Coba topik (peta, perizinan, Al-Qur’an) atau alat (Django, Leaflet). |
| `palette.browse_lab` | Browse the lab | Jelajahi lab |
| `palette.close` | Close | Tutup |
| `notfound.title` | This page isn’t here. | Halaman ini tidak ada. |
| `notfound.did_you_mean` | Did you mean {title}? | Mungkin maksud Anda {title}? |
| `notfound.search_lab` | Search the lab for “{q}” | Cari “{q}” di lab |
| Government `domain` × 10 | Knowledge library; Attendance at Masjid Negara; Permit engine; Kiosks and live bus tracking; Development monitoring; Legal documents; Tree-planting check-in; Budget data pipeline; Construction monitoring; Learning platform | Perpustakaan pengetahuan; Presensi di Masjid Negara; Mesin perizinan; Kios dan pelacakan bus live; Pemantauan pembangunan; Dokumen hukum; Absen penanaman pohon; Pipeline data anggaran; Pemantauan konstruksi; Platform pembelajaran |
| Government `problem` × 10 | `tools/build.cjs` `EXTRA[slug].problem.en` | `EXTRA[slug].problem.id` |

Add `home_register`, `status`, `lab_browser` (the `lab.*` keys) to `CLIENT_NAMESPACES` in `app/[locale]/layout.tsx` (client: `PreviewPane`, `LabBrowser`, `CommandPalette`).

---

## 12. Owner inputs and open decisions (defaults the plan uses)

| # | Decision | Default | How to switch |
| --- | --- | --- | --- |
| 1 | Palette | Kertas (light) | Replace colour lines with the Tinta block (§2.4) |
| 2 | Pattern signature | Folio marks | `content/site.json` `signature: "walasuji"` + supply the redrawn tile (§4.4) |
| 3 | Screenshot privacy | Remove daily-taqwa 2/7/8 and all wa-scrum-bot images; review sakti 5 and the four new finds | Replace with blurred versions and set `data: "blurred"` |
| 4 | wa-scrum-bot track | Lab, `internal`, no URL, monogram | Edit `track` / `release` |
| 5 | Purge removed images from git history | No | Owner runs a history rewrite on the deploy repo |
| 6 | Montara / Edutara visuals | Generated `PrivateCover` | Add demo-data screens with `data: "demo"` |
| 7 | Product icons | Monogram tiles for the 7 sharing the OIKN emblem | Supply 128 px marks |
| 8 | Register order / preview default | `showcase.work` with Daily Taqwa first; preview Daily Taqwa | Edit `showcase.json` |
| 9 | GitHub repo visibility (`thdoikn/*`) | All `public: false` → no GitHub buttons on government case studies | Set `public: true` per repo |
| 10 | Aksara headline | `"result"` (glance.result line) | Supply a reach/usage number, set `headline` to its index |
| 11 | Launch dates | None → "Built" | Add `dates.launched` → "Live since" |
| 12 | Portrait | Existing 941 px photo, scaled crop | Supply ≥ 1600 px original |
| 13 | WhatsApp number shown as text | Yes (it is already in the PDF) | Remove the number line, keep the button |
| 14 | Daily Taqwa problem framing | Keep facts; reword "to know whether they did" to attendance language in the next intake | Owner approves wording |
| 15 | NEW copy (domains, problems, blurbs, shape descriptions) | Ship as drafted (lint:voice clean) | Edit `content/*.json` |
| 16 | "Junior Policy Analyst" on About | Omitted from the fact sheet; stays in the CV meta | Owner confirms wording |
| 17 | Fonts | Newsreader opsz variable | Static 300 + 400 fallback if Lighthouse mobile < 90 |

---

## 13. Known risks

| Risk | Mitigation |
| --- | --- |
| Light-first contradicts today's CLAUDE.md, DESIGN.md, PRODUCT.md | Phase 0 rewrites all three and ships the alias block so every commit renders |
| Newsreader opsz file is 128.8 KiB on every route | Measured budget 162.7 KiB ≤ 165; phase-1 Lighthouse gate with the static fallback ready |
| Preview swap flicker or double exposure | 80 ms intent, decode before reveal, fade only the new layer, no scale (§7.3) |
| `contain: size` dossier could clip on very short viewports | It scrolls inside (`overflow:auto`); list height ≥ 640 px with 10 rows; if the list is filtered below 4 rows, set `min-height: 32rem` on the list |
| Daily Taqwa as first proof is login-only and reads as religious monitoring to some | Public-safe CSS crop (banner + prayer windows), factual framing, "Login required" stated; Aksara (public) is row 2 |
| Status labels disagree across pages | One `statusOf()`; summary computed from the same buckets as rows |
| Two morph sources with the same name | Names assigned after mount, one at a time (§7.4); `swap-check` asserts one `shot-` name |
| Viewport prefetch floods RSC on /lab and the lab map | `HoverPrefetchLink` everywhere in grids, rows and maps; acceptance ≤ 30 RSC fetches per /lab scroll |
| Detail and preview crops could expose personal data | Crops come from reviewed screens only; `privacyReviewed` gate |
| Newsreader lacks Greek/ḥ/ẓ | Source Serif 4 lazy fallback in the stack |
| Seal-red marker reads as error | 8 px square, always with the word; errors never use colour |
| Walasuji cultural sensitivity | Off by default; ≤ 3 placements; credited; prompt bans listed motifs |
| The mock uses Google Fonts CSS and cross-document view transitions | Production uses next/font and React `<ViewTransition>`; values are identical |

---

## 14. Mock notes and deviations

- Deviation 1 (DECISIONS §2 lists "default row = Daily Taqwa"): I also moved Daily Taqwa to **first** in `showcase.work` so the active row and the first row agree. Case "System 1 of 10" follows. Owner can reorder (§12 #8).
- Deviation 2: the home lab map counts **lab projects only** (47) and adds "Plus {n} of the government systems above" instead of ink's 57-across-both-tracks rows, because DECISIONS forbids a system appearing twice on home.
- Deviation 3: external-link ↗ glyphs are dropped everywhere (DECISIONS §4 allows arrows only on case-study links and next/prev); the host is shown as a hint line instead.
- Deviation 4: Newsreader italic is `preload: false` even on case studies (DECISIONS §1), so the case-study preload is the same 162.7 KiB as every route.
- Deviation 5: the /lab "View" segmented control uses a sunk fill + ink underline for the pressed state, not an ink fill, to keep one filled control per screen.
- The mock's `typo()` converts straight quotes it reads from today's files; production writes curly quotes in source.
- Mock-only: one HTML file per page and locale; links between mocks are relative; the running head is visible only after scrolling.
