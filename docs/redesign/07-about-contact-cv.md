# Phase 7 — About, Contact and CV from one profile

**Goal.** Give every fact about Fathul one home (`lib/profile.ts` for facts, the `profile` and `cv` message namespaces for copy) and feed About, Contact, the CV, the back cover and the JSON-LD from it. About becomes a dated career page with a sticky fact sheet; Contact leads with prefilled drafts and the live time in Nusantara; `/cv` becomes a two-page résumé on screen and on paper, with the name and contacts always on page 1.

- **Depends on:** 00, 08 Part A, 01, 02, 03, 04, 05 and 06, all merged (README order: this phase starts after 06 is merged). It uses 01's tokens and `components/ui/*`, 02's `statusOf`, `getStackUsage`, `content/stack.json`, `getSelectedProjects` and `HoverPrefetchLink`, 03's `StatusMark`, `LocalTime`, `CopyButton`, back cover, header and its `contact.*` keys, 04's `lib/career.ts` and home page, and 08 Part A's Playwright devDependency and `scripts/qa/lib.mjs`.
- **Branch:** `redesign/07-about-contact-cv`
- **Files touched:**
  - new: `lib/profile.ts`, `lib/profile.server.ts`, `components/about/BioToggle.tsx`, `scripts/cv-pdf.mjs`
  - rewritten: `app/[locale]/about/page.tsx`, `app/[locale]/contact/page.tsx`, `app/[locale]/cv/page.tsx`, `lib/career.ts` (04's file; only its input parsing changes, CONTRACTS §5.1), `components/StackUsageList.tsx`
  - edited: `lib/site.ts`, `lib/content.ts`, `content/stack.json`, `app/[locale]/layout.tsx` (JSON-LD, the header's availability), `app/[locale]/page.tsx` (the home availability line), `components/LocalTime.tsx` (time zone from `PROFILE`), `app/globals.css`, `messages/en.json`, `messages/id.json`, `package.json`, `.gitignore`; any component that still hard-codes a contact fact (Task 7)
  - not created (CONTRACTS §9): `components/StatusMark.tsx` and `components/LocalTime.tsx` exist from 03; there is no `LocalTimeLine`. `CONTACT.whatsappDisplay` and the `contact.reply_line`, `contact.wa_aside`, `contact.cv_view` and `contact.cv_pdf` keys exist from 03: this phase reads them and never redefines them.
- **Size:** M–L (1.5 days). Five commits.

---

## Before you start

1. Read `CLAUDE.md`, `AGENTS.md`, `VOICE.md` (all of "Site-level copy"), `docs/redesign/README.md`, `docs/redesign/CONTRACTS.md` (it wins over this file on any shared name, prop or key), `docs/redesign/DESIGN-SPEC.md` §6.6–6.8 and §11, and this file to the end. Where DESIGN-SPEC §6.6–6.8 and this file differ (for example the About portrait caption, `about.h_before`), this file wins.
2. Read the files you will replace or edit: `app/[locale]/about/page.tsx`, `app/[locale]/contact/page.tsx`, `app/[locale]/cv/page.tsx`, `app/[locale]/page.tsx` (home, from 04), `app/[locale]/layout.tsx`, `lib/career.ts` (from 04), `lib/site.ts`, `lib/content.ts` (`getStackUsage`, `canonicalTech`), `lib/project.ts` (`statusOf`, `formatTimeframe`), `content/stack.json`, `components/CopyButton.tsx`, `components/LocalTime.tsx`, `components/StatusMark.tsx`, `components/StackUsageList.tsx`, `components/PrintButton.tsx`, and `components/BackCover.tsx` (03).
3. `git switch main && git pull && git switch -c redesign/07-about-contact-cv`.
4. Baseline (all must pass; save the output):

```bash
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

5. **Who reads `cv.experience`, `cv.location` and `home.hero.availability` today?** Run
   ```bash
   grep -rn "experience\|hero.availability\|'location')" app components lib --include=*.tsx --include=*.ts
   ```
   After 06 the expected readers are: `app/[locale]/cv/page.tsx` (rewritten in Task 6), `app/[locale]/page.tsx` (home: `careerRoles(tcvEn.raw('experience') …)` and `availability={t('hero.availability')}`), `app/[locale]/layout.tsx` (`availability={th('hero.availability')}` for the header). Task 2.8 switches `lib/career.ts` to the structured entries in the same commit as the message change (CONTRACTS §5.1); Task 7.2b switches the two availability readers. Any other reader you find: stop and write it in the PR description.
6. **Shared pieces this file calls** (CONTRACTS §2–§4; all from earlier phases, none created here). Imports are exactly these; never add a prop:

| Piece | Import | Called here as |
| --- | --- | --- |
| `Container` (01) | `import { Container } from '@/components/ui/Container'` | `<Container className>`: renders `mx-auto max-w-page px-gutter` |
| `Button` (01) | `import { Button } from '@/components/ui/Button'` | `<Button href variant="primary"\|"secondary" download? aria-label?>`: `<a>` for `mailto:`, `https:` and file URLs, locale `Link` for `/…`; 44 px min height |
| `Sheet` (01) | `import { Sheet } from '@/components/ui/Sheet'` | `<Sheet className>`: `bg-sheet border border-line` |
| `TextLink` (01) | `import { TextLink } from '@/components/ui/TextLink'` | `<TextLink href className>`: an underlined ink link |
| `statusOf` (02) | `import { statusOf } from '@/lib/project'` | `const s = statusOf(p, locale)`; render `s.label` (already localised; it is the `statusNote` when there is one). There is no `labelKey` and no `work.status_*` key |
| `StatusMark` (03) | `import StatusMark from '@/components/StatusMark'` | `<StatusMark status={s.key} label={s.label} />`: never the whole status object |
| `LocalTime` (03) | `import LocalTime from '@/components/LocalTime'` | inside `t.rich(…, { clock: () => <LocalTime locale={locale} /> })`. It renders an empty `<time>` on the server and fills it after hydration |
| `CopyButton` (03) | `import CopyButton from '@/components/CopyButton'` | `{ value, copyLabel, copiedLabel, announcement, failedLabel?, tone? }`; `tone` defaults to `'paper'`, so pages don't pass it |
| `HoverPrefetchLink` (02) | `import HoverPrefetchLink from '@/components/HoverPrefetchLink'` | like a locale `Link`, without `prefetch` |

7. Tokens (CONTRACTS §1). `text-prose` is the **colour** `--color-prose`; the prose **size** is `text-reading` (19 → 20 px, its own line height 1.66). There is no `--text-prose` and no `--container`: never write either. Widths: `max-w-page` (via `Container`), `max-w-doc` (48 rem: the CV sheet), `max-w-measure` (40 rem: reading width). Type sizes used here: `text-display`, `text-standfirst`, `text-reading`, `text-h2`, `text-h4`, `text-lead`, `text-body`, `text-ui`, `text-small`, `text-label`. Radius: `rounded-control`. Never write an old alias name (`text-text-*`, `gold`, `navy`, `cream`, `text-meta`, `max-w-prose` …).

Validate on the built site only (`npm run build`, then `python3 -m http.server 4173 -d out`). Browser snippets use the repo's Playwright (08 Part A): run them from the repo root with plain `node`, never with a `NODE_PATH=` prefix. If `chromium.launch()` says the executable doesn't exist, run `npx playwright install chromium` once.

---

## Task 1 — One profile source (commit 1)

### 1.1 What

- `lib/profile.ts`: the facts (name, employer, time zone, channels, CV file, portrait, school, languages, address) and pure helpers (career dates, overlap, `mailto:`/`wa.me` builders, JSON-LD). No `fs`, no next-intl, so client components may import it.
- `lib/profile.server.ts`: `getProfile(locale)` joins the facts with the localised copy from messages (`profile.*`, `cv.experience`, `cv.education`, `cv.languages`). Server components only.
- `lib/site.ts`: `CONTACT`, `SOCIALS` and `PERSON` become views of `PROFILE`, so every existing import keeps working and can't drift.
- The layout's JSON-LD comes from `personJsonLd()` and gains address, alumni, languages and telephone.

### 1.2 How

**a)** Create `lib/profile.ts`:

```ts
/**
 * The one source of facts about Fathul: channels, time zone, employer, CV
 * file, school. Pure (no fs, no next-intl), so client components can import
 * it. Localised copy (headline, location, availability, career text) lives in
 * messages; lib/profile.server.ts joins the two for server components.
 * lib/site.ts re-exports CONTACT / SOCIALS / PERSON from here.
 */
import type { CvEntry } from './career';
import { formatTimeframe } from './project';

export const PROFILE = {
  name: 'Andi Fathul Mukminin',
  jobTitle: 'Fullstack Developer',
  employer: {
    name: 'Otorita IKN',
    legalName: 'Otorita IKN (Nusantara Capital Authority)',
    url: 'https://ikn.go.id',
  },
  /** IANA zone for Nusantara, East Kalimantan: WITA, UTC+8. */
  timeZone: 'Asia/Makassar',
  email: 'officialandifathul@gmail.com',
  /** International format, no + or leading 0 (wa.me needs this form). */
  whatsapp: '6281355056456',
  /** How the number is printed. Always rendered with white-space: nowrap. */
  whatsappDisplay: '+62 813-5505-6456',
  linkedin: 'https://linkedin.com/in/andifathulmukminin',
  github: 'https://github.com/andifathulms',
  tiktok: 'https://tiktok.com/@nusantaramapper',
  /** The PDF résumé, served as-is from public/. /cv is the web version. */
  cvPdf: '/CV_Andi_Fathul_Mukminin_Salahuddin.pdf',
  portrait: '/images/about/photo.jpg',
  school: 'Politeknik Negeri Padang',
  knowsLanguage: ['id', 'en'],
  address: { locality: 'Nusantara', region: 'East Kalimantan', country: 'ID' },
} as const;

/**
 * One cv.experience entry as written in messages/{en,id}.json. The shape is
 * defined once, in lib/career.ts (CONTRACTS §5.1): key, role, org, start
 * (YYYY-MM), end (YYYY-MM or "ongoing"), place, mode, unit?, title? (the
 * civil-service title: on the CV, not on About), body, points.
 */
export type CareerEntryMessage = CvEntry;

export interface CareerEntry extends CareerEntryMessage {
  /** "Jun 2025 – present", "Des 2021 – Mei 2025" */
  range: string;
  current: boolean;
  /** Org of another role that overlaps this one, or null. Shown honestly. */
  alongside: string | null;
}

const monthKey = (ym: string) => (ym === 'ongoing' ? '9999-12' : ym.slice(0, 7));

export function buildCareer(raw: CareerEntryMessage[], locale: string): CareerEntry[] {
  return raw.map((r) => {
    const other = raw.find(
      (o) => o.key !== r.key && monthKey(o.start) <= monthKey(r.end) && monthKey(r.start) <= monthKey(o.end)
    );
    return {
      ...r,
      range: formatTimeframe({ start: r.start, end: r.end }, locale),
      current: r.end === 'ongoing',
      alongside: other ? other.org : null,
    };
  });
}

/** Earliest start year across the career, e.g. 2021. */
export function careerStartYear(raw: Pick<CareerEntryMessage, 'start'>[]): number {
  return Math.min(...raw.map((r) => Number(r.start.slice(0, 4))));
}

export function mailtoHref(subject: string, body?: string): string {
  return `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}

export function whatsappHref(text: string): string {
  return `https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** schema.org Person for the layout's JSON-LD. */
export function personJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PROFILE.name,
    jobTitle: PROFILE.jobTitle,
    email: `mailto:${PROFILE.email}`,
    telephone: `+${PROFILE.whatsapp}`,
    url: siteUrl,
    image: `${siteUrl}${PROFILE.portrait}`,
    worksFor: { '@type': 'GovernmentOrganization', name: PROFILE.employer.legalName, url: PROFILE.employer.url },
    address: {
      '@type': 'PostalAddress',
      addressLocality: PROFILE.address.locality,
      addressRegion: PROFILE.address.region,
      addressCountry: PROFILE.address.country,
    },
    alumniOf: { '@type': 'CollegeOrUniversity', name: PROFILE.school },
    knowsLanguage: [...PROFILE.knowsLanguage],
    sameAs: [PROFILE.github, PROFILE.linkedin, PROFILE.tiktok],
  };
}
```

`formatTimeframe` is phase 2's (`lib/project.ts`, client-safe): `{start:'2025-06', end:'ongoing'}` → "Jun 2025 – present" / "Jun 2025 – sekarang".

**b)** Create `lib/profile.server.ts`:

```ts
/**
 * getProfile(locale): PROFILE facts + the localised copy from messages.
 * Server components only (next-intl/server). Client components get strings
 * as props, or import the facts from lib/profile.ts.
 */
import { getTranslations } from 'next-intl/server';
import { buildCareer, PROFILE, type CareerEntryMessage } from './profile';

export async function getProfile(locale: string) {
  const tp = await getTranslations({ locale, namespace: 'profile' });
  const tc = await getTranslations({ locale, namespace: 'cv' });
  return {
    ...PROFILE,
    headline: tp('headline'),
    location: tp('location'),
    timezoneLabel: tp('timezone'),
    availability: tp('availability'),
    directorate: tp('directorate'),
    career: buildCareer(tc.raw('experience') as CareerEntryMessage[], locale),
    education: tc('education'),
    languages: tc('languages'),
  };
}

export type Profile = Awaited<ReturnType<typeof getProfile>>;
```

**c)** `lib/site.ts`. Add `import { PROFILE } from './profile';` at the top. Then replace the three declarations `export const CONTACT = { … };`, `export const SOCIALS = [ … ] as const;` and `export const PERSON = { … };` (with their comments, whatever their current bodies) with the block below. `CONTACT` keeps every field it has today, including the `whatsappDisplay` that 03 added (CONTRACTS §6); only the source of the values moves to `PROFILE`, so every existing `CONTACT.*` reader keeps compiling. If today's `CONTACT` has a field the block doesn't list, add it as `name: PROFILE.<same fact>` (or keep its literal and name it in the PR).

```ts
// Contact channels, social links and the JSON-LD person are views of
// lib/profile.ts, so a changed number or address is edited in one place.
export const CONTACT = {
  email: PROFILE.email,
  whatsapp: PROFILE.whatsapp,
  whatsappDisplay: PROFILE.whatsappDisplay,
  linkedin: PROFILE.linkedin,
  github: PROFILE.github,
  cvPdf: PROFILE.cvPdf,
};

export const SOCIALS = [
  { label: 'LinkedIn', href: PROFILE.linkedin, icon: 'linkedin' },
  { label: 'GitHub', href: PROFILE.github, icon: 'github' },
  { label: 'TikTok', href: PROFILE.tiktok, icon: 'tiktok' },
  { label: 'Email', href: `mailto:${PROFILE.email}`, icon: 'email' },
] as const;

export const PERSON = {
  name: PROFILE.name,
  jobTitle: PROFILE.jobTitle,
  worksFor: PROFILE.employer.legalName,
  email: PROFILE.email,
  sameAs: [PROFILE.github, PROFILE.linkedin, PROFILE.tiktok],
};
```

Keep `SITE_URL`, `SITE_NAME` and `routeMetadata` unchanged.

**d)** `app/[locale]/layout.tsx`. Add `import { personJsonLd } from '@/lib/profile';`. Replace the whole `const jsonLd = { … };` declaration with:

```ts
  const jsonLd = personJsonLd(SITE_URL);
```

If `PERSON` is then unused in the layout, remove it from the `@/lib/site` import.

### 1.3 Acceptance

Check this after Task 2.8. Until 2.8 replaces 04's `CvEntry`, `lib/profile.ts` compiles against the old `{ role, org, meta }` shape and `tsc` reports errors in `buildCareer`. That is expected mid-task; don't work around it.

- `npx tsc --noEmit --incremental false` passes.
- After `npm run build`: `grep -o '"alumniOf":{[^}]*}' out/en/index.html` prints `"alumniOf":{"@type":"CollegeOrUniversity","name":"Politeknik Negeri Padang"}`; `grep -c '"addressRegion":"East Kalimantan"' out/id/about/index.html` prints `1`.

**Commit 1** (made after Task 2, which continues it: Tasks 1, 2 and 2.8 go in one commit so the home career record never meets entries without a parser): `refactor(profile): one profile source for contact facts, career dates and JSON-LD`

---

## Task 2 — Messages (commit 1, continued)

Every new key in EN and ID. Curly quotes and apostrophes are written in the source.

### 2.1 New `profile` namespace

This phase owns the `profile` namespace (CONTRACTS §5); no earlier phase adds it. Add the object after `"footer"` in each file.

EN:

```json
  "profile": {
    "headline": "Fullstack developer at Otorita IKN",
    "location": "Nusantara, East Kalimantan",
    "timezone": "WITA, UTC+8",
    "availability": "Open to full-time roles and select freelance work.",
    "directorate": "Directorate of Data and Artificial Intelligence"
  },
```

ID:

```json
  "profile": {
    "headline": "Fullstack developer di Otorita IKN",
    "location": "Nusantara, Kalimantan Timur",
    "timezone": "WITA, UTC+8",
    "availability": "Terbuka untuk posisi full-time dan proyek freelance tertentu.",
    "directorate": "Direktorat Data dan Kecerdasan Buatan"
  },
```

### 2.2 `cv.experience` gets structured dates

Replace the whole `"experience": [ … ]` array inside `"cv"` in `messages/en.json` with:

```json
    "experience": [
      {
        "key": "oikn",
        "role": "Fullstack developer",
        "org": "Otorita IKN (Nusantara Capital Authority)",
        "start": "2025-06",
        "end": "ongoing",
        "place": "Nusantara",
        "mode": "on-site",
        "unit": "Directorate of Data and Artificial Intelligence",
        "title": "civil service title: Junior Policy Analyst",
        "body": "I build and run the digital platforms for Indonesia's new capital. The government systems below are this role's work. Beyond them:",
        "points": [
          "Implemented Portal Data IKN (satudata.ikn.go.id), a CKAN open data portal with Solr search, Keycloak single sign-on and statistical metadata aligned to the BPS SIRuSa national standard.",
          "Run production operations for the official IKN website (ikn.go.id), a vendor-built Next.js and Payload CMS platform, on GCP with Nginx, PM2, Docker and Cloudflare.",
          "Wrote the Naskah Urgensi for an OIKN regulation on application governance, which makes the Directorate the technical review gate for application development across the Authority."
        ]
      },
      {
        "key": "kubikasi",
        "role": "Software developer",
        "org": "Kubikasi",
        "start": "2021-12",
        "end": "2025-05",
        "place": "South Jakarta",
        "mode": "hybrid",
        "body": "A logistics company offering truck rental and freight distribution, run on an in-house transportation management system.",
        "points": [
          "Built the backend and frontend of the TMS in Django: booking, fleet dispatch and shipment tracking for large-goods distribution across Jakarta.",
          "Built and maintained the REST API behind the customer web app and the internal operations tools.",
          "Implemented order, booking and tracking flows that give customers clear pricing and live shipment status."
        ]
      },
      {
        "key": "platon",
        "role": "Python developer (contract)",
        "org": "Platon",
        "start": "2022-02",
        "end": "2023-02",
        "place": "Yogyakarta",
        "mode": "remote",
        "body": "",
        "points": [
          "Delivered Python work in data science and web development for a range of client briefs."
        ]
      },
      {
        "key": "pln",
        "role": "Software engineer intern",
        "org": "PT PLN UIP Sulawesi",
        "start": "2021-06",
        "end": "2021-11",
        "place": "Makassar",
        "mode": "on-site",
        "body": "",
        "points": [
          "Built a web app for monitoring and evaluating financial processes in the Budget and Finance Division, using Django, Bootstrap 5 and HTMX."
        ]
      }
    ],
```

and in `messages/id.json` with:

```json
    "experience": [
      {
        "key": "oikn",
        "role": "Fullstack developer",
        "org": "Otorita IKN",
        "start": "2025-06",
        "end": "ongoing",
        "place": "Nusantara",
        "mode": "di kantor",
        "unit": "Direktorat Data dan Kecerdasan Buatan",
        "title": "jabatan fungsional: Analis Kebijakan Ahli Pertama",
        "body": "Saya membangun dan menjalankan platform digital untuk ibu kota baru Indonesia. Sistem pemerintahan di bawah ini adalah hasil peran ini. Selain itu:",
        "points": [
          "Mengimplementasikan Portal Data IKN (satudata.ikn.go.id), portal data terbuka berbasis CKAN dengan pencarian Solr, single sign-on Keycloak, dan metadata statistik yang mengikuti standar nasional SIRuSa BPS.",
          "Menjalankan operasional produksi situs resmi IKN (ikn.go.id), platform Next.js dan Payload CMS buatan vendor, di GCP dengan Nginx, PM2, Docker, dan Cloudflare.",
          "Menulis Naskah Urgensi untuk peraturan OIKN tentang tata kelola aplikasi, yang menjadikan Direktorat sebagai gerbang validasi teknis pengembangan aplikasi di seluruh Otorita."
        ]
      },
      {
        "key": "kubikasi",
        "role": "Software developer",
        "org": "Kubikasi",
        "start": "2021-12",
        "end": "2025-05",
        "place": "Jakarta Selatan",
        "mode": "hybrid",
        "body": "Perusahaan logistik yang menyediakan sewa truk dan distribusi barang, dijalankan dengan sistem manajemen transportasi buatan sendiri.",
        "points": [
          "Membangun backend dan frontend TMS dengan Django: pemesanan, penugasan armada, dan pelacakan pengiriman barang besar di Jakarta.",
          "Membangun dan merawat REST API untuk aplikasi web pelanggan dan tools operasional internal.",
          "Mengimplementasikan alur pesanan, pemesanan, dan pelacakan yang memberi pelanggan harga yang jelas dan status pengiriman secara langsung."
        ]
      },
      {
        "key": "platon",
        "role": "Python developer (kontrak)",
        "org": "Platon",
        "start": "2022-02",
        "end": "2023-02",
        "place": "Yogyakarta",
        "mode": "remote",
        "body": "",
        "points": [
          "Mengerjakan tugas Python di bidang data science dan pengembangan web untuk berbagai klien."
        ]
      },
      {
        "key": "pln",
        "role": "Software engineer (magang)",
        "org": "PT PLN UIP Sulawesi",
        "start": "2021-06",
        "end": "2021-11",
        "place": "Makassar",
        "mode": "di kantor",
        "body": "",
        "points": [
          "Membangun aplikasi web untuk memantau dan mengevaluasi proses keuangan di Divisi Anggaran dan Keuangan, dengan Django, Bootstrap 5, dan HTMX."
        ]
      }
    ],
```

The dates and places are the ones today's `meta` strings state; nothing is added. `start`/`end`/`key` are identical in both files (the parity check in 2.6 compares key sets; Task 2.7 checks the values).

This change and Task 2.8 (the `lib/career.ts` parser) go in the **same commit**: the home career record reads `cv.experience`, and 04's parser throws at build on an entry without `meta`. Between commit 1 and commit 5 the old `/cv` page prints no date line under each role (it reads `job.meta`, now undefined). That is expected; Task 6 replaces the page. Don't patch the old page.

### 2.3 New `about` keys

In `messages/en.json`, inside `"about"`, after `"stack_once_label": "Used once"` (add a comma after it):

```json
    "bio_title": "Bio",
    "bio_short": "I’m Andi Fathul Mukminin, a fullstack developer and civil servant at Otorita IKN, the authority building Nusantara, Indonesia’s new capital. I build the systems its teams and citizens use every day, and after hours I build independent projects about Indonesia.",
    "bio_short_label": "Short",
    "bio_long_label": "Long",
    "bio_copy": "Copy bio",
    "bio_copied": "Copied",
    "bio_copied_announcement": "Bio copied to the clipboard",
    "bio_versions": "Bio length",
    "h_oikn": "At Otorita IKN",
    "h_career": "Career",
    "h_after_hours": "After hours",
    "oikn_note": "The {count} government systems I’ve built there. Each name opens its case study.",
    "after_hours_note": "{count} independent projects in the lab, {live} of them live.",
    "lab_link": "Open the lab",
    "alongside": "Alongside {org}",
    "current": "Current role",
    "fact_sheet": "Fact sheet",
    "fact_works_at": "Works at",
    "fact_based_in": "Based in",
    "fact_links": "Elsewhere",
    "local_time": "<clock></clock> local time",
    "stack_once": "Used once: {list}",
    "stack_excluded": "Not counted as tools: {list}."
```

In `messages/id.json`, inside `"about"`, after `"stack_once_label": "Dipakai sekali"`:

```json
    "bio_title": "Bio",
    "bio_short": "Saya Andi Fathul Mukminin, fullstack developer sekaligus ASN di Otorita IKN, otorita yang membangun Nusantara, ibu kota baru Indonesia. Saya membangun sistem yang dipakai tim pemerintah dan warga setiap hari, dan di luar jam kerja membangun proyek mandiri tentang Indonesia.",
    "bio_short_label": "Singkat",
    "bio_long_label": "Lengkap",
    "bio_copy": "Salin bio",
    "bio_copied": "Tersalin",
    "bio_copied_announcement": "Bio tersalin ke clipboard",
    "bio_versions": "Panjang bio",
    "h_oikn": "Di Otorita IKN",
    "h_career": "Karier",
    "h_after_hours": "Di luar jam kerja",
    "oikn_note": "{count} sistem pemerintahan yang saya bangun di sana. Setiap nama membuka studi kasusnya.",
    "after_hours_note": "{count} proyek mandiri di lab, {live} di antaranya sudah live.",
    "lab_link": "Buka lab",
    "alongside": "Bersamaan dengan {org}",
    "current": "Peran saat ini",
    "fact_sheet": "Ringkasan profil",
    "fact_works_at": "Bekerja di",
    "fact_based_in": "Berdomisili di",
    "fact_links": "Di tempat lain",
    "local_time": "<clock></clock> waktu setempat",
    "stack_once": "Dipakai sekali: {list}",
    "stack_excluded": "Tidak dihitung sebagai tools: {list}."
```

### 2.4 Contact keys

In `messages/en.json`, inside `"contact"`, change these existing values:

```json
    "subtitle": "Let’s talk about a role or a project.",
    "whatsapp_cta": "Chat on WhatsApp",
    "linkedin_cta": "Connect on LinkedIn",
```

and add after `"copied_announcement": "Copied to clipboard"` (03 already added `reply_line`, `wa_aside`, `cv_view` and `cv_pdf` to this object; leave those four exactly as they are, and mind the commas):

```json
    "body_v2": "Email or WhatsApp is fastest. I’m in Nusantara (WITA, UTC+8) and usually reply within one working day.",
    "email_me": "Email me",
    "templates_title": "Start from a draft",
    "tpl_hint": "Each link opens your email or WhatsApp with a short draft. Fill in the brackets and send.",
    "tpl_aria": "{channel}: {template}",
    "tpl_role": "About a role",
    "tpl_project": "About a project",
    "note_role": "For a role, a link to the job description is enough.",
    "note_project": "For a project, a few sentences about what you’re building and your timeline.",
    "tpl_role_subject": "A role at [company]: [job title]",
    "tpl_role_body": "Hi Fathul,\n\nI’m [your name], [your role] at [company]. We’re hiring a [job title]. The job description is here: [link]\n\nWould you have time for a call this week?\n\n[your name]",
    "tpl_role_wa": "Hi Fathul, I’m [your name] from [company]. We’re hiring a [job title] and I’d like to talk with you about it. Job description: [link]",
    "tpl_project_subject": "A project: [what you’re building]",
    "tpl_project_body": "Hi Fathul,\n\nI’m [your name] from [organisation]. We’re building [what it is] for [who will use it].\n\nTimeline: [when you need it]\nBudget range: [optional]\n\nCould we talk about it?\n\n[your name]",
    "tpl_project_wa": "Hi Fathul, I’m [your name] from [organisation]. We’re building [what it is] and need it by [when]. Could we talk about it?"
```

In `messages/id.json`, inside `"contact"`, change:

```json
    "subtitle": "Mari bicara soal posisi atau proyek.",
    "whatsapp_cta": "Chat di WhatsApp",
    "linkedin_cta": "Terhubung di LinkedIn",
```

and add after `"copied_announcement": "Tersalin ke clipboard"` (again leaving 03's four keys as they are):

```json
    "body_v2": "Email atau WhatsApp paling cepat. Saya berada di Nusantara (WITA, UTC+8) dan biasanya membalas dalam satu hari kerja.",
    "email_me": "Kirim email",
    "templates_title": "Mulai dari draf",
    "tpl_hint": "Setiap tautan membuka email atau WhatsApp Anda dengan draf singkat. Isi bagian dalam kurung, lalu kirim.",
    "tpl_aria": "{channel}: {template}",
    "tpl_role": "Soal posisi",
    "tpl_project": "Soal proyek",
    "note_role": "Untuk posisi, tautan ke deskripsi pekerjaannya sudah cukup.",
    "note_project": "Untuk proyek, beberapa kalimat tentang apa yang dibangun dan tenggat waktunya.",
    "tpl_role_subject": "Posisi di [perusahaan]: [nama posisi]",
    "tpl_role_body": "Halo Fathul,\n\nSaya [nama Anda], [jabatan Anda] di [perusahaan]. Kami sedang mencari [nama posisi]. Deskripsi pekerjaannya: [tautan]\n\nApakah Anda ada waktu untuk ngobrol minggu ini?\n\n[nama Anda]",
    "tpl_role_wa": "Halo Fathul, saya [nama Anda] dari [perusahaan]. Kami sedang mencari [nama posisi] dan ingin membicarakannya dengan Anda. Deskripsi pekerjaan: [tautan]",
    "tpl_project_subject": "Proyek: [yang sedang dibangun]",
    "tpl_project_body": "Halo Fathul,\n\nSaya [nama Anda] dari [organisasi]. Kami sedang membangun [apa itu] untuk [siapa penggunanya].\n\nTenggat: [kapan dibutuhkan]\nKisaran anggaran: [opsional]\n\nBisakah kita membicarakannya?\n\n[nama Anda]",
    "tpl_project_wa": "Halo Fathul, saya [nama Anda] dari [organisasi]. Kami sedang membangun [apa itu] dan butuh selesai [kapan]. Bisakah kita membicarakannya?"
```

Keys this phase reads but does not own (CONTRACTS §5): `contact.reply_line` is 03's rich message, "It’s <clock></clock> in Nusantara (WITA, UTC+8). I usually reply within one working day." (ID "Sekarang pukul <clock></clock> di Nusantara …"). It is rendered with `t.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })`, as the back cover already does. Never give it a `{time}` argument and never add a second copy. `contact.wa_aside`, `contact.cv_view` and `contact.cv_pdf` are 03's too. Before you go on, check that 03's four keys are there and `reply_line` still has its tag:

```bash
node -e "for (const l of ['en','id']) { const c = require('./messages/'+l+'.json').contact; console.log(l, ['reply_line','wa_aside','cv_view','cv_pdf'].every((k) => typeof c[k] === 'string'), c.reply_line.includes('<clock></clock>') && !c.reply_line.includes('{time}')) }"
```

Expected: `en true true` and `id true true`. (A JSON object can't hold a key twice after parsing, so also eyeball the `contact` object once: each of the four appears on one line only.)

### 2.5 CV keys

In `messages/en.json`, inside `"cv"`, after `"download": "Download CV (PDF)",` add:

```json
    "systems_title": "Government systems I built there",
    "web_version": "Web version: {url}, updated {date}",
