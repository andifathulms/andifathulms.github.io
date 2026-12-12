# Phase 0 — Privacy gate and quick fixes

**Goal.** Take colleagues' personal data off the public site, then fix the bugs the audits verified on today's site: the wrong time zone, the nav that never marks the current page, the published `/work/_placeholder/` page, the morph that fights a smooth scroll, the printed CV that loses its name block, touch targets under 44 px, and the unstyled 404. Nothing here depends on the redesign; it ships first and on its own.

- **Depends on:** nothing.
- **Branch:** `redesign/00-privacy-and-fixes`
- **Files touched:**
  - deleted (privacy, always): `public/images/projects/daily-taqwa/screenshots/2_Peringkat.webp`, `3_Profil.webp`, `4_Pengaturan.webp`, `7_Admin Log Absensi.webp`, `8_Admin Pengguna.webp`; `public/images/projects/aksara/screenshots/11_Portal Verifikator.webp`; `public/images/projects/wa-scrum-bot/hero.webp` and `public/images/projects/wa-scrum-bot/screenshots/*` (3 files). Ten files in all.
  - owner review: `public/images/projects/dashboard-sakti/screenshots/5_Log Aktivitas.webp`. Deleted by default in the same commit until the owner decides (Task 1.3). This is the same list as README decision 3 and OWNER-INPUTS A3.
  - untracked (kept on disk): `content/projects/aksara/MOBILE_SSO_INTEGRATION.md`
  - edited: `.gitignore`, `content/projects/wa-scrum-bot/meta.json`, `messages/en.json`, `messages/id.json`, `components/Header.tsx`, `components/CommandPalette.tsx`, `components/LocaleSwitcher.tsx`, `components/Footer.tsx`, `app/globals.css`, `app/[locale]/layout.tsx`, `app/[locale]/cv/page.tsx`, `app/[locale]/work/[slug]/page.tsx`, `lib/content.ts`, `next.config.ts`
  - new: `app/global-not-found.tsx`
- **Size:** S (half a day). Eight small commits.

Not in this phase: rewriting the "Design tokens" and "Typography" sections of `CLAUDE.md`, and the matching parts of `DESIGN.md` and `PRODUCT.md`. That happens in `01-foundations.md`. Don't touch those files here.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md` (rules 1–8 and "Site-level copy"), and this file to the end. (`CLAUDE.md`'s design sections still describe the old dark site, and 01 rewrites them. This phase changes no design, so they don't matter here.)
2. Read `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md`, section "Scroll Behavior Override", and `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`, section on `globalNotFound`.
3. Create the branch: `git switch -c redesign/00-privacy-and-fixes` (from an up-to-date `main`). Never commit to `main`, never push to `main`.
4. Baseline, and save the output so you can compare at the end:

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build          # runs check-assets + voice-lint first; needs network for Google Fonts
```

All three must pass before you change anything. If one fails on a clean `main`, stop and report it.

5. To look at the built site: `python3 -m http.server 4173 -d out` and open `http://127.0.0.1:4173/en/`. Never validate with `next dev` alone: `output: 'export'` only applies to production builds (`next.config.ts`), so dev accepts things the export rejects.

**Playwright for the browser checks.** This phase ships before the QA kit (08 Part A) adds Playwright as a devDependency, and the owner's global install can't be used: the global 1.60.0 fails to launch with "Executable doesn't exist … chromium_headless_shell". Install a private copy in a temp folder, once, outside the repo:

```bash
export PW="${TMPDIR:-/tmp}/afm-pw"
mkdir -p "$PW" && (cd "$PW" && npm init -y >/dev/null && npm install playwright@^1.60.0 >/dev/null && npx playwright install chromium)
```

The snippets below load it with `NODE_PATH="$PW/node_modules"`. That works because they are CommonJS `node -e` scripts. Run `export PW=…` again in every new shell. Never use `NODE_PATH=/opt/homebrew/lib/node_modules`. Keep any helper script you write in a temp folder, never in the repo. From 01 on, every phase uses the repo's own Playwright from the 08 kit instead.

---

## Task 1 — Privacy gate (commit 1)

### 1.1 What

Published screenshots show other civil servants' full names with 18-digit NIP numbers, job titles and the time each person prayed or sent a standup report. The fact-sheet rules (`docs/portfolio-intake/EXPORT_PROMPT.md`, hard rule 1) already ban staff names and NIP numbers, but no check looks at images. Remove them.

