#!/usr/bin/env node
/**
 * Content gate for manifest v2 (docs/redesign/02-content-model.md).
 * Runs in prebuild. Errors fail the build; warnings print.
 *
 *   node scripts/check-content.mjs              every project
 *   node scripts/check-content.mjs <slug> …     only those
 *   node scripts/check-content.mjs --verbose    list every warning
 *
 * Plain Node, no dependencies.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');
const args = process.argv.slice(2);
const VERBOSE = args.includes('--verbose');
const only = args.filter((a) => !a.startsWith('--'));

// Government projects that had screens before the privacy gate existed. They
// only warn until the owner signs each one off (OWNER-INPUTS.md, A3) by
// setting media.privacyReviewed; then remove the slug from this list. Every
// other project with screens errors without a sign-off.
const PRIVACY_PENDING = new Set(['aksara', 'daily-taqwa', 'dashboard-sakti', 'ekiosk', 'emonev', 'jdih', 'jejak-penanaman', 'lantara']);

const ENUM = {
  track: ['government', 'lab'],
  problemShape: ['workflow', 'data', 'explainer', 'tool', 'game'],
  release: ['live', 'registration', 'internal', 'staging', 'unreleased', 'private'],
  access: ['public', 'internal', 'registration'],
  device: ['desktop', 'mobile'],
  data: ['real', 'demo', 'blurred'],
};
const TOPICS = JSON.parse(readFileSync(join(ROOT, 'content/taxonomy.json'), 'utf8')).topics.map((t) => t.key);
const ALIASES = existsSync(join(ROOT, 'content/stack.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'content/stack.json'), 'utf8')).aliases ?? {}
  : {};
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;

function imageSize(file) {
  const buf = readFileSync(file);
  const fourcc = buf.toString('ascii', 12, 16);
  if (fourcc === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (fourcc === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
  }
  if (fourcc === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (buf[0] === 0x89) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  return null;
}

/** Number of ### headings under "## What I built" / "## Yang saya bangun". */
function decisionCount(mdx, heading) {
  const re = new RegExp(`^##\\s+${heading}\\s*$([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, 'm');
  const body = re.exec(mdx)?.[1] ?? '';
  return (body.match(/^###\s+/gm) ?? []).length;
}

const slugs = readdirSync(PROJECTS)
  .filter((f) => !f.startsWith('_') && statSync(join(PROJECTS, f)).isDirectory())
  .filter((f) => only.length === 0 || only.includes(f))
  .sort();

const report = [];
const iconHashes = new Map();
let captionTwins = 0;
const manifests = new Map();

for (const slug of slugs) {
  const errors = [];
  const warnings = [];
  const metaFile = join(PROJECTS, slug, 'meta.json');
  if (!existsSync(metaFile)) {
    report.push({ slug, errors: ['meta.json missing'], warnings });
    continue;
  }
  let m;
  try {
    m = JSON.parse(readFileSync(metaFile, 'utf8'));
  } catch (e) {
    report.push({ slug, errors: [`meta.json is not valid JSON: ${e.message}`], warnings });
    continue;
  }
  manifests.set(slug, m);

  if (m.manifest !== 2) errors.push('"manifest" must be 2 (run the v2 migration)');
  if (m.slug !== slug) errors.push(`slug "${m.slug}" doesn't match the folder`);
  for (const key of ['title', 'tagline', 'role']) if (!m[key]) errors.push(`"${key}" is missing`);
  for (const [key, allowed] of Object.entries({ track: ENUM.track, problemShape: ENUM.problemShape, release: ENUM.release, access: ENUM.access })) {
    if (!allowed.includes(m[key])) errors.push(`${key} "${m[key]}" is not one of ${allowed.join(' | ')}`);
  }
  if (!m.glance?.for || !m.glance?.result) errors.push('glance.for and glance.result are required');
  if (!Array.isArray(m.skills) || m.skills.length < 3 || m.skills.length > 4) errors.push('skills needs 3–4 entries');
  if (!Array.isArray(m.techStack) || m.techStack.length === 0) errors.push('techStack is empty');
  else if (m.techStack.length > 10) warnings.push(`techStack has ${m.techStack.length} entries (max 10)`);
  for (const t of m.techStack ?? []) if (ALIASES[t]) warnings.push(`techStack "${t}" is an alias; write "${ALIASES[t]}"`);
  if (m.team !== undefined && !(Number.isInteger(m.team) && m.team >= 1)) errors.push('team must be an integer ≥ 1');

  // Topics
  if (!Array.isArray(m.topics)) errors.push('topics must be an array');
  else {
    for (const t of m.topics) if (!TOPICS.includes(t)) errors.push(`unknown topic "${t}" (content/taxonomy.json has ${TOPICS.join(', ')})`);
    if (m.topics.length > 2) errors.push('at most 2 topics');
    if (m.track === 'lab' && m.topics.length === 0) errors.push('a lab project needs 1–2 topics');
    if (m.track === 'government' && m.topics.length) warnings.push('government projects take no topics');
  }

  // Dates
  const d = m.dates ?? {};
  const isDate = (v) => MONTH.test(v) || DAY.test(v);
  if (!isDate(d.start)) errors.push('dates.start must be YYYY-MM or YYYY-MM-DD');
  if (d.end !== 'ongoing' && !isDate(d.end)) errors.push('dates.end must be YYYY-MM, YYYY-MM-DD or "ongoing"');
  if (isDate(d.start) && isDate(d.end) && d.end.slice(0, 7) < d.start.slice(0, 7)) errors.push('dates.end is before dates.start');
  if (d.launched != null && !DAY.test(d.launched)) errors.push('dates.launched must be YYYY-MM-DD or null');

  // Release vs URLs
  const url = (v) => v === null || /^https?:\/\//.test(String(v));
  if (!url(m.liveUrl)) errors.push('liveUrl must be a URL or null');
  if (!url(m.stagingUrl ?? null)) errors.push('stagingUrl must be a URL or null');
  if (['live', 'registration'].includes(m.release) && !m.liveUrl) errors.push(`release "${m.release}" needs a liveUrl`);
  if (m.release === 'staging' && !m.stagingUrl) errors.push('release "staging" needs a stagingUrl');
  if (['private', 'staging'].includes(m.release) && m.liveUrl) errors.push(`release "${m.release}" must have liveUrl null`);
  if (m.release === 'live' && m.access === 'internal') errors.push('a login-only URL is release "internal", not "live"');
  if (m.release === 'registration' && m.access !== 'registration') errors.push('release "registration" needs access "registration"');
  if (m.statusNote && (!m.statusNote.en || !m.statusNote.id)) errors.push('statusNote needs en and id');
  if (m.statusNote && Math.max(words(m.statusNote.en), words(m.statusNote.id)) > 6) warnings.push('statusNote is longer than 6 words');

  // Government fields: what the register, dossier and share image print.
  const ref = (v) => v === undefined || v === 'result' || (Number.isInteger(v) && v >= 0 && v < (m.metrics?.length ?? 0));
  if (m.track === 'government') {
    if (!m.domain?.en || !m.domain?.id) errors.push('government projects need domain {en, id}');
    else if (Math.max(words(m.domain.en), words(m.domain.id)) > 5) warnings.push('domain is longer than 4 words');
    if (!m.problem?.en || !m.problem?.id) errors.push('government projects need problem {en, id}');
    else if (Math.max(words(m.problem.en), words(m.problem.id)) > 26) warnings.push('problem is longer than 24 words');
  }
  if (!ref(m.headline)) errors.push(`headline ${JSON.stringify(m.headline)} must be "result" or an index into metrics`);
  if (!ref(m.outcome)) errors.push(`outcome ${JSON.stringify(m.outcome)} must be "result" or an index into metrics`);
  if (m.outcomeIsReal !== undefined && typeof m.outcomeIsReal !== 'boolean') errors.push('outcomeIsReal must be true or false');
  for (const s of m.surfaces ?? []) if (!s.name?.en || !s.name?.id || !s.what?.en || !s.what?.id) errors.push('surfaces[] need name and what in en and id');

  // Repos
  if (!Array.isArray(m.repos)) errors.push('repos must be an array');
  else {
    for (const r of m.repos) {
      if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(r.url ?? '')) errors.push(`repo URL "${r.url}" must be https://github.com/<owner>/<name> without .git`);
      if (typeof r.public !== 'boolean') errors.push(`repo ${r.url}: "public" must be true or false`);
      if (m.repos.length > 1 && (!r.label?.en || !r.label?.id)) errors.push(`repo ${r.url}: a label {en, id} is required when there are 2+ repos`);
    }
  }

  // Copy
  if (!m.id?.tagline || !m.id?.glance || !m.id?.skills || !m.id?.metrics) errors.push('id needs tagline, glance, skills and metrics');
  if ((m.metrics?.length ?? 0) < 2 || (m.metrics?.length ?? 0) > 4) errors.push('metrics needs 2–4 entries');
  if ((m.id?.metrics?.length ?? 0) !== (m.metrics?.length ?? 0)) errors.push('id.metrics must have as many entries as metrics');

  // Media
  const media = m.media ?? {};
  const screens = Array.isArray(media.screens) ? media.screens : [];
  if (!Array.isArray(media.screens)) errors.push('media.screens must be an array');
  const dir = join(IMAGES, slug);
  const enMdx = existsSync(join(PROJECTS, slug, 'en.mdx')) ? readFileSync(join(PROJECTS, slug, 'en.mdx'), 'utf8') : '';
  const idMdx = existsSync(join(PROJECTS, slug, 'id.mdx')) ? readFileSync(join(PROJECTS, slug, 'id.mdx'), 'utf8') : '';
  if (!enMdx || !idMdx) errors.push('en.mdx and id.mdx are both required');
  const decisions = Math.min(decisionCount(enMdx, 'What I built'), decisionCount(idMdx, 'Yang saya bangun'));
  const listed = new Set();
  for (const s of screens) {
    listed.add(s.file);
    const file = join(dir, 'screens', s.file ?? '');
    if (!s.file || !existsSync(file)) {
      errors.push(`screen "${s.file}" is listed but public/images/projects/${slug}/screens/${s.file} doesn't exist`);
      continue;
    }
    const thumb = file.replace(/\.(webp|png|jpe?g)$/i, '.thumb.webp');
    if (!existsSync(thumb)) errors.push(`screen ${s.file} has no thumb (npm run media -- ${slug} --derive)`);
    const size = imageSize(file);
    if (size && (size[0] !== s.W || size[1] !== s.H)) errors.push(`screen ${s.file} is ${size[0]}×${size[1]}, meta.json says ${s.W}×${s.H}`);
    if (!ENUM.device.includes(s.device)) errors.push(`screen ${s.file}: device "${s.device}"`);
    else if (size && (s.device === 'mobile') !== size[1] > size[0]) errors.push(`screen ${s.file}: device "${s.device}" doesn't match its orientation`);
    if (!s.caption?.en || !s.caption?.id) errors.push(`screen ${s.file}: caption needs en and id`);
    else {
      if (Math.max(words(s.caption.en), words(s.caption.id)) > 12) warnings.push(`screen ${s.file}: caption over 12 words`);
      if (/[.。]$/.test(s.caption.en) || /[.。]$/.test(s.caption.id)) warnings.push(`screen ${s.file}: caption ends with a full stop`);
      if (s.caption.en === s.caption.id) captionTwins++;
    }
    if (s.alt && (!s.alt.en || !s.alt.id)) errors.push(`screen ${s.file}: alt needs en and id`);
    if (s.translation !== undefined && (typeof s.translation !== 'string' || !s.translation.trim())) errors.push(`screen ${s.file}: translation must be a non-empty English string`);
    else if (s.translation && words(s.translation) > 40) warnings.push(`screen ${s.file}: translation over 40 words`);
    if (s.data !== undefined && !ENUM.data.includes(s.data)) errors.push(`screen ${s.file}: data "${s.data}"`);
    if (s.decision !== undefined && !(Number.isInteger(s.decision) && s.decision >= 1 && s.decision <= decisions)) {
      errors.push(`screen ${s.file}: decision ${s.decision} but the case study has ${decisions} "###" decisions in both languages`);
    }
    const inside = (x, y, w, h) =>
      [x, y, w, h].every((n) => Number.isFinite(n) && n >= 0) && w > 0 && h > 0 && x + w <= s.W && y + h <= s.H;
    if (s.preview && !inside(s.preview.x, s.preview.y, s.preview.w, Math.round((s.preview.w * 9) / 16))) {
      errors.push(`screen ${s.file}: preview {x, y, w} must be a 16:9 crop inside ${s.W}×${s.H} (pixels)`);
    }
    if (s.detail && !inside(s.detail.x, s.detail.y, s.detail.w, s.detail.h)) {
      errors.push(`screen ${s.file}: detail {x, y, w, h} must be inside ${s.W}×${s.H} (pixels)`);
    }
  }
  if (existsSync(join(dir, 'screens'))) {
    for (const f of readdirSync(join(dir, 'screens'))) {
      if (f.startsWith('.') || f.endsWith('.thumb.webp')) continue;
      if (!listed.has(f)) warnings.push(`screens/${f} is not listed in media.screens (it won't show)`);
    }
  }
  if (media.hero != null) {
    const hero = screens.find((s) => s.file === media.hero);
    if (!hero) errors.push(`media.hero "${media.hero}" is not one of media.screens`);
    else if (hero.device === 'mobile' && screens.some((s) => s.device === 'desktop')) warnings.push('media.hero is a mobile screen; a desktop screen crops better into 16:9 thumbs');
    for (const f of ['thumb.webp', 'thumb-sm.webp', 'thumb-lg.webp']) {
      if (!existsSync(join(dir, f))) errors.push(`${f} is missing (npm run media -- ${slug} --derive)`);
    }
    if (!existsSync(join(PROJECTS, slug, 'og-hero.jpg'))) errors.push(`content/projects/${slug}/og-hero.jpg is missing (npm run media -- ${slug} --derive)`);
  } else if (screens.length) {
    warnings.push('media.hero is null although screens exist: cards will show the generated cover');
  }
  if (media.focus !== undefined && !/^\d{1,3}% \d{1,3}%$/.test(media.focus)) errors.push('media.focus must look like "50% 0%"');
  if (media.preview) {
    if (!existsSync(join(dir, media.preview))) errors.push(`media.preview ${media.preview} is missing`);
    if (!existsSync(join(dir, 'preview.poster.webp'))) errors.push('preview.poster.webp is missing');
  }
  if (media.privacyReviewed != null && !DAY.test(media.privacyReviewed)) errors.push('media.privacyReviewed must be YYYY-MM-DD or null');

  // Privacy gate: screens of government or non-public systems need the owner's sign-off.
  const sensitive = m.track === 'government' || m.access !== 'public';
  if (sensitive && screens.length && !media.privacyReviewed) {
    const msg = 'screens of a government or non-public system need media.privacyReviewed (the owner looks at every screen first)';
    if (PRIVACY_PENDING.has(slug)) warnings.push(`${msg}; pending first review`);
    else errors.push(msg);
  }
  if (screens.some((s) => s.data === 'real') && sensitive && media.privacyReviewed) {
    // Nothing to check by machine; the sign-off is the owner's statement.
  }

  // Icons shared between projects (the OIKN emblem on 7 systems).
  const icon = ['webp', 'png', 'svg'].map((e) => join(dir, `icon.${e}`)).find(existsSync);
  if (icon) {
    const h = createHash('md5').update(readFileSync(icon)).digest('hex');
    iconHashes.set(h, [...(iconHashes.get(h) ?? []), slug]);
  }

  report.push({ slug, errors, warnings });
}

