#!/usr/bin/env node
/**
 * Fails the build when a project asset breaks its budget
 * (docs/redesign/02-content-model.md, Reference B).
 *
 * images.unoptimized is required for static export, so whatever is committed
 * ships byte-for-byte. Thumbs must be exact sizes; screens, clips and posters
 * have ceilings. Generate everything with `npm run media -- <slug>`.
 * Vanilla Node: dimensions come from the file headers.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const IMAGES = join(ROOT, 'public/images/projects');
const CONTENT = join(ROOT, 'content/projects');

const BUDGET = {
  icon: { maxW: 256, maxH: 256, maxKB: 12, what: 'icon (renders 28–56 px)' },
  thumb: { exact: [800, 450], maxKB: 48, what: 'card thumb' },
  thumbSm: { exact: [240, 135], maxKB: 12, what: 'small thumb' },
  thumbLg: { exact: [960, 540], maxKB: 60, what: 'large thumb' },
  screenDesktop: { maxW: 1600, maxH: 1600, maxKB: 180, what: 'desktop screen' },
  screenMobile: { maxW: 800, maxH: 1800, maxKB: 120, what: 'mobile screen' },
  screenThumbDesktop: { exact: [800, 450], maxKB: 48, what: 'desktop screen thumb' },
  screenThumbMobile: { exact: [360, 780], maxKB: 30, what: 'mobile screen thumb' },
  poster: { exact: [960, 540], maxKB: 60, what: 'preview poster' },
  preview: { maxKB: 800, what: 'preview clip' },
  ogHero: { exact: [960, 540], maxKB: 90, what: 'share-image input' },
  legacy: { maxW: 1920, maxH: 1920, maxKB: 220, what: 'legacy screenshot/hero (migrate it)' },
};
const LAB_THUMBS_WARN_KB = 1600;

function pngSize(buf) {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}
function webpSize(buf) {
  const fourcc = buf.toString('ascii', 12, 16);
  if (fourcc === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
  if (fourcc === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
  }
  if (fourcc === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  return null;
}
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
function dimensions(file) {
  const buf = readFileSync(file);
  if (/\.png$/i.test(file)) return pngSize(buf);
  if (/\.webp$/i.test(file)) return webpSize(buf);
  if (/\.jpe?g$/i.test(file)) return jpegSize(buf);
  return null;
}

function kindOf(rel, dim) {
  const portrait = dim && dim[1] > dim[0];
  if (/^content\/projects\/[^/]+\/og-hero\.jpg$/.test(rel)) return 'ogHero';
  if (/\/icon\.(webp|png|jpe?g)$/i.test(rel)) return 'icon';
  if (/\/thumb\.webp$/.test(rel)) return 'thumb';
  if (/\/thumb-sm\.webp$/.test(rel)) return 'thumbSm';
  if (/\/thumb-lg\.webp$/.test(rel)) return 'thumbLg';
  if (/\/preview\.poster\.webp$/.test(rel)) return 'poster';
  if (/\/preview\.mp4$/.test(rel)) return 'preview';
  if (/\/screens\/[^/]+\.thumb\.webp$/.test(rel)) return portrait ? 'screenThumbMobile' : 'screenThumbDesktop';
  if (/\/screens\/[^/]+\.(webp|png|jpe?g)$/i.test(rel)) return portrait ? 'screenMobile' : 'screenDesktop';
  if (/\/screenshots\//.test(rel) || /\/hero\.(webp|png|jpe?g)$/i.test(rel)) return 'legacy';
  return null;
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(IMAGES);
if (existsSync(CONTENT)) {
  for (const slug of readdirSync(CONTENT)) {
    const og = join(CONTENT, slug, 'og-hero.jpg');
    if (existsSync(og)) files.push(og);
  }
}

const problems = [];
const warnings = [];
let checked = 0;
let labThumbsKB = 0;

for (const file of files) {
  const rel = relative(ROOT, file);
  if (/\.svg$/i.test(rel)) continue; // vector: no pixel budget
  const dim = /\.(png|jpe?g|webp)$/i.test(rel) ? dimensions(file) : null;
  const kind = kindOf(rel, dim);
  if (!kind) continue;
  checked++;
  const b = BUDGET[kind];
  const kb = Math.round(statSync(file).size / 1024);

  if (kind === 'legacy') problems.push(`${rel}\n    a ${b.what}: move it into screens/ with npm run media`);
  if (b.exact && dim && (dim[0] !== b.exact[0] || dim[1] !== b.exact[1])) {
    problems.push(`${rel}\n    ${dim[0]}×${dim[1]}; a ${b.what} must be exactly ${b.exact[0]}×${b.exact[1]}`);
  } else if (b.maxW && dim && (dim[0] > b.maxW || dim[1] > b.maxH)) {
    problems.push(`${rel}\n    ${dim[0]}×${dim[1]} exceeds ${b.maxW}×${b.maxH} for a ${b.what}`);
  } else if (kb > b.maxKB) {
    problems.push(`${rel}\n    ${kb} KB exceeds ${b.maxKB} KB for a ${b.what}`);
  }

  if (kind === 'thumb') {
    const slug = rel.split('/')[3];
    const metaFile = join(CONTENT, slug, 'meta.json');
    if (existsSync(metaFile) && JSON.parse(readFileSync(metaFile, 'utf8')).track === 'lab') labThumbsKB += kb;
  }
}

if (labThumbsKB > LAB_THUMBS_WARN_KB) {
  warnings.push(`lab card thumbs total ${labThumbsKB} KB (> ${LAB_THUMBS_WARN_KB} KB): /lab must lazy-load below the fold`);
}
for (const w of warnings) console.warn(`  warn · ${w}`);

if (problems.length) {
  console.error(`\n✗ ${problems.length} project asset(s) over budget:\n`);
  for (const p of problems) console.error(`  ${p}\n`);
  console.error(
    '  Static export ships these byte-for-byte (images.unoptimized).\n' +
      '  Fix: put the original in content/projects/<slug>/_incoming/ and run\n' +
      '       npm run media -- <slug>\n' +
      '  getProjectIcon() resolves svg -> png -> webp: delete a leftover icon.png.\n'
  );
  process.exit(1);
}

console.log(`✓ ${checked} project assets within budget`);
