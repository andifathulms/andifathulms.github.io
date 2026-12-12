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