| File | What it shows | Action |
| --- | --- | --- |
| `public/images/projects/daily-taqwa/screenshots/2_Peringkat.webp` | Leaderboard: names, NIPs, job titles, including a named bureau head. In the card hover cycle and the first six gallery tiles. | delete |
| `public/images/projects/daily-taqwa/screenshots/7_Admin Log Absensi.webp` | Five named employees with NIP, directorate and prayer time | delete |
| `public/images/projects/daily-taqwa/screenshots/8_Admin Pengguna.webp` | User table: full names with 18-digit NIPs | delete |
| `public/images/projects/daily-taqwa/screenshots/3_Profil.webp` | The owner's own profile: his full NIP, his email, and a month of his own prayer attendance | delete (default; see note) |
| `public/images/projects/daily-taqwa/screenshots/4_Pengaturan.webp` | Login activity: nine named colleagues with full 18-digit NIPs and job titles, including a bureau head | delete |
| `public/images/projects/aksara/screenshots/11_Portal Verifikator.webp` | Verification queue: colleagues' full names beside their directorates | delete |
| `public/images/projects/wa-scrum-bot/screenshots/1_Morning Kickoff.webp` | Colleagues' names and unit codes in the team chat | delete |
| `public/images/projects/wa-scrum-bot/screenshots/2_Escalating Reminders.webp` | Colleagues' names, and when each person sent their report | delete |
| `public/images/projects/wa-scrum-bot/screenshots/3_Weekly Leaderboard.webp` | A ranking of named colleagues by report time | delete |
| `public/images/projects/wa-scrum-bot/hero.webp` | Byte-identical to `2_Escalating Reminders.webp`, so it is also the card image, the case-study hero and the share image | delete |
| `public/images/projects/dashboard-sakti/screenshots/5_Log Aktivitas.webp` | Audit log: one colleague's full name and job title, plus the owner's | **owner review**; deleted by default until he decides (see 1.3) |

Note on `3_Profil.webp`: it is the owner's own data, so the brief did not list it. It shows his 18-digit NIP and a record of which prayers he attended, which is the kind of data the site never publishes about anyone. Default: delete. The owner can restore it with the NIP and email blurred (OWNER-INPUTS.md, A3).

