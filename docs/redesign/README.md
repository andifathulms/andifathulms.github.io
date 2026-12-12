# The AFM Studio redesign: plan and how to run it

For: Fathul (the owner), and the agent or developer who executes a phase. Read this first, then the one phase file you are given.

## What this redesign is

The site moves from the dark "Bound Ledger" to **Kertas, the register**: a light, printed dossier with a register in front. The first screen says who you are in your own name, one positioning line, View CV and Contact, and then, without a scroll, all ten government systems as ruled rows, each with one number a user would feel and one honest status, next to a sticky screenshot plate framed by the corner brackets of the AFM mark. After that come the dated career record, the lab as five rows grouped by the problem each project solves, and a dark back cover with contact details. Case studies read like report cards. Ink is the only action colour; colour comes from the screenshots and three small marks (government, lab, live). Every number is read from a file and none is animated; no screen shows a colleague's personal data. The full specification, with tokens, components, pages, motion and copy, is [`DESIGN-SPEC.md`](DESIGN-SPEC.md). The reasoning, the three directions that were compared, and the mockups are in the proposal page ["AFM Studio redesign proposal"](https://claude.ai/artifact/8wjpgC38suWmBnovPTZqpX).

## The phases

| Phase | File | Goal | Depends on | Branch | Size |
| --- | --- | --- | --- | --- | --- |
| 00 | [`00-privacy-and-fixes.md`](00-privacy-and-fixes.md) | Take colleagues' personal data off the site; fix the time zone, the nav active state, the published `_placeholder` page, the morph from a scrolled page, the printed CV, header/footer touch targets, the unstyled 404 | nothing | `redesign/00-privacy-and-fixes` | S (half a day) |
| 08 A | [`08-qa.md`](08-qa.md) Part A | Commit the QA kit (`scripts/qa/`, Playwright devDependency) that every later phase uses as its gate | 00 | `redesign/08-qa` | S (2–3 hours) |
| 01 | [`01-foundations.md`](01-foundations.md) | Kertas colour, type, spacing, radius and motion tokens; Newsreader + Hanken Grotesk; motion primitives; brand mark; old token names kept as aliases so every page still renders; CLAUDE.md, DESIGN.md, PRODUCT.md rewritten for light-first | 00, 08 A | `redesign/01-foundations` | M (1–1.5 days) |
| 02 | [`02-content-model.md`](02-content-model.md) | Manifest v2 (track, release + `statusNote`, dates, repos, media), one `statusOf()`, locally generated thumbnails with budgets, private covers, share images, the ⌘K index as a JSON route, intake v3 | 00, 08 A, 01 | `redesign/02-content-model` | L (2–3 days) |
| 03 | [`03-chrome.md`](03-chrome.md) | Header, mobile menu, ⌘K palette, the back-cover footer, the branded 404, view-transition rules | 00, 01, 02 | `redesign/03-chrome` | L (1.5–2 days) |
| 04 | [`04-home.md`](04-home.md) | Home: name first, government register with the preview plate, career record, binding strip, lab map | 00–03 | `redesign/04-home` | M (1–1.5 days) |
| 05 | [`05-work-and-lab.md`](05-work-and-lab.md) | /work as a list and sticky dossier; /lab as Start here + topic shelves + list view for search | 00–04 | `redesign/05-work-and-lab` | M–L (1.5–2 days) |
| 06 | [`06-case-study.md`](06-case-study.md) | The case study as a report card: fact row, hero plate, In numbers, decision index, detail plates, running head, next card; private variant | 00–03 (after 05 in the order below) | `redesign/06-case-study` | L (2 days) |
| 07 | [`07-about-contact-cv.md`](07-about-contact-cv.md) | About, Contact and CV from one profile file; moves `cv.experience` to structured dates and updates `lib/career.ts` (CONTRACTS §5.1) | 00–04 (after 06 in the order below) | `redesign/07-about-contact-cv` | M–L (1.5 days) |
| 08 C | [`08-qa.md`](08-qa.md) Part C | Final pass: the full gate on every page, Lighthouse mobile ≥ 90 on twelve URLs, the one-release colour aliases removed | 07 | `redesign/08-qa-final` | S–M (half a day to a day) |
| 08 B | [`08-qa.md`](08-qa.md) Part B | The acceptance gate, run at the end of every phase from 01 on | 08 A | the phase's own branch | 20–30 min each |

