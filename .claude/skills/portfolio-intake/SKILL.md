---
name: portfolio-intake
description: Turn a project's PORTFOLIO_CONTEXT.md (schema portfolio-context/v3; v2 accepted) into its case study on the AFM Studio site — meta.json, en.mdx, id.mdx and its screens — following VOICE.md. Use when the user runs /portfolio-intake, says a project's portfolio context was updated or exported, asks to add a new project to the portfolio, or asks to process pending contexts.
---

# Portfolio intake

You are updating the AFM Studio portfolio from a fact sheet. The fact sheet is
`content/projects/<slug>/PORTFOLIO_CONTEXT.md`, written in another repository
by the prompt in `docs/portfolio-intake/EXPORT_PROMPT.md`. Your output is `meta.json`, `en.mdx` and `id.mdx` in that folder, the
project's images under `public/images/projects/<slug>/` plus
`content/projects/<slug>/og-hero.jpg` (all made by `npm run media`), and, for a
new government system only, one line appended to `content/showcase.json`.
Nothing else changes.

Your job is to be a careful editor, not a writer. Every sentence you publish
must be traceable to the fact sheet or to the current case study. When in
doubt, leave it out or STOP and ask. A shorter true case study is always
better than a fuller one with one invented detail.

Follow the steps in order. Do not skip checks. STOP means: stop, tell the user
exactly what you found, and wait.

## Arguments

- `/portfolio-intake <slug>` — one project.
- `/portfolio-intake` with no slug — run `node scripts/check-context.mjs --pending`
  and process every pending project, one at a time, one commit each. Finish
  and commit one project before reading the next.

## Step 1 — Validate the fact sheet

Run `node scripts/check-context.mjs <slug>`.

- Any **error**: STOP. Show the errors and say the context must be fixed and
  re-exported in the project's repo. Do not fix the fact sheet yourself,
  not even to reclassify a row; it's the other repo's source of truth.
- Warning "status is live but section 3 mentions staging": STOP and ask the
  user whether the project is in production.
- Other **warnings**: note them for the report and continue.

## Step 2 — Read, in this order

1. `VOICE.md` — all of it.
2. `content/projects/<slug>/PORTFOLIO_CONTEXT.md` — the facts.
3. The current `meta.json`, `en.mdx`, `id.mdx` for this slug, if they exist.
4. Reference shape and tone, all three files each: `content/projects/lantara/`
   for government work, `content/projects/pola-hujan/` for lab work. If the
   slug you're processing is one of these, use `content/projects/cubiq/`.
5. `content/showcase.json` — where government work and the selected list stand.
6. `ls content/projects/<slug>/_incoming/` — the owner's raw captures, icon and
   clip, if any. Never commit this folder (it is git-ignored).