Not affected: `daily-taqwa/hero.webp` is byte-identical to `1_Beranda.webp` (a greeting with the owner's first name, prayer times, no IDs), so it stays. `aksara/hero.webp` is `1_Beranda.webp`, which stays. `dashboard-sakti/hero.webp` is `2_Overview.webp`; it shows the owner's own email, so it is listed for his review in 1.3 and stays by default.

### 1.2 How

```bash
git rm "public/images/projects/daily-taqwa/screenshots/2_Peringkat.webp" \
       "public/images/projects/daily-taqwa/screenshots/3_Profil.webp" \
       "public/images/projects/daily-taqwa/screenshots/4_Pengaturan.webp" \
       "public/images/projects/aksara/screenshots/11_Portal Verifikator.webp" \
       "public/images/projects/daily-taqwa/screenshots/7_Admin Log Absensi.webp" \
       "public/images/projects/daily-taqwa/screenshots/8_Admin Pengguna.webp" \
       "public/images/projects/wa-scrum-bot/hero.webp" \
       "public/images/projects/wa-scrum-bot/screenshots/1_Morning Kickoff.webp" \
       "public/images/projects/wa-scrum-bot/screenshots/2_Escalating Reminders.webp" \
       "public/images/projects/wa-scrum-bot/screenshots/3_Weekly Leaderboard.webp" \
       "public/images/projects/dashboard-sakti/screenshots/5_Log Aktivitas.webp"
```

If the owner has already supplied blurred replacements (same file name, WebP, ≤ 1600 px wide, ≤ 180 KB), copy them in instead of deleting, then `git add` them. Look at every replacement with the Read tool before committing: no name, NIP/NIK, phone, email or face may be readable.

**wa-scrum-bot needs a non-personal hero.** All its images are gone, so point the manifest at no image. Every component already guards on a falsy `heroImage` (`components/Hero.tsx`, `ProjectCard.tsx` via `CardPreview`, `FlagshipRow.tsx`, `WorkGallery.tsx`, and the case study page), and the case study falls back to `/og.png` for its share image. Phase 2 (`02-content-model.md`) replaces this with the generated `PrivateCover`.

In `content/projects/wa-scrum-bot/meta.json`, replace

```json
  "heroImage": "/images/projects/wa-scrum-bot/hero.webp",
```

with

```json
  "heroImage": "",
```

**Untrack an internal integration document.** `content/projects/aksara/MOBILE_SSO_INTEGRATION.md` (418 lines of OIDC endpoint paths, backend class names and Keycloak realm steps for a government system) is committed to the public repo. Untrack it, keep the local copy:

```bash
git rm --cached content/projects/aksara/MOBILE_SSO_INTEGRATION.md
```

In `.gitignore`, under the block that starts `# Project source reference docs — not rendered on the public site`, add one line after `content/projects/*/AGENTS.md`:

```gitignore
content/projects/*/*.md
```

(`en.mdx` and `id.mdx` end in `.mdx`, so they stay tracked. Phase 2 replaces this block with a stricter allow-list.)

### 1.3 dashboard-sakti screen 5 (owner review)

`5_Log Aktivitas.webp` is an audit log. Visible: the owner's name and job title on most rows, one colleague's full name with "Pranata Komputer Terampil" and the directorate, and a test account. It is the one file left to the owner's review (README decision 3, OWNER-INPUTS A3). A colleague's name must not stay public while he decides, so the default in this phase is to delete it with the others (it's in the `git rm` above). Ask in the PR description: "Dashboard SAKTI `5_Log Aktivitas.webp`: keep deleted (default), or restore with the colleague's row blurred?" If he sends a blurred file, restore it in a later commit with the same name, and later phases count Dashboard SAKTI as 5 screens instead of 4.

`dashboard-sakti/screenshots/2_Overview.webp` (also its `hero.webp`, so the card and share image) shows the owner's own email in the sidebar. Default: keep (it is his own address, already public on the contact page). The owner confirms or asks for a blurred version. Record both decisions in the PR description.

### 1.4 Git history (owner's call, not part of this phase)

Deleting files removes them from the site on the next deploy, but they remain in the git history of `github.com/andifathulms/andifathulms.github.io`, which is public. Whether to rewrite history is the owner's decision (DECISIONS §5.5, default: no). Do not run any of this. Put the block below, unchanged, in the PR description so the owner has it.

> **Optional and destructive. Owner only.** This rewrites the history of the public deploy repo and force-pushes it. Every clone and fork keeps the old history; anyone with a clone must re-clone. Open pull requests break.
>
> ```bash
> brew install git-filter-repo
> # Work on a fresh mirror, never on your working copy.
> git clone --mirror https://github.com/andifathulms/andifathulms.github.io.git afm-purge.git
> cd afm-purge.git
> # Check for older names of the same images first:
> git log --all --format= --name-only | sort -u | grep -i -E 'peringkat|log absensi|admin pengguna|profil|pengaturan|verifikator|wa-scrum-bot/|log aktivitas|MOBILE_SSO'
> git filter-repo --invert-paths \
>   --path "public/images/projects/daily-taqwa/screenshots/2_Peringkat.webp" \
>   --path "public/images/projects/daily-taqwa/screenshots/3_Profil.webp" \
>   --path "public/images/projects/daily-taqwa/screenshots/4_Pengaturan.webp" \
>   --path "public/images/projects/aksara/screenshots/11_Portal Verifikator.webp" \
>   --path "public/images/projects/daily-taqwa/screenshots/7_Admin Log Absensi.webp" \
>   --path "public/images/projects/daily-taqwa/screenshots/8_Admin Pengguna.webp" \
>   --path "public/images/projects/dashboard-sakti/screenshots/5_Log Aktivitas.webp" \
>   --path "public/images/projects/wa-scrum-bot/hero.webp" \
>   --path-glob "public/images/projects/wa-scrum-bot/screenshots/*" \
>   --path "content/projects/aksara/MOBILE_SSO_INTEGRATION.md"
> # Add a --path line for every older name the grep above found.
> git push --force --all
> git push --force --tags
> ```
>
> Afterwards: delete old GitHub Actions runs (their Pages artifacts contain the images), and ask GitHub Support to purge cached views of the removed commits. Link previews already cached by LinkedIn or WhatsApp expire on their own schedule.

### 1.5 Acceptance

- `git ls-files | grep -i -E 'Peringkat|3_Profil|4_Pengaturan|Portal Verifikator|Log Absensi|Admin Pengguna|wa-scrum-bot/(hero|screenshots)|Log Aktivitas|MOBILE_SSO'` prints nothing.
- After `npm run build`: `ls out/images/projects/wa-scrum-bot/` lists only `icon.webp`; `out/en/work/wa-scrum-bot/index.html` contains `og.png` as `og:image` and no `wa-scrum-bot/hero`.
- `/en/work/daily-taqwa/` gallery shows 4 screenshots (Beranda, Catatan Rilis, Dashboard Admin, Admin Pengaturan); `/en/work/aksara/` shows 10; `/en/work/dashboard-sakti/` shows 4.
- `/en/lab/` renders the WA Daily Scrum Bot card with the "no image" frame and no broken image request (Network panel: no 404).

### 1.6 Verify

```bash
node scripts/check-assets.mjs
npm run build
grep -o 'og:image" content="[^"]*' out/en/work/wa-scrum-bot/index.html
```

---

## Task 2 — Nav marks the current page (commit 2)

### 2.1 What

`next.config.ts` sets `trailingSlash: true`, so next-intl's `usePathname()` returns `/about/`. `Header.tsx` compares against `/about`, so `aria-current` is never set on desktop and the gold underline never appears. The mobile menu uses `startsWith(href + '/')`, which marks "Work" on every case study, including lab ones like `/en/work/cubiq/`. Case studies of both tracks live at `/work/<slug>`, so the header must look up the project's track to know which index to mark.

### 2.2 Where

`components/Header.tsx`, `app/globals.css`.

### 2.3 How

**a)** In `components/Header.tsx`, replace

```tsx
  const contactActive = pathname === '/contact';
```

with

```tsx
  // trailingSlash: true makes usePathname() return '/about/'. Compare without
  // the slash, or nothing ever matches.
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  // Case studies of both tracks live at /work/<slug>. Mark the index of the
  // project's own track: Work for government systems, Lab for the rest.
  const caseSlug = path.startsWith('/work/') ? path.slice('/work/'.length) : null;
  const caseTrack = caseSlug ? projects.find((p) => p.slug === caseSlug)?.track : undefined;
  const currentFor = (href: string): 'page' | 'true' | undefined => {
    if (path === href) return 'page';
    if (caseTrack === 'government' && href === '/work') return 'true';
    if (caseTrack === 'lab' && href === '/lab') return 'true';
    return undefined;
  };
  const contactActive = path === '/contact';
```

**b)** Replace the desktop nav map body. Find