```

In `messages/id.json`, inside `"cv"`, after `"download": "Unduh CV (PDF)",` add:

```json
    "systems_title": "Sistem pemerintahan yang saya bangun di sana",
    "web_version": "Versi web: {url}, diperbarui {date}",
```

### 2.6 Acceptance

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?f(v,p+k+'.'):[p+k]);const e=new Set(f(require('./messages/en.json'))),i=new Set(f(require('./messages/id.json')));console.log([...e].filter(k=>!i.has(k)),[...i].filter(k=>!e.has(k)))"
npm run lint:voice
```

prints `[] []`; voice-lint reports no new warning in `messages/*.json`.

### 2.7 Career dates agree across locales

```bash
node -e "const e=require('./messages/en.json').cv.experience,i=require('./messages/id.json').cv.experience;const k=x=>x.map(r=>[r.key,r.start,r.end].join(':')).join(' ');console.log(k(e)===k(i)?'ok '+k(e):'MISMATCH\n'+k(e)+'\n'+k(i))"
```

Expected: `ok oikn:2025-06:ongoing kubikasi:2021-12:2025-05 platon:2022-02:2023-02 pln:2021-06:2021-11`.

### 2.8 `lib/career.ts` reads the structured dates (same commit)

04 created `lib/career.ts`; this phase owns only its input parsing (CONTRACTS §5.1, §9). The export names, the `careerRoles(en, local, locale, now?)` signature and the `CareerRole` output stay the same, so `app/[locale]/page.tsx` and `components/CareerRecord.tsx` don't change.

