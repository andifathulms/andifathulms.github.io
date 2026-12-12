// scripts/qa/contrast.mjs
// Contrast of the colour tokens, read from the @theme blocks of app/globals.css
// (later declarations win, var() references are resolved, so the alias block
// and a Tinta swap are both checked as they would render). Pairs and minimums
// are DESIGN-SPEC.md 2.2: text >= 4.5:1, markers / control borders / focus
// rings >= 3:1. No browser needed.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, makeReport } from './lib.mjs';

const report = makeReport('contrast');
const css = readFileSync(join(ROOT, 'app/globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Collect --color-* declarations from every @theme block, in source order.
const tokens = {};
const themeRe = /@theme(?:\s+[a-z-]+)?\s*\{/g;
while (themeRe.exec(css)) {
  let depth = 1; let i = themeRe.lastIndex;
  while (i < css.length && depth) { if (css[i] === '{') depth += 1; else if (css[i] === '}') depth -= 1; i += 1; }
  const body = css.slice(themeRe.lastIndex, i - 1);
  for (const d of body.matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]+);/gi)) tokens[d[1]] = d[2].trim();
}

function resolve(name, seen = new Set()) {
  const v = tokens[name];
  if (v == null) return null;
  const ref = v.match(/^var\(\s*--color-([a-z0-9-]+)\s*(?:,[^)]*)?\)$/i);
  if (!ref) return v;
  if (seen.has(name)) return null;
  seen.add(name);
  return resolve(ref[1], seen);
}

function rgb(value) {
  const hex = value && value.match(/^#([0-9a-f]{3,8})$/i);
  if (!hex) return null;
  let h = hex[1];
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
  if (h.length === 8 && h.slice(6) !== 'ff') return { alpha: true };
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
}
const lum = ([r, g, b]) => {
  const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

if (!tokens.paper) {
  report.fail('contrast', 'app/globals.css', 'Kertas tokens (--color-paper …) not found; they arrive in phase 01');
  report.finish();
  process.exit();
}

// [foreground, background, minimum, role]
const PAIRS = [
  ...['ink', 'prose', 'muted', 'subtle'].flatMap((fg) => ['paper', 'sheet', 'sunk'].map((bg) => [fg, bg, 4.5, 'text'])),
  ...['gov', 'lab', 'live'].flatMap((fg) => ['paper', 'sheet'].map((bg) => [fg, bg, 3, 'marker'])),
  ['on-ink', 'ink', 4.5, 'label on primary button'],
  ['on-ink', 'ink-hover', 4.5, 'label on hovered primary button'],
  ...['band-text', 'band-muted', 'band-subtle'].map((fg) => [fg, 'band', 4.5, 'text on band']),
  ['band-text', 'band-raised', 4.5, 'text on band-raised'],
  ['band-muted', 'band-raised', 4.5, 'text on band-raised'],
  ['band', 'band-text', 4.5, 'label on primary button on band'],
  ...['paper', 'sheet', 'sunk'].map((bg) => ['control', bg, 3, 'control border']),
  ['control-band', 'band', 3, 'control border on band'],
  ...['paper', 'sheet', 'sunk'].map((bg) => ['ink', bg, 3, 'focus ring']),
  ['band-text', 'band', 3, 'focus ring on band'],
];

for (const [fg, bg, min, role] of PAIRS) {
  const where = `${fg} on ${bg}`;
  const a = rgb(resolve(fg)); const b = rgb(resolve(bg));
  if (!a || !b) { report.fail('contrast', where, `token missing or not a hex colour (${resolve(fg)} / ${resolve(bg)})`); continue; }
  if (a.alpha || b.alpha) { report.fail('contrast', where, 'translucent token; contrast needs opaque colours'); continue; }
  const r = ratio(a, b);
  const detail = `${r.toFixed(2)}:1 (min ${min}, ${role})`;
  if (r + 1e-9 < min) report.fail('contrast', where, detail);
  else report.pass('contrast', where, detail);
}

// Sheets must stay distinguishable by their border, not by tone (DECISIONS 1).
const line = rgb(resolve('line')); const paper = rgb(resolve('paper'));
if (line && paper && !line.alpha) report.info('contrast', 'line on paper', `${ratio(line, paper).toFixed(2)}:1 (decorative)`);

report.finish();