```tsx
          {navLinks.map(({ href, label }) => {
            // Case studies from both tracks live under /work/[slug], so only
            // the index pages mark a nav item current.
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`nav-link text-sm transition-colors ${
                  active ? 'text-cream' : 'text-text-muted hover:text-cream'
                }`}
              >
```

and replace it with

```tsx
          {navLinks.map(({ href, label }) => {
            const current = currentFor(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current}
                className={`nav-link inline-flex min-h-touch items-center text-sm transition-colors ${
                  current ? 'text-cream' : 'text-text-muted hover:text-cream'
                }`}
              >
```

**c)** Replace the mobile nav map body. Find

```tsx
            const active = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`min-h-touch inline-flex items-center text-base transition-colors ${
                  active ? 'text-gold' : 'text-text-muted'
                }`}
```

and replace it with

```tsx
            const current = href === '/contact' ? (contactActive ? 'page' : undefined) : currentFor(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current}
                className={`min-h-touch inline-flex items-center text-base transition-colors ${
                  current ? 'text-gold' : 'text-text-muted'
                }`}
```

**d)** In `app/globals.css`, the underline only listens to `aria-current='page'`. Replace

```css
.nav-link:hover::after,
.nav-link[aria-current='page']::after {
  transform: scaleX(1);
}
```

with

```css
.nav-link:hover::after,
.nav-link[aria-current]::after {
  transform: scaleX(1);
}
```

and, because the link box is now 44 px tall (Task 6), move the underline back under the text. In the `.nav-link::after` rule replace `bottom: -6px;` with `bottom: 6px;`.

### 2.4 Acceptance

Built site, 1440 px wide:

| URL | Desktop `aria-current` | Mobile menu (390 px) marks |
| --- | --- | --- |
| `/en/about/` | About = `page` | About |
| `/en/contact/` | Contact button = `page` | Contact |
| `/en/work/` | Work = `page` | Work |
| `/en/work/aksara/` | Work = `true` | Work |
| `/en/work/cubiq/` | Lab = `true` | Lab (not Work) |
| `/id/lab/` | Lab = `page` | Lab |

The gold underline is visible under the current item and about 6 px below the text baseline.

### 2.5 Verify

```bash
npm run build && (python3 -m http.server 4173 -d out >/dev/null 2>&1 &) && sleep 1
NODE_PATH="$PW/node_modules" node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  for (const u of ["/en/about/","/en/contact/","/en/work/","/en/work/aksara/","/en/work/cubiq/","/id/lab/"]) {
    await p.goto("http://127.0.0.1:4173" + u);
    const cur = await p.$$eval("header [aria-current]", (els) => els.map((e) => e.textContent.trim() + "=" + e.getAttribute("aria-current")));
    console.log(u, cur.join(", "));
  }
  await b.close();
})();'
```

Expected: one nav entry per line as in the table (the locale switcher's own `aria-current="true"` on the active language also prints; ignore it).

---

## Task 3 — Stop publishing `/work/_placeholder/` (commit 3)

### 3.1 What

`getAllProjectSlugs()` doesn't skip `_` folders, so `generateStaticParams` builds `/en/work/_placeholder/` and `/id/work/_placeholder/` (HTTP 200, indexable, broken hero image). `getAllProjects()` also reads the folder, and five call sites filter `status !== 'placeholder'` by hand.

### 3.2 Where

`lib/content.ts`, `app/[locale]/work/[slug]/page.tsx`.

### 3.3 How

**a)** In `lib/content.ts`, inside `getAllProjects`, replace

```ts
  const dirs = fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => fs.statSync(path.join(PROJECTS_DIR, f)).isDirectory());
```

with

```ts
  // Folders starting with "_" are templates, never projects.
  const dirs = fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => !f.startsWith('_') && fs.statSync(path.join(PROJECTS_DIR, f)).isDirectory());
```

**b)** In `lib/content.ts`, replace the body of `getAllProjectSlugs`:

```ts
export function getAllProjectSlugs(): string[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => fs.statSync(path.join(PROJECTS_DIR, f)).isDirectory());
}
```

with

```ts
export function getAllProjectSlugs(): string[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => !f.startsWith('_') && fs.statSync(path.join(PROJECTS_DIR, f)).isDirectory());
}
```

**c)** In `app/[locale]/work/[slug]/page.tsx`, make the route list explicit about placeholders too. Replace

```ts
export function generateStaticParams() {
  const slugs = getAllProjectSlugs();
```

with

```ts
export function generateStaticParams() {
  const slugs = getAllProjectSlugs().filter((slug) => getProjectMeta(slug)?.status !== 'placeholder');
```

