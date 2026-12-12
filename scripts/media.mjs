#!/usr/bin/env node
/**
 * Local media pipeline. Run it on your own machine; never in prebuild or CI.
 *
 *   npm run media -- <slug>            take in content/projects/<slug>/_incoming/, then derive
 *   npm run media -- <slug> --derive   only regenerate thumbs and og-hero.jpg from screens/
 *   npm run media -- --all             --derive for every project
 *
 * _incoming/ (git-ignored) may hold:
 *   NN-what-it-shows.png   screens, in display order (desktop 2560×1600, mobile 780×1688)
 *   icon.svg | icon.png    the product's own mark, ≥ 256 px
 *   preview.mov | .mp4     a 6–10 s clip of one interaction
 *
 * Writes public/images/projects/<slug>/{screens/*.webp, screens/*.thumb.webp,
 * thumb.webp, thumb-sm.webp, thumb-lg.webp, icon.webp, preview.mp4,
 * preview.poster.webp} and content/projects/<slug>/og-hero.jpg.
 * Merges file/device/W/H and a default hero into meta.json.
 * Never writes captions, decision, data or privacyReviewed: people do that.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('✕ sharp is not available. It installs with next; run `npm install` and retry.');
  process.exit(1);
}

const ROOT = new URL('..', import.meta.url).pathname;
const PROJECTS = join(ROOT, 'content/projects');
const IMAGES = join(ROOT, 'public/images/projects');

// [width, height, max KB]
const SIZE = {
  thumb: [800, 450, 48],
  thumbSm: [240, 135, 12],
  thumbLg: [960, 540, 60],
  screenThumbDesktop: [800, 450, 48],
  screenThumbMobile: [360, 780, 30],
  ogHero: [960, 540, 90],
  poster: [960, 540, 60],
};
const DESKTOP = { maxWidth: 1600, maxKB: 180 };
const MOBILE = { width: 780, maxHeight: 1800, maxKB: 120 };
const PREVIEW_MAX_KB = 800;

const rel = (p) => relative(ROOT, p);
const kebab = (s) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const readMeta = (slug) => JSON.parse(readFileSync(join(PROJECTS, slug, 'meta.json'), 'utf8'));
const writeMeta = (slug, meta) => writeFileSync(join(PROJECTS, slug, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
const remove = (f) => existsSync(f) && unlinkSync(f);

/** Encode, stepping quality down until the file fits its budget. */
async function encode(make, out, maxKB, qualities, format = 'webp') {
  let buf;
  for (const q of qualities) {
    const p = make();
    buf = await (format === 'jpeg' ? p.jpeg({ quality: q, mozjpeg: true }) : p.webp({ quality: q, effort: 6 })).toBuffer();
    if (buf.length <= maxKB * 1024) break;
  }
  writeFileSync(out, buf);
  const kb = Math.round(buf.length / 1024);
  if (buf.length > maxKB * 1024) console.warn(`  ! ${rel(out)} is ${kb} KB, over ${maxKB} KB at the lowest quality`);
  else console.log(`  ✓ ${rel(out)} ${kb} KB`);
}

/** A cover-crop of src to w×h around focus ("x% y%"), as a pipeline factory. */
async function cropper(src, w, h, focus = '50% 0%') {
  const { width, height } = await sharp(src).metadata();
  const [fx = 0.5, fy = 0] = focus.trim().split(/\s+/).map((v) => Math.min(1, Math.max(0, parseFloat(v) / 100)));
  const scale = Math.max(w / width, h / height);
  const rw = Math.max(w, Math.round(width * scale));
  const rh = Math.max(h, Math.round(height * scale));
  const left = Math.round((rw - w) * fx);
  const top = Math.round((rh - h) * fy);
  return () => sharp(src).resize(rw, rh, { fit: 'fill' }).extract({ left, top, width: w, height: h });
}

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
}

