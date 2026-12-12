#!/usr/bin/env node
/**
 * One-shot codemod: meta.json v1 → v2, and screenshots/ → screens/.
 * docs/redesign/02-content-model.md, Task 10. Run once on a clean tree:
 *   node scripts/migrate-v2.mjs --dry   # print the plan, change nothing
 *   node scripts/migrate-v2.mjs         # do it (git mv / git rm)
 * Then: npm run media -- --all
 * Deleted in Task 17.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');
const DRY = process.argv.includes('--dry');

// Lab topic per project (keys from content/taxonomy.json).
const TOPICS = {
  'indonesia-in-data': ['climate-watch', 'gempa-watch', 'pola-hujan', 'nusantara-languages', 'zero-shadow-day', 'tide-analysis', 'morfologi-kota', 'mixed-traffic-simulator', 'seat-allocation'],
  'how-software-works': ['raft-simulator', 'git-rebase-simulator', 'myers-visualizer', 'query-planner', 'sketch-lab', 'isolation-anomaly', 'congestion-lab', 'compression-lab', 'linkage', 'oracle', 'stemmer-visualizer'],
  'money-work-daily-life': ['doserx', 'anatomi-rupiah', 'anatomi-qris', 'kpr-simulator', 'faraid-visualizer', 'gizi-masakan', 'terbilang', 'tanggal-merah', 'wa-scrum-bot'],
  'culture-faith-language': ['falak-visualizer', 'lontara', 'rumah-adat-nusantara', 'angklung-simulator', 'selapan', 'quranlytics', 'sanad', 'language-lineage', 'history-explorer'],
  'science-and-play': ['scimotion', 'periodic-lens', 'spectrogram', 'field-atlas', 'sports-codex', 'cubiq', 'chipfire', 'congklak', 'mind-reader'],
};
const TOPIC_OF = Object.fromEntries(Object.entries(TOPICS).flatMap(([k, slugs]) => slugs.map((s) => [s, k])));

// Day precision and launch dates from the 19 portfolio-context/v2 fact sheets.
const DATES = {
  aksara: { start: '2026-07-06', end: 'ongoing', launched: null },
  'anatomi-rupiah': { start: '2026-08-13', end: '2026-09-26', launched: null },
  'climate-watch': { start: '2026-07-03', end: '2026-09-28', launched: null },
  cubiq: { start: '2026-05-03', end: '2026-09-28', launched: '2026-09-28' },
  doserx: { start: '2026-06-20', end: '2026-09-27', launched: null },
  'falak-visualizer': { start: '2026-07-05', end: 'ongoing', launched: null },
  'faraid-visualizer': { start: '2026-07-04', end: '2026-09-28', launched: null },
  'field-atlas': { start: '2026-09-23', end: '2026-09-27', launched: null },
  'gempa-watch': { start: '2026-07-01', end: '2026-09-27', launched: '2026-08-04' },
  'history-explorer': { start: '2026-09-03', end: 'ongoing', launched: null },
  'language-lineage': { start: '2026-09-23', end: '2026-09-27', launched: null },
  'mind-reader': { start: '2026-09-04', end: '2026-09-26', launched: null },
  'mixed-traffic-simulator': { start: '2026-09-02', end: '2026-09-28', launched: null },
  'morfologi-kota': { start: '2026-08-20', end: '2026-09-27', launched: null },
  'nusantara-languages': { start: '2026-08-12', end: '2026-09-27', launched: null },
  'periodic-lens': { start: '2026-08-20', end: '2026-09-29', launched: null },
  'pola-hujan': { start: '2026-08-17', end: '2026-09-29', launched: null },
  'sports-codex': { start: '2026-09-05', end: '2026-09-27', launched: null },
  'zero-shadow-day': { start: '2026-08-13', end: '2026-09-28', launched: null },
};
const SOLO = new Set(Object.keys(DATES)); // every v2 fact sheet says "team: solo"

// release overrides (DESIGN-SPEC §9.1): everything else is derived from v1.
const RELEASE = { 'dashboard-sakti': 'unreleased', 'wa-scrum-bot': 'internal' };
const ACCESS = { montara: 'internal', edutara: 'internal', 'wa-scrum-bot': 'internal' };
const STATUS_NOTES = {
  'dashboard-sakti': { en: 'Awaiting Ministry credentials', id: 'Menunggu kredensial Kemenkeu' },
  montara: { en: 'Private, awaiting launch', id: 'Privat, menunggu peluncuran' },
  edutara: { en: 'Private, switch-over pending', id: 'Privat, peralihan tertunda' },
  quranlytics: { en: 'Not online yet, source open', id: 'Belum online, kode terbuka' },
  sanad: { en: 'Not online yet, source open', id: 'Belum online, kode terbuka' },
  'wa-scrum-bot': { en: 'Team tool, no public link', id: 'Alat tim, tanpa tautan publik' },
};
// Government-only fields: drafts from the redesign (wf2/final/tools/build.cjs
// EXTRA), for the owner to approve. headline/outcome: an index into metrics,
// or "result" for glance.result.
const GOV = {
  aksara: {
    domain: { en: 'Knowledge library', id: 'Perpustakaan pengetahuan' },
    problem: { en: 'Knowledge from ten Eselon-1 units sat in a system with no search, so staff asked colleagues for files over chat.', id: 'Pengetahuan dari sepuluh unit Eselon-1 tersimpan di sistem tanpa pencarian, jadi staf meminta file ke rekan lewat chat.' },
    headline: 'result', outcome: 'result',
  },
  'daily-taqwa': {
    domain: { en: 'Attendance at Masjid Negara', id: 'Presensi di Masjid Negara' },
    problem: { en: 'Paper sign-in sheets could be filled in afterwards, and a simple web check-in could be faked from outside the mosque.', id: 'Daftar hadir kertas bisa diisi belakangan, dan presensi web sederhana bisa dipalsukan dari luar masjid.' },
    headline: 0, outcome: 0,
  },
  lantara: {
    domain: { en: 'Permit engine', id: 'Mesin perizinan' },
    problem: { en: 'Otorita IKN issues permits in 31 regulated sectors, and in most government systems a developer hardcodes every permit type.', id: 'Otorita IKN menerbitkan izin di 31 sektor yang diatur, dan di kebanyakan sistem pemerintah setiap jenis izin di-hardcode oleh developer.' },
    headline: 0, outcome: 1,
  },
  ekiosk: {
    domain: { en: 'Kiosks and live bus tracking', id: 'Kios dan pelacakan bus live' },
    problem: { en: 'Changing what a kiosk showed meant touching the device, and the old bus service kept no history and no arrival times.', id: 'Mengubah isi kios berarti menyentuh perangkatnya, dan layanan bus lama tidak menyimpan riwayat maupun waktu kedatangan.' },
    headline: 1, outcome: 1,
  },
  emonev: {
    domain: { en: 'Development monitoring', id: 'Pemantauan pembangunan' },
    problem: { en: 'Dozens of work units report progress every quarter, and those reports were assembled by hand with no single view.', id: 'Puluhan unit kerja melaporkan progres setiap triwulan, dan laporannya disusun manual tanpa satu tampilan bersama.' },
    headline: 2, outcome: 0,
  },
  jdih: {
    domain: { en: 'Legal documents', id: 'Dokumen hukum' },
    problem: { en: 'OIKN’s own regulations sat in email threads and on local drives, so the public had no way to find them.', id: 'Peraturan OIKN tersimpan di utas email dan drive lokal, sehingga publik tidak punya cara untuk menemukannya.' },
    headline: 1, outcome: 1,
  },
  'jejak-penanaman': {
    domain: { en: 'Tree-planting check-in', id: 'Absen penanaman pohon' },
    problem: { en: 'Tree-planting attendance lived on paper forms and spreadsheets, and nobody could tell whether a participant was on site.', id: 'Absen penanaman pohon dicatat di formulir kertas dan spreadsheet, dan tidak ada yang bisa memastikan peserta hadir di lokasi.' },
    headline: 0, outcome: 0,
  },
  'dashboard-sakti': {
    domain: { en: 'Budget data pipeline', id: 'Pipeline data anggaran' },
    problem: { en: 'Figures for six budget units meant logging into SAKTI, downloading an Excel file per unit and stitching them by hand.', id: 'Angka enam satker didapat dengan masuk ke SAKTI, mengunduh Excel per satker, lalu menggabungkannya manual.' },
    headline: 0, outcome: 0,
  },
  montara: {
    domain: { en: 'Construction monitoring', id: 'Pemantauan konstruksi' },
    problem: { en: 'Many contractors build Nusantara at once, and their progress reports moved through spreadsheets and email with no record of approvals.', id: 'Banyak kontraktor membangun Nusantara bersamaan, dan laporan progresnya beredar lewat spreadsheet dan email tanpa catatan persetujuan.' },
    headline: 0, outcome: 0,
  },
  edutara: {
    domain: { en: 'Learning platform', id: 'Platform pembelajaran' },
    problem: { en: 'The old training platform had no automated tests, so every change risked breaking mandatory training for its users.', id: 'Platform pelatihan lama tidak punya tes otomatis, jadi setiap perubahan berisiko merusak pelatihan wajib penggunanya.' },
    headline: 0, outcome: 0,
  },
};
// Extra screen fields already drafted (DESIGN-SPEC): the exhibit crop and alt text.
const SCREEN_EXTRA = {
  'daily-taqwa': {
    'beranda.webp': {
      preview: { x: 265, y: 330, w: 866 },
      alt: {
        en: 'Daily Taqwa web portal: the banner that sends check-ins to the mobile app, above the day’s prayer windows at Masjid Negara IKN in WITA',
        id: 'Portal web Daily Taqwa: banner yang mengarahkan presensi ke aplikasi mobile, di atas jendela waktu salat hari itu di Masjid Negara IKN dalam WITA',
      },
    },
  },
};
const CAPTIONS = {
  jdih: { 'home.webp': { en: 'Public home page with document search', id: 'Beranda publik dengan pencarian dokumen' } },
};
const ALIASES = JSON.parse(readFileSync(join(ROOT, 'content/stack.json'), 'utf8')).aliases;
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const KEY_ORDER = ['manifest', 'slug', 'title', 'track', 'problemShape', 'topics', 'tagline', 'glance', 'skills', 'categoryTags', 'techStack', 'role', 'team', 'dates', 'release', 'statusNote', 'access', 'liveUrl', 'stagingUrl', 'repos', 'domain', 'problem', 'headline', 'outcome', 'metrics', 'media', 'id', 'source'];

const log = (...a) => console.log(...a);
const git = (...args) => (DRY ? log('  git', args.join(' ')) : execFileSync('git', args, { cwd: ROOT, stdio: 'inherit' }));
const md5 = (f) => createHash('md5').update(readFileSync(f)).digest('hex');
const kebab = (s) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function imageSize(file) {
  const buf = readFileSync(file);
  if (buf.toString('ascii', 12, 16) === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (buf.toString('ascii', 12, 16) === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
  if (buf.toString('ascii', 12, 16) === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (buf[0] === 0x89) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  throw new Error(`can't read the size of ${file}`);
}

function parseTimeframe(tf) {
  const t = tf.replace(/\s*[–-]\s*/g, ' – ').trim();
  const m = /^([A-Z][a-z]{2})(?: (\d{4}))?(?: – ([A-Z][a-z]{2}|present)(?: (\d{4}))?)?$/.exec(t);
  if (!m) throw new Error(`unreadable timeframe "${tf}"`);
  const [, m1, y1, m2, y2] = m;
  if (!m2) return { start: `${y1}-${MONTHS[m1]}`, end: `${y1}-${MONTHS[m1]}`, launched: null };
  if (m2 === 'present') return { start: `${y1}-${MONTHS[m1]}`, end: 'ongoing', launched: null };
  return { start: `${y1 ?? y2}-${MONTHS[m1]}`, end: `${y2}-${MONTHS[m2]}`, launched: null };
}