The order is the table's order: **00 → 08 A → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 C**, with 08 B at the end of every phase from 01 on.

Other files here:

- [`CONTRACTS.md`](CONTRACTS.md): **the frozen interfaces between phases**: every `components/ui/*` primitive with its props and export style, `statusOf()`, `CardDTO`, `PrivateCover`, the manifest fields and their units, the message keys each phase adds, the token names, and which phase owns which file. Every phase reads it. Where a phase file and `CONTRACTS.md` disagree on a name, a prop or a key, `CONTRACTS.md` wins.
- [`DECISIONS.md`](DECISIONS.md): the lead designer's binding synthesis decisions (the "DECISIONS §n" citations in every file point here).
- [`DESIGN-SPEC.md`](DESIGN-SPEC.md): the source of truth for visuals, tokens, components, pages, motion and copy. Where a phase file gives a different value or API (for example 01's `adjustFontFallback: false`, `--text-reading`, `Plate`/`PlateFrame`), the phase file and `CONTRACTS.md` win, because they were checked against the code.
- [`OWNER-INPUTS.md`](OWNER-INPUTS.md): what the redesign needs from the owner (decisions, career dates, privacy sign-off, icons, repo visibility) and what to hand over for every new project.
- [`PROMPT-PATTERN.md`](PROMPT-PATTERN.md): the Gemini prompts for the site pattern (folio marks by default; the walasuji lattice only if the owner confirms the heritage connection).

## Execution order

0. **The owner commits `docs/redesign/` to `main` first** (it is untracked today), so every branch and fresh clone has the plan.
1. **00 first, and alone.** It removes personal data from the public site, so it ships before anything else and is merged on its own. Its gate is its own "Done when" list plus `npm run lint`, `npx tsc --noEmit --incremental false` and `npm run build` (the QA kit doesn't exist yet).
2. **08 Part A** (the QA kit), as the second PR. After it merges, run the gate once on `main` with `QA_PHASE=0` to record the baseline (08-qa.md Task A17). If the old site fails a phase-0 check, that failure *is* the baseline: list the failing checks in the PR description. It doesn't block Part A, and no threshold changes.
3. **01**, then **02**.
4. **03, 04, 05, 06, 07**, strictly in that order, one at a time. Each is its own branch and its own PR, started from an up-to-date `main` after the previous PR is merged.
5. **The 08 gate (Part B) after every phase**, on the phase's branch, before its PR: `QA_PHASE=NN npm run qa` must end with `Gate passed.`
6. **08 Part C** after 07 is merged.

Never start a phase before the previous one is merged: each file assumes the code of all earlier phases is on `main`.

## Global rules

These apply to every phase, whatever the phase file says.

**Read order:** `CLAUDE.md`, `AGENTS.md`, this README, `CONTRACTS.md`, then the phase file. Until 01 Task 8 rewrites them, the "Design tokens" and "Typography" sections of `CLAUDE.md` (dark-first, Fraunces/Geist, gold) are superseded by `DESIGN-SPEC.md` and `CONTRACTS.md`.

**Browser checks use the repo's own Playwright.** 08 Part A adds `playwright` as a devDependency. Run `npx playwright install chromium` once per machine and Playwright version, then run snippets from the repo root (`node -e '…require("playwright")…'`, `npm run qa:*`). **Never** use the global install through `NODE_PATH=/opt/homebrew/lib/node_modules`: its 1.60.0 can't launch the Chromium in the owner's cache. A phase file that still shows a `NODE_PATH=` prefix means the repo copy: drop the prefix. Phase 00 runs before the kit exists, so it installs a private copy in a temp folder (00 "Before you start").

**Git and delivery**
- Never commit to `main` and never push to `main`. Each phase is a branch named as in the table plus one PR against `main`. The owner reviews and merges; `main` deploys to GitHub Pages automatically.
- Commit messages follow the repo style: `feat(scope): …`, `fix(scope): …`, `chore(scope): …`, `refactor(scope): …`, `content(slug): …`. Use the commit list at the end of the phase file.
- Do every task in the phase file, in order. Don't make design decisions. If something is ambiguous or a value is missing, stop and write the question in the PR description.

**Static export (Next.js 16, `output: 'export'`, GitHub Pages)**
- No `app/page.tsx`. No `redirect()`, no `redirects`/`rewrites`/`headers` in `next.config.ts`. No `cookies()`, `headers()`, server actions, forms that post, ISR, `'use cache'` or PPR.
- Every page under `app/[locale]` calls `setRequestLocale(locale)` before any next-intl call.
- Client components read only the namespaces listed in `CLIENT_NAMESPACES` in `app/[locale]/layout.tsx`, or receive strings as props.
- Client files (`'use client'`) import only types from `lib/content.ts` (it imports `fs`). Never import `simple-icons`, `StackIcon` or `SocialLinks` into a client file.
- `next/image` has no `srcset` under `images.unoptimized`: the file a component names is the file that ships.
- `next/og`: PNG output only; image inputs PNG or JPEG only (never WebP).
- Fonts are self-hosted in `public/fonts/` and declared in `app/fonts.css` (not `next/font/google`, whose Turbopack loader broke the deploy build). Add only weights the family ships.
- No `sharp` in `prebuild` or CI. Thumbnails are generated locally (`npm run media -- <slug>`) and committed; `scripts/check-assets.mjs` enforces their budgets.
- Validate with a real `npm run build`, never with `next dev` alone. Serve with `python3 -m http.server 4173 -d out`.

**Copy**
- Copy follows `VOICE.md`. No invented numbers, testimonials or logos. Every string exists in English and Indonesian, always.
- Curly quotes are written in the source; nothing converts them at build time.
- next-intl has no `{n, spellout}`: use plain numbers or pre-written words.
- Daily Taqwa is "attendance for ~2,000 OIKN employees at Masjid Negara IKN": factual, never implying anyone is watched for whether they pray.

**Design rules that bind every phase** (DECISIONS §4, DESIGN-SPEC §7.1 and §10)
- Share images come from `app/og/[file]/route.tsx` (PNG). No `og.jpg`.
- Keyboard focus is visible on every element and input; never `outline: none` without a `:focus-visible` or `:focus-within` replacement.
- Touch targets are at least 44 × 44 px everywhere, including copy buttons, footer links and locale links.
- Arrows only on "Read the case study"-style primary text links and on the next/previous card. Rows, tiles and buttons have none.
- No animated data (career bars are static), no count-ups, no filters on screenshots (the proof is never altered), no pattern behind text.
- View-transition names: `shot-<slug>`, unique on every page; lab cards keep their morph too.
- The old colour token names stay as aliases for one release (added in 01, removed in 08 Part C), so every intermediate commit renders.
- Home stays at or below about 5,000 px tall on desktop; no system appears twice on home except as its register row plus the preview plate.

## How to verify a phase

1. Work through the phase file's "Done when" checklist.
2. Run the gate from [`08-qa.md`](08-qa.md) Part B on the phase branch:

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
QA_PHASE=NN npm run qa          # NN = 01 … 07; must end with "Gate passed."
QA_PHASE=NN npm run qa:lighthouse -- /en/ /id/ /en/work/daily-taqwa/ <pages the phase changed>
```

3. Do the five manual checks in 08-qa.md Part B, and the page checklist in "Acceptance checklist per page" for the pages the phase owns.
4. Put in the PR description: the gate summary, the Lighthouse lines, fold screenshots (1440 and 390, EN) from `qa-output/shots/`, every remaining `WARN` with the phase that clears it, and any open question.

For the owner reviewing a PR: the gate summary at the top of the description should read `Gate passed.`; look at the screenshots next to the mockups; to click through it yourself, check out the branch and run `npm run build && python3 -m http.server 4173 -d out`, then open http://127.0.0.1:4173/en/.

## Owner decisions and the defaults the plan uses

Every phase goes ahead with the default if there is no answer. Answer in [`OWNER-INPUTS.md`](OWNER-INPUTS.md) (Part A1 and the sections after it); each row says how to switch later.

| # | Decision | Default | How to switch |
| --- | --- | --- | --- |
| 1 | Palette | **Kertas** (light). The dark **Tinta** set is ready as a drop-in token block (not a theme toggle) | Replace the Kertas colour lines with the Tinta block, DESIGN-SPEC §2.4 |
| 2 | Pattern | **Folio marks**, drawn in SVG by us. The walasuji lattice only if the owner confirms a connection to Bugis-Makassar heritage (Gemini prompt + SVG redraw, [`PROMPT-PATTERN.md`](PROMPT-PATTERN.md)); at most three placements | DESIGN-SPEC §4.4 |
| 3 | Screenshots with colleagues' data | **Remove** ten files: Daily Taqwa `2_Peringkat`, `3_Profil` (the owner's own NIP), `4_Pengaturan`, `7_Admin Log Absensi`, `8_Admin Pengguna`; Aksara `11_Portal Verifikator`; WA Daily Scrum Bot's three screenshots and `hero.webp`. **Owner reviews** Dashboard SAKTI `5_Log Aktivitas` (deleted by default until he decides). Same list as phase 00 Task 1 and OWNER-INPUTS A3 | Send blurred versions with the same file names, set `data: "blurred"` |
| 4 | WA Daily Scrum Bot | **Lab**, internal, no URL, monogram | Edit `track` / `release` in its manifest |
| 5 | Purge removed images from git history | **No** | The owner runs the history rewrite himself (command in phase 00's PR) |
| 6 | Montara and Edutara visuals | **Generated private cover** | Add demo-data screenshots with `data: "demo"` |
| 7 | Icons for the 7 systems that share the OIKN emblem | **Monogram tiles** | Supply 128 px product marks |

The spec lists ten smaller ones with defaults (register order, GitHub repo visibility, Aksara's headline number, launch dates, portrait, the WhatsApp number as text, Daily Taqwa wording, new copy drafts, the civil-service title on About, the font fallback) in DESIGN-SPEC §12.

## Prompts for executing a phase

Paste one prompt into a fresh Claude Sonnet session opened in this repo. One phase per session. Each prompt names the DESIGN-SPEC sections to read. `CONTRACTS.md` fixes every shared name, and the phase file says everything else.

### 00 — Privacy gate and quick fixes

```text
You are executing docs/redesign/00-privacy-and-fixes.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 6.9, 9.4 and 10, and docs/redesign/00-privacy-and-fixes.md fully before editing. Work on branch redesign/00-privacy-and-fixes, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. This phase ships first and alone, before the QA kit exists: finish with the file's "Done when" checklist plus npm run lint, npx tsc --noEmit --incremental false and npm run build, all passing. Browser checks run with the private Playwright copy that the file's "Before you start" installs in a temp folder, never with NODE_PATH=/opt/homebrew/lib/node_modules. Then open a PR against main with the commit list from the file; never push to main.
```

### 08 Part A — The QA kit

```text
You are executing Part A of docs/redesign/08-qa.md in this repo. Read CLAUDE.md, AGENTS.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 2.2, 2.5.2, 7.1, 7.4, 9.3 and 10, and docs/redesign/08-qa.md fully before editing. Phase 00 must already be merged into main. Work on branch redesign/08-qa. Do tasks A1 to A17 in order: add playwright as a devDependency, run npx playwright install chromium, create the 13 files under scripts/qa/ exactly as written, add the npm scripts and the .gitignore entry. Do not change app code, thresholds or the enforcement table; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the Part A "Done when" checklist and the baseline run (QA_PHASE=0 npm run qa, the three Lighthouse URLs), then open a PR against main with the baseline in the description (if the old site fails a phase-0 check, list it there as the baseline; it does not block this PR and no threshold changes); never push to main.
```

### 01 — Foundations

```text
You are executing docs/redesign/01-foundations.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 1, 2 (all), 3, 4, 5.3, 7.1, 7.2 and 10, and docs/redesign/01-foundations.md fully before editing. Work on branch redesign/01-foundations, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=1 (it must end with "Gate passed."), including the Lighthouse performance gate and its font fallback rule, then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 02 — Content model v2

```text
You are executing docs/redesign/02-content-model.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 2.8, 5.1, 5.4, 8, 9 (all) and 11, and docs/redesign/02-content-model.md fully before editing. Work on branch redesign/02-content-model, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=2 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 03 — Chrome

```text
You are executing docs/redesign/03-chrome.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 4, 5.2, 5.13, 6.9, 6.10, 6.11, 6.12, 6.13, 7 (all), 10 and 11, and docs/redesign/03-chrome.md fully before editing. Work on branch redesign/03-chrome, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=3 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 04 — Home

```text
You are executing docs/redesign/04-home.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 1.2, 2.5.3, 2.8, 4.3, 5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 6.1, 7.1, 7.2, 7.3, 7.4 and 11, and docs/redesign/04-home.md fully before editing. Work on branch redesign/04-home, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=4 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 05 — Work and Lab

```text
You are executing docs/redesign/05-work-and-lab.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 2.8, 5.1, 5.8, 5.9, 5.10, 6.2, 6.3, 7.2, 7.3, 7.4 and 11, and docs/redesign/05-work-and-lab.md fully before editing. Work on branch redesign/05-work-and-lab, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=5 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 06 — Case study

```text
You are executing docs/redesign/06-case-study.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 2.5, 2.8, 5.2, 5.4, 5.11, 5.12, 6.4, 6.5, 7 (all) and 11, and docs/redesign/06-case-study.md fully before editing. Work on branch redesign/06-case-study, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=6 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 07 — About, Contact, CV

```text
You are executing docs/redesign/07-about-contact-cv.md in this repo. Read CLAUDE.md, AGENTS.md, VOICE.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 5.6, 6.6, 6.7, 6.8, 9.2, 10 and 11, and docs/redesign/07-about-contact-cv.md fully before editing. Work on branch redesign/07-about-contact-cv, created from an up-to-date main. Do every task in order; do not make design decisions; if something is ambiguous, stop and write the question in the PR description. Finish with the "Done when" checklist and the QA gate in docs/redesign/08-qa.md Part B with QA_PHASE=7 (it must end with "Gate passed."), then open a PR against main; never push to main. Run browser checks with the repo's Playwright (npx playwright install chromium), never with NODE_PATH=/opt/homebrew/lib/node_modules.
```

### 08 Part C — Final pass

```text
You are executing Part C of docs/redesign/08-qa.md in this repo. Read CLAUDE.md, AGENTS.md, docs/redesign/README.md, docs/redesign/CONTRACTS.md (it wins over any other file on shared names, props and keys), docs/redesign/DESIGN-SPEC.md sections 2.2, 2.3, 6 (all), 7.1 and 10, and docs/redesign/08-qa.md fully before editing. Phase 07 must already be merged into main. Work on branch redesign/08-qa-final, created from an up-to-date main. Do tasks C1 to C6 in order: the full gate with QA_ALL=1 QA_PHASE=8, Lighthouse on twelve URLs, the alias removal by the fixed mapping table, the docs grep, the Safari/Firefox and print checks. Do not change thresholds, budgets or design; if a check fails for a reason the file does not cover, stop and write the question in the PR description. Finish with the Part C "Done when" checklist, then open a PR against main with the gate summary and Lighthouse lines; never push to main. Run browser checks with the repo's Playwright, never with NODE_PATH=/opt/homebrew/lib/node_modules.
```