// Cross-project checks
const global = { errors: [], warnings: [] };
for (const [, group] of iconHashes) {
  if (group.length > 1) global.warnings.push(`${group.join(', ')} share one icon file; give each product its own mark, or delete icon.webp to get a monogram`);
}
const showcaseFile = join(ROOT, 'content/showcase.json');
if (only.length === 0) {
  if (!existsSync(showcaseFile)) global.errors.push('content/showcase.json is missing');
  else {
    const sc = JSON.parse(readFileSync(showcaseFile, 'utf8'));
    for (const key of ['work', 'selected']) {
      const list = sc[key] ?? [];
      if (!Array.isArray(list)) {
        global.errors.push(`showcase.${key} must be an array`);
        continue;
      }
      if (new Set(list).size !== list.length) global.errors.push(`showcase.${key} lists a slug twice`);
      for (const s of list) if (!manifests.has(s)) global.errors.push(`showcase.${key}: "${s}" is not a project`);
    }
    for (const s of sc.work ?? []) if (manifests.get(s)?.track !== 'government') global.errors.push(`showcase.work: "${s}" is not a government project`);
    for (const [s, m] of manifests) if (m.track === 'government' && !(sc.work ?? []).includes(s)) global.warnings.push(`showcase.work doesn't list "${s}" (it will sort after the listed ones)`);
    if (sc.homePreview != null && !(sc.work ?? []).includes(sc.homePreview)) global.errors.push(`showcase.homePreview "${sc.homePreview}" must be one of showcase.work`);
  }

  // The status words in lib/project.ts and messages/*.json must agree.
  const project = readFileSync(join(ROOT, 'lib/project.ts'), 'utf8');
  for (const locale of ['en', 'id']) {
    const msgs = JSON.parse(readFileSync(join(ROOT, `messages/${locale}.json`), 'utf8')).status ?? {};
    for (const [, key, en, id] of project.matchAll(/^\s+(\w+): \{ en: '([^']*)', id: '([^']*)' \},$/gm)) {
      const want = locale === 'en' ? en : id;
      if (msgs[key] !== want) global.errors.push(`messages/${locale}.json status.${key} is "${msgs[key]}", lib/project.ts STATUS_LABELS says "${want}"`);
    }
  }

  // lib/brand-colors.ts mirrors @theme for next/og.
  const brand = readFileSync(join(ROOT, 'lib/brand-colors.ts'), 'utf8');
  const css = readFileSync(join(ROOT, 'app/globals.css'), 'utf8');
  let mismatches = 0;
  for (const [, name, hex] of brand.matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)) {
    const token = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const m = new RegExp(`--color-${token}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
    if (!m || m[1].toLowerCase() !== hex.toLowerCase()) {
      global.errors.push(`lib/brand-colors.ts: ${name} ${hex} ≠ --color-${token} ${m ? m[1] : '(missing)'} in app/globals.css`);
      mismatches++;
    }
  }
  if (!mismatches) console.log('✓ brand colours match app/globals.css');
}
if (captionTwins) global.warnings.push(`${captionTwins} screen captions are identical in EN and ID (seeded from file names); the intake or case-study pass writes real ones`);

// Output
let errorCount = global.errors.length;
let warnCount = global.warnings.length;
for (const { slug, errors, warnings } of report) {
  errorCount += errors.length;
  warnCount += warnings.length;
  if (errors.length || (VERBOSE && warnings.length)) {
    console.log(`\n${slug}  ${errors.length ? '✕' : '✓'}`);
    for (const e of errors) console.log(`  error · ${e}`);
    if (VERBOSE) for (const w of warnings) console.log(`  warn  · ${w}`);
  }
}
for (const e of global.errors) console.log(`  error · ${e}`);
for (const w of global.warnings) console.log(`  warn  · ${w}`);
if (!VERBOSE && warnCount > global.warnings.length) console.log(`  (${warnCount - global.warnings.length} project warnings; --verbose lists them)`);
console.log(`${errorCount ? '✕' : '✓'} ${report.length} projects checked, ${errorCount} errors, ${warnCount} warnings`);
process.exit(errorCount ? 1 : 0);