First check what the file exports:

```bash
grep -n "^export" lib/career.ts
```

Expected: exactly `CvEntry`, `CareerRole`, `monthIndex`, `careerRoles` and `careerAxis`. If it prints another export, keep that export's code unchanged in the file below and name it in the PR.

Replace the whole of `lib/career.ts` with:

```ts
/**
 * Career record for the home page (DESIGN-SPEC §5.6), read from
 * messages/<locale>.json → cv.experience, the same entries the CV page
 * prints. Dates come from the structured `start`/`end` fields (identical in
 * EN and ID); role, organisation and place come from the page's language.
 * The entry shape is owned by phase 07 (CONTRACTS §5.1).
 */
import { formatTimeframe } from './project';

export interface CvEntry {
  key: string;
  role: string;
  org: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, or "ongoing" */
  end: string;
  place: string;
  mode: string;
  unit?: string;
  /** Civil-service title: shown on the CV, not on About (owner decision). */
  title?: string;
  body: string;
  points: string[];
}

export interface CareerRole {
  org: string;
  role: string;
  place: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, or "ongoing" */
  end: string;
  /** First month after the bar ends (YYYY-MM): end + 1, or next month while ongoing. */
  barTo: string;
  current: boolean;
  /** "Jun 2025 – present" / "Jun 2025 – sekarang" */
  when: string;
}

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;

export function monthIndex(value: string): number {
  const [y, m] = value.split('-').map(Number);
  return y * 12 + (m - 1);
}

function nextMonth(value: string): string {
  const i = monthIndex(value) + 1;
  return ym(Math.floor(i / 12), (i % 12) + 1);
}

export function careerRoles(en: CvEntry[], local: CvEntry[], locale: string, now = new Date()): CareerRole[] {
  const thisMonth = ym(now.getFullYear(), now.getMonth() + 1);
  return en.map((entry, i) => {
    const { start, end } = entry;
    const l = local.find((e) => e.key === entry.key) ?? local[i] ?? entry;
    return {
      org: l.org.replace(/\s*\(.*\)\s*$/, ''),
      role: l.role,
      place: [l.place, l.mode].filter(Boolean).join(', '),
      start,
      end,
      barTo: nextMonth(end === 'ongoing' ? thisMonth : end),
      current: end === 'ongoing',
      when: formatTimeframe({ start, end }, locale),
    };
  });
}

/** January of the first year to January after the last month shown. */
export function careerAxis(roles: CareerRole[]): { from: string; to: string } {
  const firstYear = Math.min(...roles.map((r) => Number(r.start.slice(0, 4))));
  const lastYear = Math.max(...roles.map((r) => Number(r.barTo.slice(0, 4)) - (r.barTo.endsWith('-01') ? 1 : 0)));
  return { from: ym(firstYear, 1), to: ym(lastYear + 1, 1) };
}
```