(`getProjectMeta` is already imported in that file.) Leave the existing `status !== 'placeholder'` filters elsewhere alone; phase 2 deletes them with the folder.

### 3.4 Acceptance

- `ls out/en/work/ | grep _placeholder` prints nothing; same for `out/id/work/`.
- `out/sitemap.xml` has no `_placeholder`.
- `http://127.0.0.1:4173/en/work/_placeholder/` returns the 404 page.
- The number of case-study folders is 57 per locale: `ls -d out/en/work/*/ | wc -l` prints `57`.

### 3.5 Verify

```bash
npm run build && ls -d out/en/work/*/ | wc -l && ls out/en/work | grep -c _placeholder
```

Expected `57`, then `0`.

---

## Task 4 — The card morph from a scrolled page (commit 4)

### 4.1 What

`app/globals.css` sets `html { scroll-behavior: smooth; }`. Next 16 no longer forces instant scrolling during route changes unless `<html>` carries `data-scroll-behavior="smooth"` (see the upgrade guide you read). Measured today: clicking a card at scrollY 2400 on `/en/lab/` smooth-scrolls the case study from 2400 to 0 over about 0.9 s while the 420 ms morph runs, so the morph lands in the wrong place.

### 4.2 Where

`app/[locale]/layout.tsx`.

### 4.3 How

Replace

```tsx
    <html
      lang={locale}
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`}
    >
```

with

```tsx
    // data-scroll-behavior: Next 16 only switches the CSS smooth scroll off
    // during navigation when this is set, so route changes jump to the top
    // instantly and the card → case-study morph lands where it should.
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`}
    >
```

(If `01-foundations` has already renamed the font variables in your branch, keep its `className` and only add the attribute.) The 404 page in Task 8 sets the same attribute.

### 4.4 Acceptance

On the built site at 1440×900: open `/en/lab/`, `window.scrollTo(0, 2400)`, click the first card visible in the viewport. The case study opens at `scrollY === 0` within 100 ms of the URL change, and the screenshot morphs into the case-study hero. In-page anchor links (the case-study table of contents) still scroll smoothly.

### 4.5 Verify

```bash
NODE_PATH="$PW/node_modules" node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4173/en/lab/"); await p.evaluate(() => window.scrollTo(0, 2400)); await p.waitForTimeout(400);
  const href = await p.evaluate(() => [...document.querySelectorAll("a[href*=\"/work/\"]")].find((a) => { const r = a.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight; }).getAttribute("href"));
  await p.click(`a[href="${href}"]`); await p.waitForURL("**" + href); await p.waitForTimeout(100);
  console.log(href, "scrollY after 100 ms:", await p.evaluate(() => scrollY));
  await b.close();
})();'
```

Expected: `scrollY after 100 ms: 0`.

---

## Task 5 — Printed CV keeps its name and contacts (commit 5)

### 5.1 What

The print stylesheet hides every `<header>`, including the CV's own name-and-contact block (`app/[locale]/cv/page.tsx`). `break-inside: avoid` on every `section` and `article` pushes whole sections to new pages, so `/en/cv/` prints as 6 A4 pages with page 1 nearly empty. The `bg-deck-2` skill chips print as dark boxes when "background graphics" is on, the CV wrapper keeps its 112 px top padding, and the `a[href^='http']::after` URL suffix would duplicate the contact links once the header prints.

### 5.2 Where

`components/Header.tsx`, `components/Footer.tsx`, `app/globals.css`, `app/[locale]/cv/page.tsx`.

### 5.3 How

**a)** Give the site chrome ids. In `components/Header.tsx` replace

```tsx
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-line bg-navy/90 backdrop-blur-sm">
```

with

```tsx
    <header id="site-header" className="fixed top-0 left-0 right-0 z-50 border-b border-line bg-navy/90 backdrop-blur-sm">
```

In `components/Footer.tsx` replace

```tsx
    <footer className="mt-24 border-t border-line">
```

with

```tsx
    <footer id="site-footer" className="mt-24 border-t border-line">
```

(If `01-foundations` already changed these class lists, add only the `id` attribute.)

**b)** In `app/globals.css`, inside `@media print`, replace

```css
  /* Chrome and nav aren't useful on paper. */
  header,
  footer,
  .print-hide {
    display: none !important;
  }

  main {
    padding-top: 0 !important;
  }
```

with

```css
  /* The site's own chrome isn't useful on paper. Only the site header and
     footer: a page's <header> (the CV's name and contacts, a case study's
     title) must print. */
  #site-header,
  #site-footer,
  .print-hide {
    display: none !important;
  }

  main,
  [class*='pt-page-top'] {
    padding-top: 0 !important;
  }
```

**c)** In the same block, add `bg-deck` to the flattened fills. Replace

```css
  [class*='bg-navy'],
  [class*='bg-gold'],
  [class*='bg-cream'] {
```

with

```css
  [class*='bg-navy'],
  [class*='bg-deck'],
  [class*='bg-gold'],
  [class*='bg-cream'] {
```