function releaseOf(slug, v1) {
  if (RELEASE[slug]) return RELEASE[slug];
  if (v1.status === 'private') return 'private';
  if (v1.liveIsStaging) return 'staging';
  if (v1.liveUrl && v1.access === 'internal') return 'internal';
  if (v1.liveUrl && v1.access === 'registration') return 'registration';
  if (v1.liveUrl) return 'live';
  return 'unreleased';
}

function reposOf(githubUrl) {
  const urls = githubUrl == null ? [] : Array.isArray(githubUrl) ? githubUrl : [githubUrl];
  return urls.map((raw) => {
    const url = raw.replace(/\.git$/, '');
    const repo = { url };
    if (urls.length > 1) {
      repo.label = /front/i.test(url.split('/').pop()) ? { en: 'Frontend', id: 'Frontend' } : { en: 'Backend', id: 'Backend' };
    }
    repo.public = !/github\.com\/thdoikn\//.test(url);
    return repo;
  });
}

function migrateMedia(slug, v1) {
  const dir = join(IMAGES, slug);
  const shotsDir = join(dir, 'screenshots');
  const screensDir = join(dir, 'screens');
  const files = existsSync(shotsDir)
    ? readdirSync(shotsDir)
        .filter((f) => /\.(webp|png|jpe?g)$/i.test(f))
        .sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0) || a.localeCompare(b))
    : [];
  if (files.length && !DRY) mkdirSync(screensDir, { recursive: true });

  const used = new Set();
  const byHash = new Map();
  const screens = [];
  for (const f of files) {
    const base = f.replace(/\.[a-z]+$/i, '').replace(/^\d+[_\s-]+/, '').trim();
    const stem = kebab(base) || 'screen';
    let name = stem;
    for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
    used.add(name);
    const file = `${name}${extname(f).toLowerCase()}`;
    const src = join(shotsDir, f);
    const [width, height] = imageSize(src);
    byHash.set(md5(src), file);
    screens.push({
      file,
      device: height > width ? 'mobile' : 'desktop',
      W: width,
      H: height,
      caption: CAPTIONS[slug]?.[file] ?? { en: base, id: base },
      ...(SCREEN_EXTRA[slug]?.[file] ?? {}),
    });
    git('mv', src, join(screensDir, file));
  }

  let hero = null;
  const heroFile = join(dir, 'hero.webp');
  if (existsSync(heroFile)) {
    const match = v1.heroImage ? byHash.get(md5(heroFile)) : undefined;
    if (match) {
      hero = match;
      git('rm', '-q', heroFile);
    } else if (v1.heroImage) {
      let name = 'home';
      for (let n = 2; used.has(name); n++) name = `home-${n}`;
      const file = `${name}.webp`;
      const [width, height] = imageSize(heroFile);
      if (!DRY) mkdirSync(screensDir, { recursive: true });
      screens.unshift({
        file,
        device: height > width ? 'mobile' : 'desktop',
        W: width,
        H: height,
        caption: CAPTIONS[slug]?.[file] ?? { en: 'Home', id: 'Beranda' },
      });
      git('mv', heroFile, join(screensDir, file));
      hero = file;
    } else {
      git('rm', '-q', heroFile);
    }
  }
  const cover = join(dir, 'cover.svg');
  if (existsSync(cover)) git('rm', '-q', cover);
  if (!DRY && existsSync(shotsDir)) rmSync(shotsDir, { recursive: true, force: true }); // only .DS_Store can be left

  // v1 heroImage "" (wa-scrum-bot after phase 0) or cover.svg → no hero.
  if (!hero && v1.heroImage && !v1.heroImage.endsWith('.svg') && screens.length) {
    hero = (screens.find((s) => s.device === 'desktop') ?? screens[0]).file;
  }
  return { hero, focus: '50% 0%', screens, preview: null, privacyReviewed: null };
}