(`parseRange`, `MONTHS` and `NOT_PLACE` are gone; `ym`, `monthIndex`, `nextMonth` and `careerAxis` are unchanged from 04.) The home page's existing call, `careerRoles(tcvEn.raw('experience') as CvEntry[], tcv.raw('experience') as CvEntry[], locale)`, compiles as it is.

**Acceptance** (after `npm run build`):

```bash
grep -rn "\.meta\b\|'meta'" lib/career.ts app components
grep -c "Jun 2025 – present" out/en/index.html
grep -c "Des 2021 – Mei 2025" out/id/index.html
grep -o "South Jakarta, hybrid\|Jakarta Selatan, hybrid" out/en/index.html out/id/index.html | sort -u
```

The first grep prints nothing about `cv.experience` (a hit such as `import.meta` that has nothing to do with it may stay; name it in the PR). The two counts are `1` or more. The last prints `out/en/index.html:South Jakarta, hybrid` and `out/id/index.html:Jakarta Selatan, hybrid`. The home career record looks exactly as before (four rows, same bars).

---

## Task 3 — Honest tool counts by group (commit 2)

### 3.1 What

About and the CV group the stack by job. Counts come from `getStackUsage()` (phase 2: canonical names, one count per project). Names that aren't tools (SVG, GitHub Pages, YAML, BigInt) are listed as "not counted" instead of dropped silently. A tool no group names lands in "Other", so a new project can never make a count disappear.

### 3.2 How

**a)** `content/stack.json`: keep `"aliases"` as phase 2 wrote it and add `groups`, `other` and `notTools`, so the file reads:

```json
{
  "aliases": {
    "D3.js": "D3",
    "D3 (d3-shape)": "D3",
    "Web Worker": "Web Workers"
  },
  "groups": [
    {
      "key": "frontend",
      "en": "Frontend",
      "id": "Frontend",
      "tools": ["TypeScript", "React", "Next.js", "Tailwind CSS", "Vite", "Zod", "MDX", "Zustand", "TanStack Query", "Framer Motion", "React Flow", "vite-plugin-pwa", "react-markdown", "KaTeX", "cubing.js", "Fontsource", "gray-matter", "js-yaml"]
    },
    {
      "key": "backend",
      "en": "Backend",
      "id": "Backend",
      "tools": ["Django", "Django REST Framework", "Django Channels", "Celery", "FastAPI", "Python", "Node.js", "WeasyPrint", "reportlab", "SendGrid", "whatsapp-web.js"]
    },
    {
      "key": "data",
      "en": "Data, maps and charts",
      "id": "Data, peta, dan grafik",
      "tools": ["PostgreSQL", "Redis", "MinIO", "MySQL", "PostGIS", "TimescaleDB", "pgvector", "Apache Airflow", "NetworkX", "PyTorch", "Pyodide", "D3", "Recharts", "Leaflet", "topojson-client", "world-atlas"]
    },
    {
      "key": "browser",
      "en": "In the browser",
      "id": "Di browser",
      "tools": ["Web Workers", "Canvas", "WebRTC", "Web Audio API", "WebGL", "GLSL", "three.js"]
    },
    {
      "key": "ops",
      "en": "Infrastructure and sign-in",
      "id": "Infrastruktur dan login",
      "tools": ["Docker", "GitHub Actions", "Keycloak"]
    },
    {
      "key": "quality",
      "en": "Testing and tooling",
      "id": "Pengujian dan tooling",
      "tools": ["Vitest", "ESLint", "pnpm"]
    }
  ],
  "other": { "en": "Other", "id": "Lainnya" },
  "notTools": ["SVG", "GitHub Pages", "YAML", "BigInt"]
}
```

These 62 names are every canonical `techStack` entry across the 57 manifests on 12 Dec 2026.

**b)** `lib/content.ts`: add after `getStackUsage()`:

```ts
export interface StackGroup {
  key: string;
  label: string;
  /** Used in two or more projects, most used first. */
  tools: StackUsage[];
  /** Used in one project. */
  once: StackUsage[];
}

/**
 * The stack grouped by job (content/stack.json `groups`). Counts are
 * getStackUsage()'s. A tool no group lists goes to "Other"; names in
 * `notTools` are returned separately so the page can say they weren't counted.
 */
export function getStackGroups(locale: string): { groups: StackGroup[]; excluded: string[] } {
  const l = locale === 'id' ? 'id' : 'en';
  const raw = cached('stack-groups', () => {
    const file = path.join(ROOT, 'content', 'stack.json');
    return (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : {}) as {
      groups?: { key: string; en: string; id: string; tools: string[] }[];
      other?: { en: string; id: string };
      notTools?: string[];
    };
  });
  const notTools = new Set(raw.notTools ?? []);
  const groupOf = new Map<string, string>();
  for (const g of raw.groups ?? []) for (const tool of g.tools) groupOf.set(tool, g.key);
  const defs = [...(raw.groups ?? []), { key: 'other', en: raw.other?.en ?? 'Other', id: raw.other?.id ?? 'Lainnya', tools: [] }];
  const usage = getStackUsage();
  const groups = defs
    .map((g) => {
      const items = usage.filter((u) => !notTools.has(u.name) && (groupOf.get(u.name) ?? 'other') === g.key);
      return { key: g.key, label: g[l], tools: items.filter((u) => u.count > 1), once: items.filter((u) => u.count === 1) };
    })
    .filter((g) => g.tools.length + g.once.length > 0);
  return { groups, excluded: usage.filter((u) => notTools.has(u.name)).map((u) => u.name) };
}
```

(`cached`, `ROOT`, `fs`, `path`, `StackUsage` and `getStackUsage` already exist in the phase-2 `lib/content.ts`.)

**c)** `components/StackUsageList.tsx`: the lab's search parameter is `q` now (05), and today's file still uses the old names (`text-text-subtle`, `group-hover:text-gold`, `font-mono text-meta`), which About must not render (no mono on the page). Same props, so every caller keeps working. Replace the whole file with:

```tsx
import type { StackUsage } from '@/lib/content';
import HoverPrefetchLink from './HoverPrefetchLink';
import StackIcon from './StackIcon';

/**
 * Technologies counted from the manifests, each row linking to a lab search.
 * A logo says "I have heard of Keycloak"; a count says how many shipped
 * projects depend on it, and it can't drift from them. Server component
 * (StackIcon reads simple-icons).
 */
export default function StackUsageList({
  items,
  countLabel,
}: {
  items: StackUsage[];
  countLabel: (count: number) => string;
}) {
  return (
    <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
      {items.map((tech) => (
        <HoverPrefetchLink
          key={tech.name}
          href={`/lab?q=${encodeURIComponent(tech.name)}`}
          className="group flex min-h-touch items-center gap-3 border-b border-line py-2.5 no-underline transition-colors duration-(--dur-hover) ease-standard hover:border-line-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
        >
          <StackIcon name={tech.name} className="size-5 shrink-0 text-subtle transition-colors group-hover:text-ink" />
          <span className="text-body text-prose transition-colors group-hover:text-ink">{tech.name}</span>
          <span className="ml-auto text-label text-muted tabular-nums">{countLabel(tech.count)}</span>
        </HoverPrefetchLink>
      ))}
    </div>
  );
}
```

Before replacing, run `grep -rn "StackUsageList" app components`: the callers pass only `items` and `countLabel`. If one passes anything else, stop and name it in the PR.

### 3.3 Acceptance

```bash
npx tsx -e "import('./lib/content.ts').then(m=>{const {groups,excluded}=m.getStackGroups('en');const sum=groups.reduce((a,g)=>a+[...g.tools,...g.once].reduce((b,t)=>b+t.count,0),0)+m.getStackUsage().filter(u=>excluded.includes(u.name)).reduce((a,u)=>a+u.count,0);console.log(groups.map(g=>g.key+':'+g.tools.length+'+'+g.once.length).join(' '),'| excluded',excluded.join(','),'| total uses',sum,'=',m.getStackUsage().reduce((a,u)=>a+u.count,0))})" 2>/dev/null || echo "tsx not installed: check the About page by eye (3.3 second bullet)"
```

- Expected: no `other` group today; `excluded SVG,GitHub Pages,YAML,BigInt`; the two totals are equal.
- On `/en/about/` (after Task 4): the "Frontend" group starts with TypeScript 52, React 46, Next.js 41; the "Not counted as tools" line names SVG, GitHub Pages, YAML and BigInt.

**Commit 2:** `feat(stack): group the counted stack by job, name what isn't counted`

---

## Task 4 — About as a dated career page (commit 3)

### 4.1 What

Desktop: 12 columns. Left (cols 1–7): name h1, the headline as a standfirst, the bio with a Short / Long toggle and Copy, then real h2 sections: At Otorita IKN (the ten systems as a ruled two-column list with status), Career (dated timeline from `cv.experience`, overlaps stated), Education (`cv.education`), After hours (lab count + link), Tools I reach for (grouped, counted). Right (cols 9–12): a sticky fact sheet with the portrait, name, headline, employer and directorate, Nusantara with WITA and the live local time, languages, availability, links, View CV (the page's one filled button) and the PDF. Mobile: header → fact sheet → bio → sections.

Removed: the stats band, the pull quote, the title-only "Selected work" chips, the closing CTA box (the back cover ends every page), all mono uppercase kickers. The civil-service title ("Junior Policy Analyst") is not on About (owner decision; it stays on the CV).

### 4.2 How

**a)** The live time, with no second clock. 03's `LocalTime` renders an empty `<time>` on the server and with JavaScript off, and fills it after hydration. A sentence that contains it must not read "It’s  in Nusantara" without JavaScript, so this phase adds one CSS rule pair (no new component, no new prop): inside an element with class `clock-line`, an element with class `clock-live` is hidden while its `<time>` is empty, and an element with class `clock-static` (the fallback wording) is hidden once the time is filled. Append to `app/globals.css`:

```css
/* ------------------------------------------------------------------------
   Live time (phase 07). LocalTime renders an empty <time> until it hydrates:
   show .clock-live only once the time is filled, .clock-static until then.
   ------------------------------------------------------------------------ */
@layer components {
  .clock-line:has(time:empty) .clock-live { display: none; }
  .clock-line:not(:has(time:empty)) .clock-static { display: none; }
}
```

Then, in `components/LocalTime.tsx` (03), take the time zone from the profile instead of a literal (Task 7.2a's grep would flag it otherwise). Add `import { PROFILE } from '@/lib/profile';` under the `react` import and replace `timeZone: 'Asia/Makassar',` with `timeZone: PROFILE.timeZone,`. Nothing else in the file changes. (`lib/profile.ts` is client-safe: no `fs`, no next-intl.)

**b)** Create `components/about/BioToggle.tsx` (client):