**d)** Stop keeping whole sections together. Replace

```css
  section,
  article,
  li {
    break-inside: avoid;
  }
```

with

```css
  /* Keep single entries whole; let sections flow across pages. */
  li,
  figure,
  tr {
    break-inside: avoid;
  }
```

**e)** Don't append URLs to links whose text already is the URL. After the `a[href^='http']::after { … }` rule (still inside `@media print`), add

```css
  .print-no-href a::after {
    content: none !important;
  }
```

**f)** In `app/[locale]/cv/page.tsx`, replace

```tsx
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
```

with

```tsx
            <ul className="print-no-href mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
```

### 5.4 Acceptance

- Printing `/en/cv/` and `/id/cv/` to A4 (Chrome, default margins, background graphics on and off): page 1 starts with the name "Andi Fathul Mukminin", the headline line and the four contact links, each shown once.
- Total length is 4 A4 pages or fewer in both locales (today 6).
- No dark fills anywhere on paper.
- Case studies still print their title and tagline (`/en/work/aksara/`), and the site header and footer are absent on every printed page.

### 5.5 Verify

```bash
NODE_PATH="$PW/node_modules" node -e '
const { chromium } = require("playwright"); const fs = require("fs");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const l of ["en","id"]) {
    await p.goto(`http://127.0.0.1:4173/${l}/cv/`); await p.emulateMedia({ media: "print" });
    const pdf = await p.pdf({ format: "A4", printBackground: true });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    console.log(l, "pages:", pages, "| name visible:", await p.isVisible("article header h1"));
  }
  await b.close();
})();'
```

Expected: `pages:` ≤ 4 and `name visible: true` for both locales.

---

## Task 6 — Touch targets of at least 44 px in header and footer (commit 6)

### 6.1 What

Measured at 390 px: hamburger 20×20, search trigger 37×36, logo link 138×32, footer links 20 px tall, EN/ID links 25 px wide. At 1440 px: nav links 20 px tall, the Contact button 36 px. The `touch` spacing token (`--spacing-touch: 2.75rem`, 44 px) already exists, so `min-h-touch` and `min-w-touch` are available.

### 6.2 Where and how

**a)** `components/Header.tsx`, logo link. Replace

```tsx
          className="group flex items-center gap-2.5 font-heading text-lead font-normal text-cream transition-colors hover:text-gold"
```

with

```tsx
          className="group flex min-h-touch items-center gap-2.5 font-heading text-lead font-normal text-cream transition-colors hover:text-gold"
```

**b)** `components/Header.tsx`, Contact button. Replace

```tsx
            className="inline-flex h-9 items-center rounded-control bg-gold px-4 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
```

with

```tsx
            className="inline-flex min-h-touch items-center rounded-control bg-gold px-4 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
```

(The desktop nav links got `inline-flex min-h-touch items-center` in Task 2b.)

**c)** `components/Header.tsx`, menu toggle. Replace

```tsx
          className="md:hidden rounded text-text-muted hover:text-cream transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
```

with

```tsx
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded text-text-muted hover:text-cream transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
```

**d)** `components/CommandPalette.tsx`, trigger button. Replace

```tsx
        className="inline-flex h-9 items-center gap-2 rounded-control border border-line-strong px-2.5 text-sm text-text-muted transition-colors hover:border-edge-strong hover:text-cream"
```

with

```tsx
        className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-control border border-line-strong px-2.5 text-sm text-text-muted transition-colors hover:border-edge-strong hover:text-cream"
```

**e)** `components/LocaleSwitcher.tsx`. Replace both class strings:

```tsx
                  ? 'min-h-touch inline-flex items-center px-1 text-gold font-medium'
                  : 'min-h-touch inline-flex items-center px-1 text-text-subtle hover:text-cream transition-colors'
```

with

```tsx
                  ? 'min-h-touch min-w-touch inline-flex items-center justify-center px-1 text-gold font-medium'
                  : 'min-h-touch min-w-touch inline-flex items-center justify-center px-1 text-text-subtle hover:text-cream transition-colors'
```

**f)** `components/Footer.tsx`. Both link classes are the same string. Replace every occurrence (2) of

```tsx
className="w-fit text-sm text-text-muted transition-colors hover:text-cream"
```

with

```tsx
className="inline-flex min-h-touch w-fit items-center text-sm text-text-muted transition-colors hover:text-cream"
```

and, because each link is now 44 px tall, replace both occurrences of `flex flex-col gap-2.5` with `flex flex-col`. This also changes the spacing of the social-links column (the external links), not only the nav column; say so in the PR description. Also give the footer nav a name: replace `<nav className="flex flex-col">` (after the previous edit) with `<nav aria-label={t('links_title')} className="flex flex-col">`.

If `01-foundations` renamed colour utilities in these strings (for example `text-text-muted` → `text-muted`), apply the same structural change to the new strings: add `min-h-touch`/`min-w-touch`/`h-11 w-11` and `inline-flex items-center`, change nothing else.

### 6.3 Acceptance

Every link and button inside `#site-header` and `#site-footer` measures at least 44 px in both dimensions where the table says so, at 390 px and 1440 px, in EN and ID:

