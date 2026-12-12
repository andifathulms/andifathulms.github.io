# Synthesis decision record (lead designer, 2026-12-12)

Inputs: wf2/paper/spec.md, wf2/ink/spec.md, wf2/deep/spec.md, their mock/ and shots/, wf2/judges.json, wf1/results/*.json.

Scores: engineering ink 48 > paper 46 > deep 42 · art director paper 67 > deep 56 > ink 50 · recruiter deep 62 > paper 59 > ink 58.
Paper is first or second under every lens, so it is the base.

## 1. Base: "Kertas — the paper dossier" (paper/spec.md)
- Palette: Kertas tokens from paper/spec.md (paper #F3F3F0, sheet #FFFFFF, sunk #E7E8E4, band #16191C, ink #111416 as the only action colour, gov #8E2A3B, lab #0B6A61, live #4F6410, etc.).
  FIX (art director): sheet-on-paper is 1.11:1 and dissolves. Sheets get a 1px `line` border OR the paper darkens slightly; pick: keep #FFFFFF sheets AND give every sheet a 1px #D5D7D2 border (hairline, decorative), and on hover the border goes to `control`.
- Type: Newsreader (opsz, roman) display + headings + case-study prose; Hanken Grotesk 400/500/600 UI/body; IBM Plex Mono 400 for code only, preload false.
  FIX: Newsreader weight 300 only at >= 48px; 400 from 28-47px. Newsreader italic as a separate next/font instance, preload:false, case studies only.
  FIX (eng): next/font CSS variables are named --nf-serif, --nf-sans, --nf-mono and mapped in @theme to --font-heading / --font-sans / --font-mono. html { font-synthesis: none }.
  FIX (eng/recruiter): measure the preload. Budget <= 165 KiB on home. If Lighthouse mobile perf < 90 in phase 1, fall back to Newsreader wght-only (no opsz axis) for display.
  Graft (art director): Source Serif 4 as a lazy fallback face (preload:false, latin-ext + greek subsets) after Newsreader for Greek/ḥ/ẓ glyphs in prose.
- Print language: crop/folio marks from the logo around plates, ink back cover (footer band), colophon. Plates (screenshot frames) are SQUARE-cornered (0-2px radius) wherever crop marks appear (art-director must-fix on ink).

## 2. Structure grafted from "deep" (Register) — the recruiter's winner
- Home first screen = deep's: name as the H1 at letterhead/display scale (Newsreader 300, clamp up to ~88px), positioning line under it as a standfirst ("I build government systems for Indonesia's new capital."), one short sub, View CV (primary, ink fill) + Contact (secondary), availability line with live dot, then IMMEDIATELY the government register: all 10 systems as ruled rows (name + what it is · one user-felt number · status) with a sticky preview plate on the right at >= 1024px.
  - The preview plate shows the hovered/focused row's screenshot. NO crossfade flicker on pointerover: swap on focus/hover with a 120ms opacity on the NEW image only after it has loaded (decode()), debounced 80ms; never scale. Default row = the strongest PUBLIC proof (Daily Taqwa's ~2,000 employees is the best number but is login-only; default to JDIH or Aksara only if their row number is replaced by a user-felt one). Decision: default row = Daily Taqwa for the number, plate shows its public-safe dashboard screenshot (1_Beranda), caption states "Login required".
  - Row numbers must be user-felt (deep must-fix): Aksara's row uses glance.result ("Live at aksara.ikn.go.id") instead of "43 organizational units".
  - Summary line above the register, computed from manifests with ONE status vocabulary (statusOf) — no disagreement between counts and rows.
  - On touch/mobile: no pane; rows are links with a small 16:9 thumb.
- /work = deep's list-and-dossier: ruled list in cols 1-6, sticky dossier (plate or private cover, one-sentence problem from paper/tools/build.cjs EXTRA[slug].problem, For / Result / In numbers, actions) in cols 7-12. FIX deep's dead block: dossier max-height = list height, scrolls with list. Mobile = list rows linking to case studies.
- /lab = deep's topic shelves (4 cards per topic, "Show all N" expands in place and writes ?topic=), 'Start here' strip of selected projects first, full catalogue list view when searching. Toolbar: one line; filter sheet on mobile.
- Home lab section = ink's "N projects, by the problem they solve": five typographic rows (problem type, count, 3-4 example titles as links, "All N"), NOT a 47-title wall, NOT thumbnails strips.

## 3. Also grafted
- From paper: CareerRecord (ruled table, month-accurate timeline track, overlaps shown honestly) placed DIRECTLY AFTER the government register on home, headed with a NEW line like "Shipping software to production since 2021" (verify the year against messages cv.experience). Static bars, never animated.
- From paper: report-card vocabulary (problem with a number, status, primary users, live since, outcome) on case-study headers; rename "Outcome" to "In numbers" unless the metric is an outcome.
- From paper: honest status vocabulary = release/availability + optional statusNote {en,id} (Dashboard SAKTI "Awaiting Ministry credentials" / "Menunggu kredensial Kemenkeu").
- From paper: detail plates in case studies = CSS crop of the existing screenshot (screens[].detail {x,y,w,h} + focus), locator thumbnail, italic English translation of visible Indonesian UI text as caption. NO pre-cut detail files.
- From paper: contact = prefilled templates per channel ("About a role" / "About a project", "Soal posisi" / "Soal proyek"), live WITA local time, WhatsApp number white-space:nowrap (fix 4-line wrap), ID locale lists WhatsApp first.
- From paper: private systems get "Ask for a walkthrough" (mailto, subject "Walkthrough: <title>").
- From ink: "On screen" museum label under the home preview plate: one sentence naming the system, its people number and its status.
- From ink: the alternate palette "Tinta" (ink & bone) shipped as a drop-in token set in DESIGN-SPEC for the owner who wants to stay dark. NOT a theme toggle.
- From deep: 'mark' hover = the four folio brackets fade in and step 4px inward (180ms, ease-standard; static under reduced motion) + title underline. This replaces paper's invisible 1px-outline hover.
- From deep: card plates 16:9, thumbs thumb 800x450 (<= 48 KB) and thumb-sm 240x135; thumb-lg 960x540 (<= 60 KB) for the preview pane/dossier.
- From deep: private cover folio tile offset seeded by a hash of the slug; pattern confined to a text-free field.
- From deep: normalizeManifest() v1->v2 adapter; scripts/check-content.mjs in prebuild; repos: [{url, label{en,id}, public}] replacing githubUrl.
- From eng judge: HoverPrefetchLink for every card grid/index; client components receive toCardDTO() objects, never full manifests; ⌘K index moved to /[locale]/search-index.json (force-static route) fetched on first open.

## 4. Fixes that are binding
- next-intl: NO `{n, spellout}` ICU (invalid). Use plain numbers or pre-written words.
- Share images: app/og/[file]/route.tsx with next/og -> PNG only, inputs PNG/JPEG only (never WebP). No og.jpg plan.
- No sharp in prebuild/CI. Image derivatives (thumbs) are generated by a LOCAL script (`npm run media -- <slug>`, uses sharp from next's optional dep or cwebp) and committed; check-assets enforces budgets.
- No "straight quotes become curly at build" mechanism; write curly quotes in source.
- Keyboard focus visible on every input (no `outline:none` without a :focus-visible / :focus-within replacement).
- Touch targets >= 44px everywhere (copy buttons, footer links, locale links).
- No arrows on every link: arrows only on "Read the case study" style primary text links and the next/prev card; rows and tiles have none.
- No animated data (career bars static), no count-ups, no filters on screenshots (never alter proof), no pattern behind text.
- Names on view transitions: shot-<slug> unique per page; lab cards keep the morph too.
- Phase 0 rewrites CLAUDE.md, DESIGN.md, PRODUCT.md for light-first + new tokens + new fonts, keeping old token names as aliases for one release so every intermediate commit renders.
- Prayer-attendance framing: describe Daily Taqwa as "attendance for ~2,000 OIKN employees at Masjid Negara IKN" — keep the copy factual, avoid implying surveillance of whether people pray.
- Home length target: <= ~5,000px desktop. No system appears twice on home except register row + preview plate.

## 5. Owner decisions (with defaults the plan uses)
1. Palette: Kertas (light) DEFAULT; Tinta (dark) alternate token set.
2. Pattern: folio marks DEFAULT (drawn in SVG by us); walasuji signature lattice only if the owner confirms a connection to Bugis-Makassar heritage (via Gemini prompt + SVG redraw). Max three placements.
3. Screenshot privacy: remove (default) or blur daily-taqwa 2,7,8 and all wa-scrum-bot screenshots; review dashboard-sakti 5.
4. wa-scrum-bot track (default: lab, internal, no URL).
5. Whether to purge removed images from git history (default: no; owner decides).
6. Montara/Edutara: generated private cover (default) or demo-data screenshots.
7. Product icons for the 7 systems sharing the OIKN emblem (default: monogram tiles).