async function ingest(slug, meta) {
  const inc = join(PROJECTS, slug, '_incoming');
  if (!existsSync(inc)) {
    console.log(`  no ${rel(inc)}/ — nothing to take in`);
    return;
  }
  const dir = join(IMAGES, slug);
  const screensDir = join(dir, 'screens');
  mkdirSync(screensDir, { recursive: true });

  const shots = readdirSync(inc)
    .filter((f) => /^\d+[-_ ].+\.(png|jpe?g|webp)$/i.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
  for (const f of shots) {
    const src = join(inc, f);
    const { width, height } = await sharp(src).metadata();
    const device = height > width ? 'mobile' : 'desktop';
    const file = `${kebab(f.replace(/\.[a-z]+$/i, '').replace(/^\d+[-_ ]+/, '')) || 'screen'}.webp`;
    const out = join(screensDir, file);
    if (device === 'desktop') {
      await encode(() => sharp(src).resize({ width: Math.min(DESKTOP.maxWidth, width), withoutEnlargement: true }), out, DESKTOP.maxKB, [80, 74, 68, 62]);
    } else {
      const h = Math.round((height * MOBILE.width) / width);
      await encode(
        () => {
          const p = sharp(src).resize({ width: MOBILE.width });
          return h > MOBILE.maxHeight ? p.extract({ left: 0, top: 0, width: MOBILE.width, height: MOBILE.maxHeight }) : p;
        },
        out,
        MOBILE.maxKB,
        [78, 72, 66, 60]
      );
    }
    const m = await sharp(out).metadata();
    const entry = { file, device, W: m.width, H: m.height };
    const existing = meta.media.screens.find((s) => s.file === file);
    if (existing) Object.assign(existing, entry);
    else meta.media.screens.push({ ...entry, caption: { en: '', id: '' }, data: 'real' });
  }

  const icon = ['svg', 'png', 'jpg', 'jpeg', 'webp'].map((e) => join(inc, `icon.${e}`)).find(existsSync);
  if (icon) {
    await encode(() => sharp(icon, { density: 384 }).resize(128, 128, { fit: 'cover' }), join(dir, 'icon.webp'), 12, [82, 76, 70]);
    for (const e of ['svg', 'png', 'jpg', 'jpeg']) {
      // getProjectIcon() prefers svg/png over webp, so a leftover would win.
      if (existsSync(join(dir, `icon.${e}`))) console.warn(`  ! delete ${rel(join(dir, `icon.${e}`))}; icon.webp replaces it`);
    }
  }

  const clip = ['mov', 'mp4', 'webm', 'm4v'].map((e) => join(inc, `preview.${e}`)).find(existsSync);
  if (clip) {
    try {
      execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    } catch {
      console.error('  ✕ ffmpeg not found (brew install ffmpeg); skipped the preview clip');
      return;
    }
    const out = join(dir, 'preview.mp4');
    for (const crf of [30, 34, 38]) {
      ffmpeg(['-i', clip, '-t', '10', '-an', '-vf', 'scale=960:540:force_original_aspect_ratio=increase,crop=960:540,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
      if (statSync(out).size <= PREVIEW_MAX_KB * 1024) break;
    }
    console.log(`  ✓ ${rel(out)} ${Math.round(statSync(out).size / 1024)} KB`);
    const png = join(tmpdir(), `${slug}-poster.png`);
    ffmpeg(['-ss', '0.5', '-i', out, '-frames:v', '1', png]);
    await encode(() => sharp(png).resize(960, 540, { fit: 'cover' }), join(dir, 'preview.poster.webp'), SIZE.poster[2], [75, 68, 60]);
    meta.media.preview = 'preview.mp4';
  }
}

async function derive(slug, meta) {
  const media = meta.media;
  const dir = join(IMAGES, slug);
  for (const s of media.screens) {
    const src = join(dir, 'screens', s.file);
    if (!existsSync(src)) {
      console.warn(`  ! ${rel(src)} is listed in meta.json but missing`);
      continue;
    }
    const [w, h, kb] = s.device === 'mobile' ? SIZE.screenThumbMobile : SIZE.screenThumbDesktop;
    await encode(await cropper(src, w, h, '50% 0%'), join(dir, 'screens', s.file.replace(/\.(webp|png|jpe?g)$/i, '.thumb.webp')), kb, [72, 64, 56, 48]);
  }
  if (!media.hero && media.screens.length) {
    media.hero = (media.screens.find((s) => s.device === 'desktop') ?? media.screens[0]).file;
    console.log(`  · media.hero set to ${media.hero} (first desktop screen); change it in meta.json if another screen is stronger`);
  }
  const outs = { 'thumb.webp': SIZE.thumb, 'thumb-sm.webp': SIZE.thumbSm, 'thumb-lg.webp': SIZE.thumbLg };
  const ogHero = join(PROJECTS, slug, 'og-hero.jpg');
  if (media.hero) {
    const src = join(dir, 'screens', media.hero);
    for (const [name, [w, h, kb]] of Object.entries(outs)) {
      await encode(await cropper(src, w, h, media.focus ?? '50% 0%'), join(dir, name), kb, [72, 64, 56, 48]);
    }
    const [w, h, kb] = SIZE.ogHero;
    await encode(await cropper(src, w, h, media.focus ?? '50% 0%'), ogHero, kb, [80, 72, 64], 'jpeg');
  } else {
    for (const name of Object.keys(outs)) remove(join(dir, name));
    remove(ogHero);
  }
}

async function run(slug, { take }) {
  if (!existsSync(join(PROJECTS, slug, 'meta.json'))) {
    console.error(`✕ content/projects/${slug}/meta.json not found`);
    process.exitCode = 1;
    return;
  }
  console.log(`\n${slug}`);
  const meta = readMeta(slug);
  if (meta.manifest !== 2) {
    console.error('  ✕ meta.json is not manifest v2; run the v2 migration first');
    process.exitCode = 1;
    return;
  }
  meta.media ??= { hero: null, focus: '50% 0%', screens: [], preview: null, privacyReviewed: null };
  meta.media.screens ??= [];
  if (take) await ingest(slug, meta);
  await derive(slug, meta);
  writeMeta(slug, meta);
  const blank = meta.media.screens.filter((s) => !s.caption?.en || !s.caption?.id).map((s) => s.file);
  if (blank.length) console.log(`  → write EN and ID captions for: ${blank.join(', ')}`);
}

const args = process.argv.slice(2);
if (args[0] === '--all') {
  const slugs = readdirSync(PROJECTS).filter((s) => !s.startsWith('_') && existsSync(join(PROJECTS, s, 'meta.json'))).sort();
  for (const slug of slugs) await run(slug, { take: false });
} else if (args[0] && !args[0].startsWith('--')) {
  await run(args[0], { take: !args.includes('--derive') });
} else {
  console.log('usage: npm run media -- <slug> [--derive] | --all');
  process.exit(2);
}