```

## Step 3 — Build the fact ledger (write it out, keep it for the report)

Before any prose, write a list with one line per fact you may use:

```
[ctx §5] 34 locations classified from satellite rainfall (scale)
[ctx fm] status live, launched null, timeframe 2026-08-10 → 2026-08-12
[ctx §8] README's "130+ tests" is stale → 1,595
[old]    access request durations 7, 30, 90 days or permanent
[ctx §9] DO NOT PUBLISH: internal mirror hostname
```

Sources:
- `ctx fm`, `ctx §1`…`§10` — the fact sheet. These win every conflict.
- `old` — a fact in the current case study that the fact sheet neither states
  nor contradicts. You may keep it; you may not change its wording's meaning.
- Nothing else. No inference, no general knowledge about the technology, no
  "probably".

Then list **conflicts**: every place the current case study disagrees with the
fact sheet (a number, a status, a date, a name). The fact sheet wins each one.
The same topic with a different number is a conflict even if the scopes might
differ (old copy "twelve open items", section 6 "five open decisions": use
five, drop twelve).

`[old]` facts may stay in the problem, what-I-built and under-the-hood
sections. They never go into status, dates or metrics (frontmatter and Step 5
only).

Section 6 (limits and next steps) is **never published** — the site has no
next-steps section. Use it only to avoid overclaiming: don't describe
anything listed there as finished. It can be stale (the repo's own docs lag
behind the work), so don't state its items as current gaps either.

**Usage claims.** "Used by", "shared by", "serves", "staff across N units use
it", "N people rely on it": only with a number from a section 5 row about
people (users, staff, employees, visitors, members…), or a sentence of the fact
sheet that itself says so. A row counting what the system *organises*
(units, domains, categories, records) is not usage. Write "documents are filed
under 43 units", never "43 units use it". If section 5 says no usage data
exists, make no usage claim with a number.

## Step 4 — Decide new or update

- **New project** (no `meta.json`): build every field from the mapping below.
- **Update**: edit, don't rewrite. Keep every existing sentence whose facts are
  still in the ledger. Change only what the fact sheet changes, add what it
  adds, remove what it contradicts. Keep `media.hero`, `media.focus`, `media.privacyReviewed`, `statusNote`, `topics` and extra `categoryTags` unless the user asked otherwise.
- STOP if the fact sheet's `track` differs from the project's current track.

## Step 5 — Metrics (the most common mistake — read twice)

A metric is something a non-engineer can picture: people, organisations,
units, documents, records, places, cities, sectors, drugs, languages, years of
data, time saved, errors caught.

Never a metric, whatever the fact sheet's `kind` column says:
- anything about the codebase: apps, modules, models, tables, endpoints,
  viewsets, routes, components, files, migrations, seed rows, lines, tests,
  commits, days of work;
- `target` rows (planned, designed-for);
- `effort` rows.

How to choose 3–4:
1. Candidates: fact-sheet rows of kind `impact` or `scale` that pass the rule
   above. `impact` first.
2. If fewer than 3: add existing site metrics that pass the rule and aren't
   contradicted by the fact sheet. Never drop a picturable existing metric in
   favour of a codebase one.
3. Still fewer than 2: STOP and tell the user the fact sheet has no
   user-facing figures; ask whether to publish without a metrics strip.
   Exactly 2: continue, and say so in the report.
4. `value` copied exactly. `label` lowercase, 3–8 words, no final full stop,
   same meaning as the source row, never repeats the value.

The same rule applies to prose: codebase counts appear only under
"Under the hood".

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
   the icon and the clip, and adds `file`, `device`, `W`, `H` to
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
   `homePreview`, and never reorder `work`, unless the owner asks.

### Status words — use exactly these ideas, nothing stronger

| Frontmatter | English | Indonesian |
| --- | --- | --- |
| `live`, `access: public` | "is live" / "is live at <domain>" | "sudah live" |
| `live`, `access: registration` | "is live; anyone can register" | "sudah live; siapa pun bisa mendaftar" |
| `internal` or `access: internal` | "runs inside <org>; login required" | "berjalan di internal <org>; perlu login" |
| `staging` | "a public staging site is up" | "situs staging-nya sudah bisa diakses" |
| `private` / `unreleased` | "private" / "not released yet" | "privat" / "belum dirilis" |

- Say "in production" only for `live` or `internal`.
- Attach a date to going live ("live since …", "launched in …") only if
  `launched` is a date, and use that date. Never use the first commit date.
- The build period comes from `timeframe` ("built between July and September
  2026", or "since July 2026" for ongoing).

## Step 7 — en.mdx

```
# <title>

## The problem
<sections 1–2 (+ old): who has the problem, what it cost them, what existed before. 80–130 words.>

## What I built
### <a decision from section 4, as a plain sentence>
<what I chose, why, what it made possible. 50–100 words.>
(3–5 of these; section 4 decisions first, old ones only if still supported)

## Result
<status words, who uses it, scale (Step 5 figures only), what changed, when it was built. 60–120 words.>