function build(slug, v1, media) {
  const release = releaseOf(slug, v1);
  const track = v1.categoryTags.includes('Government') ? 'government' : 'lab';
  if (track === 'lab' && !TOPIC_OF[slug]) throw new Error(`${slug}: no topic in the TOPICS table`);
  if (track === 'government' && !GOV[slug]) throw new Error(`${slug}: no domain/problem in the GOV table`);
  const seen = new Set();
  const out = {
    manifest: 2,
    slug,
    title: v1.title,
    track,
    problemShape: v1.problemShape,
    topics: track === 'lab' ? [TOPIC_OF[slug]] : [],
    tagline: v1.tagline,
    glance: v1.glance,
    skills: v1.skills,
    categoryTags: v1.categoryTags,
    techStack: v1.techStack.map((t) => ALIASES[t] ?? t).filter((t) => !seen.has(t) && seen.add(t)),
    role: v1.role,
    team: SOLO.has(slug) ? 1 : undefined,
    dates: DATES[slug] ?? parseTimeframe(v1.timeframe),
    release,
    statusNote: STATUS_NOTES[slug],
    access: ACCESS[slug] ?? v1.access ?? 'public',
    liveUrl: release === 'staging' ? null : v1.liveUrl ?? null,
    stagingUrl: release === 'staging' ? v1.liveUrl : null,
    repos: reposOf(v1.githubUrl),
    ...(track === 'government' ? GOV[slug] : {}),
    metrics: v1.metrics,
    media,
    id: v1.id,
    source: v1.source,
  };
  const ordered = {};
  for (const k of KEY_ORDER) if (out[k] !== undefined) ordered[k] = out[k];
  return ordered;
}

let count = 0;
for (const slug of readdirSync(PROJECTS).sort()) {
  if (slug.startsWith('_')) continue;
  const metaPath = join(PROJECTS, slug, 'meta.json');
  if (!existsSync(metaPath)) continue;
  const v1 = JSON.parse(readFileSync(metaPath, 'utf8'));
  if (v1.manifest === 2) {
    log(`${slug}: already v2, skipped`);
    continue;
  }
  log(`${slug}`);
  const v2 = build(slug, v1, migrateMedia(slug, v1));
  log(`  ${v2.track} · ${v2.release} · ${v2.dates.start}→${v2.dates.end} · hero ${v2.media.hero} · ${v2.media.screens.length} screens`);
  if (!DRY) writeFileSync(metaPath, JSON.stringify(v2, null, 2) + '\n');
  count++;
}
log(`\n${DRY ? 'Would migrate' : 'Migrated'} ${count} manifests.${DRY ? '' : ' Next: npm run media -- --all'}`);