| Control | Min height | Min width |
| --- | --- | --- |
| Logo link, nav links, Contact, footer links | 44 | — |
| Menu toggle, search trigger, EN, ID | 44 | 44 |

The header stays 64 px tall; nothing wraps at 360 px in ID.

### 6.4 Verify

```bash
NODE_PATH="$PW/node_modules" node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1440]) for (const l of ["en","id"]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } }); await p.goto(`http://127.0.0.1:4173/${l}/`);
    const bad = await p.$$eval("#site-header a, #site-header button, #site-footer a", (els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 20), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((r) => r.h < 44));
    console.log(w, l, bad.length ? bad : "ok"); await p.close();
  }
  await b.close();
})();'
```

Expected: `ok` four times.

---

## Task 7 — Contact time zone is WITA (commit 7)

### 7.1 What

`contact.body` says "WIB, UTC+7". The owner is in Nusantara / Balikpapan, East Kalimantan (the site's own `cv.location`), which is WITA, UTC+8 (IANA `Asia/Makassar`).

### 7.2 Where and how

`messages/en.json`, key `contact.body`. Replace

```json
    "body": "Email or WhatsApp is fastest. I'm in Indonesia (WIB, UTC+7) and usually reply within one working day.",
```

with

```json
    "body": "Email or WhatsApp is fastest. I’m in Nusantara (WITA, UTC+8) and usually reply within one working day.",
```

`messages/id.json`, key `contact.body`. Replace

```json
    "body": "Email atau WhatsApp paling cepat. Saya berada di Indonesia (WIB, UTC+7) dan biasanya membalas dalam satu hari kerja.",
```

with

```json
    "body": "Email atau WhatsApp paling cepat. Saya berada di Nusantara (WITA, UTC+8) dan biasanya membalas dalam satu hari kerja.",
```

Do **not** change "02:00 WIB" in `content/projects/dashboard-sakti/en.mdx` and "02.00 WIB" in `id.mdx`: that is the schedule of a job that runs against a Jakarta ministry system, a fact from the project, not the owner's time zone.

### 7.3 Acceptance and verify

```bash
grep -rn "UTC+7" messages/ ; grep -c "WITA, UTC+8" messages/en.json messages/id.json
```

Expected: no `UTC+7` line; `1` for each file. `/en/contact/` and `/id/contact/` show the new sentence.

---

## Task 8 — A styled, bilingual 404 (commit 8)

### 8.1 What

There is no 404 page, and `app/layout.tsx` returns bare children, so `out/404.html` has no doctype, `<html>` or `<body>`: a white quirks-mode page in English only. GitHub Pages serves this one file for every unknown URL. Next 16 supports `app/global-not-found.tsx` behind `experimental.globalNotFound`; a probe build confirmed it writes a full `out/404.html`. (Do not create `app/not-found.tsx` or `app/page.tsx`.)

This is the minimal version: current tokens, system fonts, both languages on one page, no locale context. `03-chrome.md` Task 7 restyles it with the new design.

### 8.2 Where

`next.config.ts`, new `app/global-not-found.tsx`.

### 8.3 How

**a)** `next.config.ts`. Replace

```ts
  experimental: {
    viewTransition: true,
  },
```

with

```ts
  experimental: {
    viewTransition: true,
    // app/global-not-found.tsx becomes out/404.html, which GitHub Pages
    // serves for every unknown URL.
    globalNotFound: true,
  },
```

**b)** Create `app/global-not-found.tsx`:

```tsx
import './globals.css';
import type { Metadata } from 'next';

/**
 * The one 404 for the whole static export. It renders outside every layout,
 * so it has no locale, no next-intl and no next/font: both languages sit on
 * one page and the type falls back to system faces. It must return a full
 * <html> document.
 */
export const metadata: Metadata = {
  title: 'Page not found · Halaman tidak ditemukan — AFM Studio',
  robots: { index: false, follow: true },
};

const SERIF = '[font-family:Georgia,"Times_New_Roman",serif]';