## Under the hood
<section 7 bullets, section 5 effort rows (apps, models, endpoints, tests, lines, commits), code identifiers.>
```

- 450–650 words above "Under the hood".
- Apply every section 8 correction. Section 8 items are instructions: fix the
  wrong claim, add the missing fact.
- Nothing from section 9 appears anywhere, even paraphrased.
- Keep each fact's meaning exactly. Don't widen it with "each", "all",
  "every", "always", "verified", "fully", "in production" unless the source
  says so.

## Step 8 — id.mdx

Same content in natural Indonesian, written from the English meaning (VOICE.md
"Bahasa Indonesia"). Headings: `## Masalahnya`, `## Yang saya bangun`,
`## Hasilnya`, `## Di balik layar`. Use
"saya", Indonesian months in prose, Indonesian number formatting in prose.
The Indonesian must not contain a fact the English doesn't.

## Step 9 — Check

Run all of these. Fix what they flag. Don't commit until they pass.

1. `npm run lint:voice -- <slug>` — must end `1/1 projects clean`. Codebase
   count and metric warnings are never acceptable. Any other kept warning
   needs a reason in the report.
2. `node -e "JSON.parse(require('fs').readFileSync('content/projects/<slug>/meta.json','utf8'))"`
3. `node scripts/check-assets.mjs && npm run check:content -- <slug>` — image
   budgets, captions in both languages, thumbs, decisions, the privacy gate.
4. `node scripts/check-intake.mjs <slug>` — the machine half of the audit:
   unsourced numbers, a next-steps section, launch dates without `launched`
   (including "since launch"), status words, unknown hostnames, usage claims
   without a people row, the `source` marker. It must
   print ✓. Its stack warning means: add the technology to nothing, but say in
   the report which technology the prose names that the fact sheet doesn't.
   Do not argue with an error; change the copy.
5. Ledger audit, by hand, sentence by sentence through `en.mdx`, `meta.json`
   and `id.mdx`: each factual claim maps to a ledger line; no ledger `[ctx §9]`
   item appears; every status phrase matches the table in Step 6; every date
   matches `timeframe` or `launched`. Fix, then audit again.

`npm run build` needs network access for fonts; run it if you can, and say so
if you couldn't.

## Step 10 — Commit

One project per commit, only its own files:

```
git add content/projects/<slug>/meta.json content/projects/<slug>/en.mdx content/projects/<slug>/id.mdx \
        content/projects/<slug>/og-hero.jpg public/images/projects/<slug>/
git add content/showcase.json   # only if Step 6a appended a government slug
git commit -m "content(<slug>): take in portfolio context of <generated date>

<what changed, as facts: "metrics: X → Y", "status wording: staging → live",
"added section 8 correction: README test count">"
```

- Call something a "correction" only if it is in section 8.
- Don't describe a removed fact as "stale" or "wrong" unless section 8 says so;
  write "removed: <fact> (not in the fact sheet)".
- End with the attribution lines your session requires. Never force-add
  `PORTFOLIO_CONTEXT.md`. Don't push unless asked.

## Step 11 — Report

For each project: new or updated; the tagline; metrics before → after;
conflicts found and how the fact sheet resolved them; facts removed; section 9
items withheld (by category); validator and lint warnings; open questions.

## Never

- Invent a number, date, status, user count, name or roadmap item.
- Add a "What I'd do next" / "Langkah berikutnya" section.
- Turn a count of what the system organises into a count of who uses it.
- Publish a codebase count, a `target` row or an `effort` row as a metric or
  in the visible story.
- Say "in production" or "live since" beyond what the frontmatter supports.
- Edit `PORTFOLIO_CONTEXT.md`, other projects, components or messages.
- Record `source` if Step 9 failed.
- Set `media.privacyReviewed`, or publish a screen with someone else's
  personal data on it.
- Edit `showcase.selected` or `showcase.homePreview`, or reorder `showcase.work`,
  without the owner asking.
- Commit `_incoming/` or anything in it.
- Write v1 fields (`order`, `featured`, `heroImage`, `status`, `githubUrl`,
  `liveIsStaging`, `timeframe`).