```tsx
'use client';

import { useState } from 'react';
import CopyButton from '@/components/CopyButton';

export interface BioToggleProps {
  short: string[];
  long: string[];
  labels: {
    group: string;
    short: string;
    long: string;
    copy: string;
    copied: string;
    copiedAnnouncement: string;
    copyFailed: string;
  };
}

/**
 * Short or long bio, with Copy for whoever pastes it into an intro, an event
 * page or a hiring doc. The server renders the long bio, so the page reads in
 * full without JavaScript.
 */
export default function BioToggle({ short, long, labels }: BioToggleProps) {
  const [mode, setMode] = useState<'short' | 'long'>('long');
  const paragraphs = mode === 'short' ? short : long;

  const segment = (value: 'short' | 'long', text: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
      className={`inline-flex min-h-touch items-center px-4 text-ui transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
        mode === value ? 'bg-sunk font-medium text-ink shadow-[inset_0_-2px_0_var(--color-ink)]' : 'text-muted hover:text-ink'
      }`}
    >
      {text}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={labels.group} className="inline-flex rounded-control border border-line-strong">
          {segment('short', labels.short)}
          {segment('long', labels.long)}
        </div>
        <CopyButton
          value={paragraphs.join('\n\n')}
          copyLabel={labels.copy}
          copiedLabel={labels.copied}
          announcement={labels.copiedAnnouncement}
          failedLabel={labels.copyFailed}
        />
      </div>
      <div className="mt-6 max-w-measure space-y-5 font-heading text-reading text-prose">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
```

The pressed segment is a sunk fill with a 2 px ink underline (DESIGN-SPEC deviation 5): the fact sheet's View CV stays the only filled control.

**c)** Replace the whole of `app/[locale]/about/page.tsx`:

```tsx
import { existsSync } from 'fs';
import path from 'path';
import type { ReactNode } from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPortfolioStats, getStackGroups, getTrackProjects } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { PROFILE } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Sheet } from '@/components/ui/Sheet';
import { TextLink } from '@/components/ui/TextLink';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import LocalTime from '@/components/LocalTime';
import StackUsageList from '@/components/StackUsageList';
import StatusMark from '@/components/StatusMark';
import BioToggle from '@/components/about/BioToggle';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return routeMetadata({ locale, path: '/about', title: t('title'), description: t('intro') });
}

const H2 = 'font-heading text-h2 font-normal text-ink text-balance';

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 py-3">
      <dt className="text-label font-medium text-subtle">{term}</dt>
      <dd className="text-small text-ink">{children}</dd>
    </div>
  );
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'about' });
  const tcv = await getTranslations({ locale, namespace: 'cv' });
  const tk = await getTranslations({ locale, namespace: 'contact' });

  const profile = await getProfile(locale);
  const stats = getPortfolioStats();
  const government = getTrackProjects('government', locale);
  const labLive = getTrackProjects('lab', locale).filter((p) => statusOf(p, locale).live).length;
  const { groups, excluded } = getStackGroups(locale);
  const hasPhoto = existsSync(path.join(process.cwd(), 'public', PROFILE.portrait));
  const list = new Intl.ListFormat(locale === 'id' ? 'id' : 'en', { type: 'conjunction' });

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)]">
      <div className="grid grid-cols-12 gap-x-(--col-gap)">
        {/* 1. Name and headline */}
        <header className="col-span-12 lg:col-span-7 lg:row-start-1">
          <h1 className="font-heading text-display text-ink">{PROFILE.name}</h1>
          <p className="mt-4 font-heading text-standfirst text-prose">{profile.headline}</p>
        </header>

        {/* 2. Fact sheet: sticky on desktop, second on mobile */}
        <aside
          aria-label={t('fact_sheet')}
          className="col-span-12 mt-8 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:mt-0"
        >
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <Sheet className="p-5">
              <div className="relative aspect-[4/5] overflow-hidden border border-line bg-sunk">
                {hasPhoto ? (
                  <Image
                    src={PROFILE.portrait}
                    alt={PROFILE.name}
                    fill
                    loading="eager"
                    sizes="(min-width: 1024px) 22rem, 100vw"
                    className="origin-[52%_14%] scale-[1.6] object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center font-heading text-[4rem] text-ink">AF</span>
                )}
              </div>
              <p className="mt-4 font-heading text-h4 text-ink">{PROFILE.name}</p>
              <p className="text-small text-muted">{profile.headline}</p>
              <dl className="mt-4 divide-y divide-line border-t border-ink">
                <Fact term={t('fact_works_at')}>
                  {PROFILE.employer.name}
                  <span className="block text-muted">{profile.directorate}</span>
                </Fact>
                <Fact term={t('fact_based_in')}>
                  {profile.location}
                  {/* "WITA, UTC+8, 14:05 local time"; "WITA, UTC+8" until the time is known (globals.css .clock-line) */}
                  <span className="clock-line block text-muted">
                    {profile.timezoneLabel}
                    <span className="clock-live">
                      , {t.rich('local_time', { clock: () => <LocalTime locale={locale} /> })}
                    </span>
                  </span>
                </Fact>
                <Fact term={tcv('languages_title')}>{profile.languages}</Fact>
                <Fact term={t('availability_label')}>
                  <span className="inline-flex items-baseline gap-2">
                    <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-live" />
                    {profile.availability}
                  </span>
                </Fact>
                <Fact term={t('fact_links')}>
                  <span className="flex flex-col">
                    <TextLink href={`mailto:${PROFILE.email}`} className="inline-flex min-h-touch items-center [overflow-wrap:anywhere]">
                      {PROFILE.email}
                    </TextLink>
                    <TextLink href={PROFILE.linkedin} className="inline-flex min-h-touch items-center">LinkedIn</TextLink>
                    <TextLink href={PROFILE.github} className="inline-flex min-h-touch items-center">GitHub</TextLink>
                  </span>
                </Fact>
              </dl>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/cv" variant="primary">{tk('cv_view')}</Button>
                <Button href={PROFILE.cvPdf} variant="secondary" download>{tk('cv_pdf')}</Button>
              </div>
            </Sheet>
          </div>
        </aside>

        {/* 3. The story */}
        <div className="col-span-12 mt-12 lg:col-span-7 lg:row-start-2 lg:mt-10">
          <section aria-labelledby="bio">
            <h2 id="bio" className="sr-only">{t('bio_title')}</h2>
            <BioToggle
              short={[t('bio_short')]}
              long={[t('bio_1'), t('bio_2'), t('bio_3'), t('bio_4')]}
              labels={{
                group: t('bio_versions'),
                short: t('bio_short_label'),
                long: t('bio_long_label'),
                copy: t('bio_copy'),
                copied: t('bio_copied'),
                copiedAnnouncement: t('bio_copied_announcement'),
                copyFailed: tk('copy_failed'),
              }}
            />
          </section>

          <section aria-labelledby="at-oikn" className="mt-16">
            <h2 id="at-oikn" className={H2}>{t('h_oikn')}</h2>
            <p className="mt-2 text-body text-muted">{t('oikn_note', { count: government.length })}</p>
            <ul className="mt-5 grid border-t border-ink sm:grid-cols-2 sm:gap-x-(--col-gap)">
              {government.map((p) => {
                const s = statusOf(p, locale);
                return (
                  <li key={p.slug} className="border-b border-line">
                    <HoverPrefetchLink
                      href={`/work/${p.slug}`}
                      className="group flex min-h-14 flex-col justify-center gap-0.5 py-2 no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                    >
                      <span className="font-heading text-h4 text-ink underline-offset-4 group-hover:underline">{p.title}</span>
                      <StatusMark status={s.key} label={s.label} />
                    </HoverPrefetchLink>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="career" className="mt-16">
            <h2 id="career" className={H2}>{t('h_career')}</h2>
            <ol className="mt-5 border-t border-ink">
              {profile.career.map((r) => (
                <li
                  key={r.key}
                  className="grid gap-x-(--col-gap) gap-y-1 border-b border-line py-5 sm:grid-cols-[10rem_minmax(0,1fr)]"
                >
                  <div className="text-label font-medium text-muted tabular-nums">
                    {r.range}
                    {r.current && (
                      <span className="mt-1 flex items-center gap-1.5 text-ink">
                        <span aria-hidden="true" className="size-2 rounded-full bg-live" />
                        {t('current')}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-body font-semibold text-ink">
                      {r.role}, {r.org}
                    </h3>
                    <p className="text-small text-muted">{[r.place, r.mode, r.unit].filter(Boolean).join(' · ')}</p>
                    {r.alongside && <p className="mt-1 text-label text-subtle">{t('alongside', { org: r.alongside })}</p>}
                    <p className="mt-2 max-w-measure text-body text-prose">{r.body || r.points[0]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="education" className="mt-16">
            <h2 id="education" className={H2}>{tcv('education_title')}</h2>
            <p className="mt-4 border-t border-ink pt-4 text-body text-prose">{profile.education}</p>
          </section>

          <section aria-labelledby="after-hours" className="mt-16">
            <h2 id="after-hours" className={H2}>{t('h_after_hours')}</h2>
            <p className="mt-4 text-body text-prose">
              {t('after_hours_note', { count: stats.independent, live: labLive })}{' '}
              <TextLink href="/lab">{t('lab_link')}</TextLink>
            </p>
          </section>

          <section aria-labelledby="tools" className="mt-16">
            <h2 id="tools" className={H2}>{t('stack_title')}</h2>
            <p className="mt-2 max-w-measure text-body text-muted">{t('stack_note', { total: stats.total })}</p>
            {groups.map((g) => (
              <div key={g.key} className="mt-8">
                <h3 className="border-b border-ink pb-2 text-label font-semibold text-ink">{g.label}</h3>
                {g.tools.length > 0 && (
                  <StackUsageList items={g.tools} countLabel={(count) => t('stack_systems', { count })} />
                )}
                {g.once.length > 0 && (
                  <p className="mt-3 text-small text-muted">
                    {t('stack_once', { list: list.format(g.once.map((u) => u.name)) })}
                  </p>
                )}
              </div>
            ))}
            {excluded.length > 0 && (
              <p className="mt-6 text-small text-subtle">{t('stack_excluded', { list: list.format(excluded) })}</p>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}
```

Portrait: the source is a 941 × 941 three-quarter-length photo, so the 4:5 frame scales it 1.6× around the face (`origin-[52%_14%]`), the same crop the back cover uses. When the owner supplies a ≥ 1,600 px head-and-shoulders original, drop `scale-[1.6]` and the origin.

### 4.3 Acceptance

Built site, 1440×900, `/en/about/`:

- Left column: h1 "Andi Fathul Mukminin", the headline, the bio (Long selected) with Short / Long and "Copy bio"; then h2s "At Otorita IKN", "Career", "Education", "After hours", "Tools I reach for". Right: the fact sheet, which stays in view while the left column scrolls, and ends with "View the CV" (the only filled button on the page) and "PDF, 2 pages".
- The fact sheet's location line shows "WITA, UTC+8, 14:05 local time" (current time in `Asia/Makassar`) once loaded, and "WITA, UTC+8" with JavaScript off.
- Career: 4 rows, newest first: "Jun 2025 – present" (Current role), "Dec 2021 – May 2025" with "Alongside Platon", "Feb 2022 – Feb 2023" with "Alongside Kubikasi", "Jun – Nov 2021". No "Junior Policy Analyst" on the page.
- At Otorita IKN: 10 rows, each with a glyph + word status matching its case study.
- Short → one paragraph; Copy puts exactly the visible text on the clipboard and a screen reader hears "Bio copied to the clipboard".
- No `font-mono`, no uppercase kicker, no stats band, no pull quote on the page.
- `/id/about/`: "Di Otorita IKN", "Karier", "Bersamaan dengan Platon", "Des 2021 – Mei 2025", "Jun 2025 – sekarang", "Ringkasan profil".
- 390×844: name → fact sheet (not sticky) → bio → sections; every link in the fact sheet is ≥ 44 px tall.