export default function GlobalNotFound() {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="[font-family:system-ui,-apple-system,'Segoe_UI',sans-serif]">
        <main className="mx-auto flex min-h-dvh max-w-doc flex-col justify-center px-gutter py-section">
          <p className="mb-6 text-meta text-text-subtle [font-family:ui-monospace,monospace]">404</p>

          <h1 className={`mb-4 text-h1 font-normal text-cream ${SERIF}`}>Page not found</h1>
          <p className="mb-10 max-w-prose text-lead text-text-muted">
            There’s no page at this address. The work and the lab are one click away.
          </p>

          <div lang="id" className="mb-12 border-t border-line pt-8">
            <p className={`mb-3 text-h3 font-normal text-cream ${SERIF}`}>Halaman tidak ditemukan</p>
            <p className="max-w-prose text-body text-text-muted">
              Tidak ada halaman di alamat ini. Karya dan lab tinggal satu klik.
            </p>
          </div>

          <nav aria-label="Pages · Halaman" className="flex flex-wrap gap-3">
            <a
              href="/en/"
              className="inline-flex min-h-touch items-center rounded-control bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-gold/90"
            >
              Home
            </a>
            <a
              href="/id/"
              lang="id"
              className="inline-flex min-h-touch items-center rounded-control border border-edge px-5 text-sm text-cream transition-colors hover:border-edge-strong"
            >
              Beranda
            </a>
            <a
              href="/en/work/"
              className="inline-flex min-h-touch items-center px-3 text-sm text-text-muted transition-colors hover:text-cream"
            >
              Government work
            </a>
            <a
              href="/en/lab/"
              className="inline-flex min-h-touch items-center px-3 text-sm text-text-muted transition-colors hover:text-cream"
            >
              Lab
            </a>
          </nav>
        </main>
      </body>
    </html>
  );
}
```

Copy follows VOICE.md: plain, no apology, curly apostrophe written in source. "Home" / "Beranda" is the only primary action, so only one gold fill is on screen.

### 8.4 Acceptance

- `head -c 120 out/404.html` starts with `<!DOCTYPE html><html lang="en"`.
- `out/404.html` contains `noindex` and a `<link rel="stylesheet"`.
- `http://127.0.0.1:4173/en/nope/` (python's server doesn't serve 404.html, so open `http://127.0.0.1:4173/404.html` directly): navy page, cream text, both languages, four links that each reach a real page, every link at least 44 px tall.
- No horizontal scroll at 360 px.

### 8.5 Verify

```bash
npm run build && head -c 120 out/404.html && grep -c noindex out/404.html
```

---

## Done when

- [ ] The ten private images are gone from the tree (or replaced with blurred versions the owner approved), and so is Dashboard SAKTI `5_Log Aktivitas.webp` (default, pending the owner's review). `MOBILE_SSO_INTEGRATION.md` is untracked, and wa-scrum-bot renders without a hero.
- [ ] The PR description holds the optional history-purge block from 1.4, the two dashboard-sakti questions (screen 5, the email on screen 2) and the note on the footer spacing (6.2f).
- [ ] Desktop and mobile nav mark the current page and the right track on case studies (table 2.4).
- [ ] `/work/_placeholder/` is not built in either locale; 57 case studies per locale.
- [ ] Clicking a card from a scrolled `/en/lab/` opens the case study at the top with the morph intact.
- [ ] `/en/cv/` and `/id/cv/` print with the name block on page 1, in at most 4 A4 pages.
- [ ] Every header and footer control is at least 44 px (6.4 prints `ok` four times).
- [ ] Contact says WITA, UTC+8 in EN and ID.
- [ ] `out/404.html` is a full, styled, bilingual, noindex document.
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false` and `npm run build` pass.

## Commits

One commit per task, in this order, on `redesign/00-privacy-and-fixes`:

```
fix(privacy): remove screenshots that show colleagues' names and NIP numbers
fix(nav): mark the current page and the case study's own track
fix(work): stop publishing the _placeholder case study
fix(nav): jump to the top on navigation so the card morph lands
fix(cv): keep the name and contacts on the printed CV
fix(a11y): 44 px touch targets in the header and footer
fix(contact): Nusantara is on WITA, UTC+8
feat(404): a styled bilingual not-found page
```

The first commit's body lists the deleted files and says: "Removed files remain in git history; purging it is the owner's decision (see PR)." End each message with the attribution lines your session requires. Open one PR; the owner merges (merging to `main` deploys).

## Hand-off notes

- **Not done here, by design:** the rewrite of the "Design tokens" and "Typography" sections of `CLAUDE.md` and the matching parts of `DESIGN.md` and `PRODUCT.md`. That's in `01-foundations.md`.
- `01-foundations` renames colour utilities and font variables. Check its edits against the classes this phase touched (Header, Footer, LocaleSwitcher, CommandPalette, globals.css print block); the `id="site-header"` / `id="site-footer"` hooks and the `#site-header` / `#site-footer` print selectors must survive. The print block's `[class*='bg-navy']` / `bg-deck` / `text-cream` substring selectors must be updated to the new token names there.
- `app/global-not-found.tsx` uses literal system font stacks on purpose (no `next/font` outside the locale layout). The phase that restyles the 404 can load the new fonts there with `next/font` and must keep `data-scroll-behavior="smooth"` and `robots: noindex`.
- wa-scrum-bot now has `"heroImage": ""`. `02-content-model.md` migrates it to `media.hero: null` and draws the generated `PrivateCover`.
- The privacy sign-off for the 8 government projects that still have screens (aksara, daily-taqwa, dashboard-sakti, ekiosk, emonev, jdih, jejak-penanaman, lantara) is an owner input (OWNER-INPUTS.md, A3). Phase 2 records it as `media.privacyReviewed` and makes the build enforce it.
- The Header still compares against the palette's `projects` prop to find a case study's track. Phase 2 removes that prop (the palette index moves to a JSON route) and passes a small `govSlugs` list instead; `currentFor()` keeps the same logic.