### 4.4 Verify

```bash
npm run lint && npx tsc --noEmit --incremental false && npm run build
(python3 -m http.server 4173 -d out >/dev/null 2>&1 &) && sleep 1
# from the repo root: require("playwright") resolves the devDependency from 08 Part A
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  for (const l of ["en", "id"]) {
    await p.goto(`http://127.0.0.1:4173/${l}/about/`);
    const r = await p.evaluate(() => ({
      h2: [...document.querySelectorAll("main h2:not(.sr-only)")].map((h) => h.textContent),
      career: [...document.querySelectorAll("#career ~ ol li")].map((li) => li.innerText.split("\n").slice(0, 3).join(" | ")),
      systems: document.querySelectorAll("#at-oikn ~ ul li").length,
      filled: [...document.querySelectorAll("main a, main button")].filter((e) => getComputedStyle(e).backgroundColor === "rgb(17, 20, 22)").map((e) => e.textContent.trim()),
      mono: document.querySelectorAll("main .font-mono").length,
      title: document.body.innerText.includes("Junior Policy Analyst") || document.body.innerText.includes("Analis Kebijakan"),
    }));
    await p.evaluate(() => scrollTo(0, 1800)); await p.waitForTimeout(200);
    r.stickyTop = await p.$eval("aside .lg\\:sticky", (e) => Math.round(e.getBoundingClientRect().top));
    console.log(l, JSON.stringify(r, null, 1));
  }
  await b.close();
})();'
```

Expected per locale: five h2s; four career rows as in 4.3; `systems: 10`; `filled` = one entry ("View the CV" / "Lihat CV"); `mono: 0`; `title: false`; `stickyTop` about 96 (the sheet is still in view after scrolling).

**Commit 3:** `feat(about): a dated career page with a sticky fact sheet and counted tools`

---

## Task 5 — Contact with drafts and the time in Nusantara (commit 4)

### 5.1 What

- h1 is the invitation ("Let’s talk about a role or a project."), then the availability line with the live dot, then "It’s 14:05 in Nusantara (WITA, UTC+8). I usually reply within one working day." (static fallback without JS), then the page's actions: EN **Email me** (filled) + Chat on WhatsApp; ID **Chat di WhatsApp** (filled) + Kirim email.
- Channels as large ruled rows: EN Email → WhatsApp → LinkedIn → CV; ID WhatsApp → Email → LinkedIn → CV. The phone number never wraps; the email gets a Copy button; WhatsApp says it opens with a message ready.
- "Start from a draft": two panels, "About a role" / "About a project" ("Soal posisi" / "Soal proyek"), each with its note and two links that open a prefilled email (subject + body) or WhatsApp message. ID lists WhatsApp first.
- No form. No ↗ glyphs.

### 5.2 How

Replace the whole of `app/[locale]/contact/page.tsx`:

```tsx
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PROFILE, mailtoHref, whatsappHref } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import CopyButton from '@/components/CopyButton';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import LocalTime from '@/components/LocalTime';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact' });
  return routeMetadata({ locale, path: '/contact', title: t('title'), description: t('subtitle') });
}

interface Channel {
  key: string;
  term: string;
  value: ReactNode;
  /** Right-hand control or note; `sideClass` places it on small screens. */
  side?: ReactNode;
  sideClass?: string;
}

const BIG_LINK =
  'font-heading text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] text-ink underline decoration-line-strong decoration-1 underline-offset-[0.18em] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const QUIET_LINK =
  'text-body text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'contact' });
  const profile = await getProfile(locale);
  const idFirst = locale === 'id';

  const mailto = mailtoHref(t('email_subject'));
  const wa = whatsappHref(t('whatsapp_message'));

  const email: Channel = {
    key: 'email',
    term: t('email_label'),
    value: (
      <a href={mailto} className={`${BIG_LINK} [overflow-wrap:anywhere]`}>
        {PROFILE.email}
      </a>
    ),
    side: (
      <CopyButton
        value={PROFILE.email}
        copyLabel={t('copy')}
        copiedLabel={t('copied')}
        announcement={t('copied_announcement')}
        failedLabel={t('copy_failed')}
      />
    ),
    sideClass: 'col-start-2 row-span-2 row-start-1 self-center sm:col-start-3 sm:row-span-1',
  };
  const whatsapp: Channel = {
    key: 'whatsapp',
    term: t('whatsapp_label'),
    value: (
      <a href={wa} className={`${BIG_LINK} whitespace-nowrap`}>
        {PROFILE.whatsappDisplay}
      </a>
    ),
    side: <span className="text-label text-subtle">{t('wa_aside')}</span>,
    sideClass: 'col-span-2 row-start-3 sm:col-span-1 sm:col-start-3 sm:row-start-1',
  };
  const channels: Channel[] = [
    ...(idFirst ? [whatsapp, email] : [email, whatsapp]),
    {
      key: 'linkedin',
      term: 'LinkedIn',
      value: (
        <a href={PROFILE.linkedin} className={QUIET_LINK}>
          {PROFILE.linkedin.replace('https://', '')}
        </a>
      ),
    },
    {
      key: 'cv',
      term: 'CV',
      value: (
        <HoverPrefetchLink href="/cv" className={QUIET_LINK}>
          {t('cv_view')}
        </HoverPrefetchLink>
      ),
      side: (
        <a href={PROFILE.cvPdf} download className={`${QUIET_LINK} text-small`}>
          {t('cv_pdf')}
        </a>
      ),
      sideClass: 'col-start-2 row-span-2 row-start-1 self-center sm:col-start-3 sm:row-span-1',
    },
  ];

  const templates = [
    { key: 'role', title: t('tpl_role'), note: t('note_role'), subject: t('tpl_role_subject'), body: t('tpl_role_body'), wa: t('tpl_role_wa') },
    { key: 'project', title: t('tpl_project'), note: t('note_project'), subject: t('tpl_project_subject'), body: t('tpl_project_body'), wa: t('tpl_project_wa') },
  ];

  const emailButton = (href: string, label: string, primary = false, aria?: string) => (
    <Button key="e" href={href} variant={primary ? 'primary' : 'secondary'} aria-label={aria}>
      {label}
    </Button>
  );
  const waButton = (href: string, label: string, primary = false, aria?: string) => (
    <Button key="w" href={href} variant={primary ? 'primary' : 'secondary'} aria-label={aria}>
      {label}
    </Button>
  );

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)]">
      <header className="max-w-doc">
        <h1 className="text-balance font-heading text-display text-ink">{t('subtitle')}</h1>
        <p className="mt-5 inline-flex items-baseline gap-2.5 text-body text-ink">
          <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-live" />
          {profile.availability}
        </p>
        {/* 03's reply_line with the live time; body_v2 until the time is known (globals.css .clock-line) */}
        <div className="clock-line mt-2 max-w-measure text-body text-prose">
          <p className="clock-live">{t.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })}</p>
          <p className="clock-static">{t('body_v2')}</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          {idFirst
            ? [waButton(wa, t('whatsapp_cta'), true), emailButton(mailto, t('email_me'))]
            : [emailButton(mailto, t('email_me'), true), waButton(wa, t('whatsapp_cta'))]}
        </div>
      </header>

      <dl className="mt-12 border-t border-ink">
        {channels.map((c) => (
          <div
            key={c.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-b border-line py-3 sm:min-h-16 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
          >
            <dt className="col-start-1 row-start-1 text-label font-medium text-subtle">{c.term}</dt>
            <dd className="col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1">{c.value}</dd>
            {c.side && <div className={c.sideClass}>{c.side}</div>}
          </div>
        ))}
      </dl>

      <section aria-labelledby="drafts" className="mt-16">
        <h2 id="drafts" className="font-heading text-h2 font-normal text-ink">{t('templates_title')}</h2>
        <p className="mt-2 max-w-measure text-body text-muted">{t('tpl_hint')}</p>
        <div className="mt-6 grid gap-x-(--col-gap) gap-y-10 md:grid-cols-2">
          {templates.map((x) => {
            const viaEmail = emailButton(
              mailtoHref(x.subject, x.body),
              t('email_label'),
              false,
              t('tpl_aria', { channel: t('email_label'), template: x.title })
            );
            const viaWa = waButton(
              whatsappHref(x.wa),
              t('whatsapp_label'),
              false,
              t('tpl_aria', { channel: t('whatsapp_label'), template: x.title })
            );
            return (
              <div key={x.key} className="border-t border-ink pt-4">
                <h3 className="font-heading text-h4 text-ink">{x.title}</h3>
                <p className="mt-2 text-body text-prose">{x.note}</p>
                <div className="mt-4 flex flex-wrap gap-3">{idFirst ? [viaWa, viaEmail] : [viaEmail, viaWa]}</div>
              </div>
            );
          })}
        </div>
      </section>
    </Container>
  );
}
```

`CopyButton` is 03's; its `tone` defaults to `'paper'`, so the page passes none.

### 5.3 Acceptance

Built site:

- `/en/contact/` at 1440: h1, availability, the time sentence with the current WITA time, then "Email me" (filled) and "Chat on WhatsApp"; rows Email, WhatsApp, LinkedIn, CV in that order; "+62 813-5505-6456" on one line; the two draft panels.
- `/id/contact/`: "Chat di WhatsApp" is filled; rows WhatsApp, Email, LinkedIn, CV; in each draft panel the WhatsApp button comes first; panels "Soal posisi" and "Soal proyek".
- The "About a role" email link opens a draft with subject "A role at [company]: [job title]" and a body with line breaks; its WhatsApp link opens `wa.me/6281355056456` with the role text. No link on the page contains `UTC+7`, `WIB` or `↗`.
- 320 px wide: the WhatsApp number still on one line, no horizontal scroll; the email may wrap at any character; Copy is 44 × 44 px or larger.
- With JavaScript off: "Email or WhatsApp is fastest. I’m in Nusantara (WITA, UTC+8)…" in place of the time sentence.

### 5.4 Verify

```bash
# same server on 4173 as in 4.4 (start it again if you stopped it); run from the repo root
node -e '
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const [l, w] of [["en", 1440], ["id", 1440], ["en", 320]]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(`http://127.0.0.1:4173/${l}/contact/`); await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const wa = [...document.querySelectorAll("dl a")].find((a) => a.href.includes("wa.me"));
      return {
        rows: [...document.querySelectorAll("main dl dt")].map((d) => d.textContent),
        time: document.querySelector("main header time")?.textContent ?? null,
        filled: [...document.querySelectorAll("main a, main button")].filter((e) => getComputedStyle(e).backgroundColor === "rgb(17, 20, 22)").map((e) => e.textContent.trim()),
        waLines: Math.round(wa.getBoundingClientRect().height / parseFloat(getComputedStyle(wa).lineHeight)),
        hscroll: document.documentElement.scrollWidth > innerWidth,
        roleDraft: decodeURIComponent([...document.querySelectorAll("#drafts ~ div a")].find((a) => a.href.startsWith("mailto:")).href).slice(0, 80),
      };
    });
    console.log(l, w, JSON.stringify(r)); await p.close();
  }
  await b.close();
})();'
```

Expected: EN rows `["Email","WhatsApp","LinkedIn","CV"]`, ID rows `["WhatsApp","Email","LinkedIn","CV"]`; `time` like `14:05` (EN) / `14.05` (ID); one `filled` entry ("Email me" / "Chat di WhatsApp"); `waLines: 1`; `hscroll: false` at 320; `roleDraft` starts `mailto:officialandifathul@gmail.com?subject=A role at [company]: [job title]&body=Hi Fathul,`.

**Commit 4:** `feat(contact): prefilled drafts per channel, live WITA time, WhatsApp first in Indonesian`

---

## Task 6 — `/cv` as a two-page résumé (commit 5)

### 6.1 What

On screen: a white sheet (`max-w-doc`, 48 rem) on the paper ground. Header: name, headline, location + WITA, contact row (email, WhatsApp, LinkedIn, GitHub, site; 44 px targets on phones). Sections in a 9 rem label rail: Summary (counts computed), Experience (the four roles; the Otorita entry lists the ten systems in two columns with their status), Selected lab work (6 from `showcase.selected`, one line each), Stack (by group, with counts), Education, Languages. Dates right-aligned, tabular. Actions above the sheet: "Download CV (PDF)" (filled) and Print.

On paper: A4, 14 × 16 mm margins, 10 pt, black on white, no sheet border, the folio strip at 10 % ink above the name, no URL suffixes after the contact links, two pages per locale, and the name and contacts always on page 1.

### 6.2 How

**a)** Replace the whole of `app/[locale]/cv/page.tsx`:

```tsx
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPortfolioStats, getSelectedProjects, getStackGroups, getTrackProjects } from '@/lib/content';
import { statusOf } from '@/lib/project';
import { PROFILE, whatsappHref } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata, SITE_URL } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import PrintButton from '@/components/PrintButton';
import StatusMark from '@/components/StatusMark';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cv' });
  return routeMetadata({ locale, path: '/cv', title: t('title'), description: t('meta_description') });
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-section grid gap-x-6 gap-y-2 border-t border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <h2 className="text-label font-semibold text-ink">{title}</h2>
      <div className="min-w-0 space-y-4 text-small leading-relaxed text-prose">{children}</div>
    </section>
  );
}

export default async function CvPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'cv' });
  const tk = await getTranslations({ locale, namespace: 'contact' });

  const profile = await getProfile(locale);
  const stats = getPortfolioStats();
  const government = getTrackProjects('government', locale);
  const selectedLab = getSelectedProjects(locale, 'lab').slice(0, 6);
  const { groups } = getStackGroups(locale);
  const webUrl = `${SITE_URL}/${locale}/cv/`;
  const built = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const contacts = [
    { label: PROFILE.email, href: `mailto:${PROFILE.email}`, nowrap: false },
    { label: PROFILE.whatsappDisplay, href: whatsappHref(tk('whatsapp_message')), nowrap: true },
    { label: PROFILE.linkedin.replace('https://', ''), href: PROFILE.linkedin, nowrap: false },
    { label: PROFILE.github.replace('https://', ''), href: PROFILE.github, nowrap: false },
    { label: SITE_URL.replace('https://', ''), href: SITE_URL, nowrap: false },
  ];

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)] print:p-0">
      <div className="print-hide mx-auto mb-4 flex max-w-doc flex-wrap justify-end gap-3">
        <Button href={PROFILE.cvPdf} variant="primary" download>{t('download')}</Button>
        <PrintButton label={t('print')} />
      </div>

      <article className="cv-sheet mx-auto max-w-doc border border-line bg-sheet p-[clamp(1.25rem,0.5rem+3vw,3.5rem)]">
        <header className="cv-head pb-5">
          <span aria-hidden="true" className="cv-folio" />
          <h1 className="font-heading text-display text-ink">{PROFILE.name}</h1>
          <p className="mt-2 text-lead text-ink">{profile.headline}</p>
          <p className="text-small text-muted">
            {profile.location} · {profile.timezoneLabel}
          </p>
          <ul className="cv-contact print-no-href mt-3 flex flex-wrap gap-x-5 text-small">
            {contacts.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  className={`inline-flex min-h-touch items-center text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink sm:min-h-0 ${
                    c.nowrap ? 'whitespace-nowrap' : '[overflow-wrap:anywhere]'
                  }`}
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </header>

        <CvSection title={t('summary_title')}>
          <p>{t('summary', { government: stats.government, lab: stats.independent, live: stats.live })}</p>
        </CvSection>

        <CvSection title={t('experience_title')}>
          {profile.career.map((r) => (
            <div key={r.key} className="cv-role">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold text-ink">
                  {r.role}, {r.org}
                </h3>
                <p className="tabular-nums text-muted">{r.range}</p>
              </div>
              <p className="text-muted">{[r.place, r.mode, r.unit, r.title].filter(Boolean).join(' · ')}</p>
              {r.body && <p className="mt-1">{r.body}</p>}
              {r.key === 'oikn' && (
                <>
                  <p className="mt-2 font-medium text-ink">{t('systems_title')}</p>
                  <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
                    {government.map((p) => {
                      const s = statusOf(p, locale);
                      return (
                        <li key={p.slug} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                          <HoverPrefetchLink href={`/work/${p.slug}`} className="text-ink no-underline hover:underline">
                            {p.title}
                          </HoverPrefetchLink>
                          <StatusMark status={s.key} label={s.label} className="shrink-0 text-right" />
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              <ul className="mt-2 list-disc space-y-1 ps-5 marker:text-subtle">
                {r.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}
        </CvSection>

        <CvSection title={t('lab_title')}>
          <ul className="space-y-1.5">
            {selectedLab.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  <HoverPrefetchLink href={`/work/${p.slug}`} className="font-medium text-ink no-underline hover:underline">
                    {p.title}
                  </HoverPrefetchLink>
                  <span className="text-muted">: {p.tagline}</span>
                </span>
                <span className="tabular-nums text-muted">{p.timeframe}</span>
              </li>
            ))}
          </ul>
          <p className="text-muted print:hidden">
            <HoverPrefetchLink href="/lab" className="text-ink underline decoration-line-strong underline-offset-4">
              {t('lab_more', { count: stats.independent - selectedLab.length })}
            </HoverPrefetchLink>
          </p>
        </CvSection>

        <CvSection title={t('stack_title')}>
          <dl className="space-y-1">
            {groups
              .filter((g) => g.tools.length > 0)
              .map((g) => (
                <div key={g.key} className="grid gap-x-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="font-medium text-ink">{g.label}</dt>
                  <dd>{g.tools.map((u) => `${u.name} ${u.count}`).join(' · ')}</dd>
                </div>
              ))}
          </dl>
        </CvSection>

        <CvSection title={t('education_title')}>
          <p>{profile.education}</p>
        </CvSection>

        <CvSection title={t('languages_title')}>
          <p>{profile.languages}</p>
        </CvSection>

        <p className="border-t border-line pt-4 text-label text-subtle">{t('web_version', { url: webUrl, date: built })}</p>
      </article>
    </Container>
  );
}
```

`cv.lab_more` exists ("{count} more in the lab"). `cv.generated_note` is no longer read (cleanup phase deletes it).

**b)** `app/globals.css`: append the block below at the end of the file. The screen rule sits in `@layer components` like the other page rules. The print rules are **unlayered**, like 01's global `@media print` block, and come after it in the file. They use `!important` for the same reason 01's do: they must beat Tailwind utilities on the same elements (`p-[clamp(…)]`, `border`, `max-w-doc`, `min-h-touch`). Among unlayered `!important` declarations, order and specificity decide, so a later `.cv-sheet …` rule wins over 01's generic ones. Don't wrap them in `@layer`: for `!important`, a layered declaration beats an unlayered one and an earlier layer beats a later one, which would make the outcome depend on Tailwind's layer order.

```css
/* ------------------------------------------------------------------------
   CV (phase 07): the sheet on screen, two A4 pages on paper.
   ------------------------------------------------------------------------ */
@layer components {
  .cv-folio { display: none; }
}

/* Unlayered on purpose, like the global print block above (see 07 §6.2b). */
@media print {
  @page { size: A4; margin: 14mm 16mm; }
  .cv-sheet {
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    background: #fff !important;
    font-size: 10pt;
  }
  .cv-sheet,
  .cv-sheet :where(h1, h2, h3, p, li, a, span, dt, dd) { color: #000 !important; }
  /* Never hide the name or the contacts on paper. */
  .cv-sheet > header { display: block !important; visibility: visible !important; }
  .cv-contact { display: flex !important; }
  .cv-contact a { min-height: 0 !important; }
  .cv-folio {
    display: block !important;
    height: 5mm;
    margin-bottom: 4mm;
    background-color: #111;
    opacity: 0.1;
    -webkit-mask: url('/images/patterns/folio.svg') 0 0 / 5mm 5mm repeat-x;
    mask: url('/images/patterns/folio.svg') 0 0 / 5mm 5mm repeat-x;
  }
  .cv-sheet h1 { font-size: 22pt !important; line-height: 1.1 !important; }
  .cv-sheet .text-lead { font-size: 11pt !important; }
  .cv-sheet :is(.text-small, .text-label, .text-body) { font-size: 9.5pt !important; line-height: 1.4 !important; }
  .cv-section { display: grid !important; grid-template-columns: 28mm minmax(0, 1fr) !important; padding-block: 2.5mm !important; }
  .cv-section > div > * + * { margin-top: 2mm !important; }
  .cv-role { break-inside: avoid; }
  .cv-sheet a[href]::after { content: none !important; }
}
```

(`:is()` instead of `:where()` on the size rules, so they carry a class's specificity and beat 01's `html, body { font-size: 11pt }` and the utilities' own size.)

`public/images/patterns/folio.svg` comes from 01 (Task 4). If `test -f public/images/patterns/folio.svg` fails, delete the `.cv-folio` span from the page and both `.cv-folio` rules, and say so in the PR.

**c)** Create `scripts/cv-pdf.mjs`. It prints the built `/en/cv/` and `/id/cv/` with the repo's Playwright (the devDependency from 08 Part A; never in CI, never in `prebuild`), reports page counts, and fails if either runs past two pages or loses the name. It serves `out/` itself with the QA kit's server (`scripts/qa/lib.mjs`, on port 4175 so it doesn't collide with a `python3 -m http.server 4173` you left running). By default it writes to the git-ignored `cv-out/`; `--publish` replaces the downloadable PDF with the English print, which is the owner's call (default: don't).

```js
#!/usr/bin/env node
/**
 * Prints /en/cv/ and /id/cv/ from the built site to A4 PDFs. Local only.
 *
 *   npm run build
 *   npm run cv:pdf                 # writes cv-out/cv-{en,id}.pdf
 *   npm run cv:pdf -- --publish    # also replaces public/CV_…pdf with the EN print
 *
 * Uses the repo's Playwright devDependency (08 Part A). If Chromium is
 * missing: npx playwright install chromium. CV_BASE=<url> prints from a
 * server you already run instead of starting one.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { requireOut, startServer } from './qa/lib.mjs';

const OUT = 'cv-out';
const PUBLISHED = 'public/CV_Andi_Fathul_Mukminin_Salahuddin.pdf';

let base = process.env.CV_BASE?.replace(/\/$/, '');
let close = async () => {};
if (!base) {
  requireOut();
  ({ base, close } = await startServer(Number(process.env.CV_PORT || 4175)));
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
let failed = false;

for (const locale of ['en', 'id']) {
  await page.goto(`${base}/${locale}/cv/`, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  const file = `${OUT}/cv-${locale}.pdf`;
  const pdf = await page.pdf({ path: file, format: 'A4', preferCSSPageSize: true, printBackground: false });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const nameVisible = await page.isVisible('.cv-sheet h1');
  const contactVisible = await page.isVisible('.cv-contact');
  console.log(`${locale}: ${pages} page(s), name ${nameVisible ? 'shown' : 'MISSING'}, contacts ${contactVisible ? 'shown' : 'MISSING'} → ${file}`);
  if (pages > 2 || !nameVisible || !contactVisible) failed = true;
}
await browser.close();
await close();

if (process.argv.includes('--publish')) {
  if (failed) console.error('Not publishing: fix the problems above first.');
  else {
    copyFileSync(`${OUT}/cv-en.pdf`, PUBLISHED);
    console.log(`Replaced ${PUBLISHED}`);
  }
}
process.exit(failed ? 1 : 0);
```

In `package.json` `"scripts"`, add `"cv:pdf": "node scripts/cv-pdf.mjs"` as the last entry (after `"qa:lighthouse": …` from 08 Part A; mind the comma on the line before). In `.gitignore`, add a line `cv-out/` under the `/qa-output/` line.

**If a locale prints three pages**, shorten in this order and re-run after each step, stopping as soon as both locales print two pages: (1) `getSelectedProjects(locale, 'lab').slice(0, 6)` → `.slice(0, 4)`; (2) in the CV `@media print` block, the `font-size` of `.cv-sheet :is(.text-small, .text-label, .text-body)` → `9pt`; (3) in the Experience section, replace `{r.points.map((point) => (` with `{r.points.slice(0, r.key === 'oikn' ? undefined : 2).map((point) => (` (only the first two points for roles other than `oikn`). Record which step you needed in the PR. If both locales still print three pages after step 3, stop: put the two page counts and the last line on page 2 into the PR description and ask; don't cut content further.

### 6.3 Acceptance

- Screen, 1440: a white bordered sheet on paper; name, headline, "Nusantara, East Kalimantan · WITA, UTC+8", five contact links; the ten systems listed under the Otorita role with statuses; dates right-aligned; "Download CV (PDF)" is the only filled button.
- 390: contact links are ≥ 44 px tall; the label rail stacks above each section; the WhatsApp number is on one line.
- Print (`npm run cv:pdf`): `en: 2 page(s), name shown, contacts shown` and the same for `id`. Page 1 starts with the folio strip, the name and the contact row, each contact once, no "(https://…)" after them. Black text, no dark fills, no site header, footer or buttons.

### 6.4 Verify

```bash
npm run lint && npx tsc --noEmit --incremental false && npm run build
npm run cv:pdf      # serves out/ itself on 4175; uses the repo's Playwright
```

Open `cv-out/cv-en.pdf` and `cv-out/cv-id.pdf` and read page 1 by eye.

**Commit 5 (with Task 7):** `feat(cv): a two-page résumé on screen and paper, fed by the profile`

---

## Task 7 — Point the rest of the site at the profile (commit 5, continued)

### 7.1 What

After Task 1, `CONTACT`, `SOCIALS` and `PERSON` already come from `PROFILE`, so the back cover, header, palette and case studies pick up the same facts. What remains: hard-coded copies of a fact, and availability / location strings read from page namespaces.

### 7.2 How

**a)** Find hard-coded facts:

```bash
grep -rn "813-5505\|6281355056456\|officialandifathul\|linkedin.com/in\|github.com/andifathulms\"\|tiktok.com/@\|Asia/Makassar\|CV_Andi_Fathul" app components lib --include=*.ts --include=*.tsx | grep -v "^lib/profile.ts"
```

`components/LocalTime.tsx` no longer appears (Task 4.2a). For every other hit, replace the literal with the matching `PROFILE` field (`PROFILE.whatsappDisplay`, `PROFILE.whatsapp`, `PROFILE.email`, `PROFILE.linkedin`, `PROFILE.github`, `PROFILE.tiktok`, `PROFILE.timeZone`, `PROFILE.cvPdf`), importing `{ PROFILE } from '@/lib/profile'` (client-safe). Where the file already imports `CONTACT` from `@/lib/site`, `CONTACT.<field>` is equally right (it is a view of `PROFILE`). `app/global-not-found.tsx` may keep literals (it renders outside every layout; leave it).

**b)** Availability: one source, `profile.availability` (CONTRACTS §5.1). After 06 it has exactly two readers of the old key, and both switch in this commit:

1. `app/[locale]/layout.tsx` (03 wrote it): under the line `const th = await getTranslations({ locale, namespace: 'home' });` add

   ```tsx
     const tp = await getTranslations({ locale, namespace: 'profile' });
   ```

   and replace `availability={th('hero.availability')}` with `availability={tp('availability')}`. If `th` then has no other use in the file (`grep -n "th(" "app/[locale]/layout.tsx"`), delete its line.
2. `app/[locale]/page.tsx` (home, 04): after the line `const tcvEn = await getTranslations({ locale: 'en', namespace: 'cv' });` add

   ```tsx
     const tp = await getTranslations({ locale, namespace: 'profile' });
   ```

   and replace `availability={t('hero.availability')}` with `availability={tp('availability')}`.

The header passes the string on to the mobile menu as a prop, so no client component reads the `profile` namespace and `CLIENT_NAMESPACES` stays as it is. Then confirm nothing else reads the old keys:

```bash
grep -rn "hero.availability\|'location')\|location_value\|headline')" app components --include=*.tsx
```

Expected: no line that reads `home.hero.availability`, `cv.location`, `cv.headline` or `about.location_value` (`tp('location')`, `tp('headline')` and 04's `t('hero.location')` / `t('hero.headline')` are fine). The back cover's channel order and the WhatsApp `whitespace-nowrap` stay as 03 built them.

**c)** Remove the copies this phase made redundant, from both `messages/en.json` and `messages/id.json`: `about.role_value`, `about.directorate_label`, `about.directorate_value`, `about.location_label`, `about.location_value`, `about.pull_quote`, `about.connect_label`, `about.selected_work_label`, `about.view_all_work`, `about.availability`, `about.cta_title`, `about.cta_body`, `about.cta_button`, `about.cta_cv`, `contact.availability`, `contact.body`, `contact.note`, `contact.channels_label`, `contact.also_label`, `contact.resume_download`, `cv.name`, `cv.headline`, `cv.location`, `cv.contact_title`, `cv.generated_note`, `cv.government_title`, `home.hero.availability`. Keep `about.availability_label` (the fact sheet reads it). Then re-run the parity check (2.6), rebuild, and check that no page asks for a removed key (next-intl logs `MISSING_MESSAGE` during the build and renders the key path as text):

```bash
npm run build 2>&1 | grep -c MISSING_MESSAGE
grep -rlE "(about\.(role_value|directorate_label|directorate_value|location_label|location_value|pull_quote|connect_label|selected_work_label|view_all_work|availability|cta_title|cta_body|cta_button|cta_cv)|contact\.(availability|body|note|channels_label|also_label|resume_download)|cv\.(name|headline|location|contact_title|generated_note|government_title)|home\.hero\.availability)\b" out --include=*.html
```

Expected: `0`, then nothing. A hit names the file that still reads a removed key: switch that reader to `profile` (as in b), or, if it isn't one of this phase's pages, put the key back and name the reader in the PR.

### 7.3 Acceptance

- The grep in 7.2a prints nothing (outside `lib/profile.ts` and `app/global-not-found.tsx`).
- `/en/`, `/en/work/aksara/` and `/id/contact/` show the same WhatsApp number and email as `/en/about/` (the back cover on every page, the contact rows on Contact). The availability sentence on `/en/` (first screen), in the 390 px mobile menu and on `/en/about/` and `/en/contact/` is the same `profile.availability` text.
- Changing `PROFILE.whatsappDisplay` in `lib/profile.ts` (try it locally, then revert) changes the number on About, Contact, CV, the back cover and the case-study print block after a rebuild.
- `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass; message parity prints `[] []`.

---

## Done when

- [ ] `lib/profile.ts` holds every contact fact, the time zone, the employer and the CV file; `lib/site.ts` derives `CONTACT`/`SOCIALS`/`PERSON` from it; JSON-LD comes from `personJsonLd()` with address, alumni, languages and telephone.
- [ ] `cv.experience` carries `key`, `start`, `end`, `place`, `mode` (+ `unit`, `title` for OIKN) in both locales with identical dates; the free-text `meta` is gone; in the same commit `lib/career.ts` reads `start`/`end` (CONTRACTS §5.1) and the home career record is unchanged.
- [ ] `profile.availability` is the only availability string: the layout (header, mobile menu) and home read it; `home.hero.availability`, `cv.location` and the other keys in 7.2c are gone; the build logs no `MISSING_MESSAGE`.
- [ ] About: name, headline, Short/Long bio with Copy, At Otorita IKN (10 systems with status), dated Career with overlaps stated, Education, After hours, grouped and counted Tools with the "not counted" line; sticky fact sheet with portrait, employer, Nusantara + WITA + live time, languages, availability, links, View CV + PDF.
- [ ] Contact: invitation h1, availability, 03's `reply_line` with the live WITA time (`body_v2` without JavaScript), one filled button (EN Email me, ID Chat di WhatsApp), ruled channels in locale order, Copy, nowrap WhatsApp number, role/project drafts for email and WhatsApp.
- [ ] CV: white sheet on screen; two A4 pages per locale with the name and contacts on page 1; `npm run cv:pdf` passes.
- [ ] No hard-coded contact fact outside `lib/profile.ts`; redundant message keys removed; EN/ID parity; no `LocalTimeLine`, no second `StatusMark`, no `{time}` version of `contact.reply_line`.
- [ ] `QA_PHASE=7 npm run qa` ends with `Gate passed.` (08 Part B), and Lighthouse lines for `/en/`, `/id/`, `/en/work/daily-taqwa/`, `/en/about/`, `/en/contact/` and `/en/cv/` are in the PR.
- [ ] `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` pass.

## Commits

On `redesign/07-about-contact-cv`, in this order:

```
refactor(profile): one profile source for contact facts, career dates and JSON-LD
feat(stack): group the counted stack by job, name what isn't counted
feat(about): a dated career page with a sticky fact sheet and counted tools
feat(contact): prefilled drafts per channel, live WITA time, WhatsApp first in Indonesian
feat(cv): a two-page résumé on screen and paper, fed by the profile
```

End each message with the attribution lines your session requires. One PR; the owner merges. In the PR description list: the readers of `cv.experience` and of the availability key you found (Before you start, step 5) and how each was switched; the shortening step the CV needed, if any; and that `npm run cv:pdf -- --publish` would replace the hand-made PDF (not run). Add the 08 Part B gate summary, Lighthouse lines and fold screenshots.

## Hand-off notes

- Facts live in `lib/profile.ts` (client-safe); localised profile copy in the `profile` namespace and `cv.experience` / `cv.education` / `cv.languages`; `getProfile(locale)` in `lib/profile.server.ts` joins them for server components. `careerStartYear()` returns the same year (2021) the home page computes from `careerRoles()`; home keeps its own computation.
- `lib/career.ts` (04's file) now reads `start`/`end` from `cv.experience`; its `CvEntry` is the one entry type (`CareerEntryMessage` in `lib/profile.ts` is an alias of it).
- A sentence with a live time is `t.rich(key, { clock: () => <LocalTime locale={locale} /> })` inside a `.clock-line`, with `.clock-live` / `.clock-static` children for the no-JavaScript wording (`app/globals.css`, Task 4.2a). Don't add a second clock component.
- When a job changes: edit `cv.experience` in both message files (same `key`, `start`, `end`), nothing else. When a number or address changes: edit `lib/profile.ts`.
- `content/stack.json` now has `groups`, `other` and `notTools`. A new tool with no group shows under "Other" on About and the CV until someone adds it to a group; `scripts/check-content.mjs` could warn on that (not added here).
- The portrait is still the 941 px three-quarter shot, scaled 1.6× in the 4:5 frame (owner input: a ≥ 1,600 px head-and-shoulders original).
- The downloadable PDF (`public/CV_Andi_Fathul_Mukminin_Salahuddin.pdf`) is still the owner's hand-made file; it uses the full name with "Salahuddin". `npm run cv:pdf -- --publish` replaces it with the printed web CV if the owner wants the two to match.
