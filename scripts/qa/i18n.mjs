// scripts/qa/i18n.mjs
// EN/ID parity (no browser):
//  1. messages/en.json and messages/id.json have the same keys (nested objects
//     and arrays flattened to dotted paths), no string empty in one locale only, the same ICU
//     arguments per key, and no `spellout` (invalid in next-intl, DECISIONS 4).
//  2. Every content/projects/<slug> has en.mdx and id.mdx.
//  3. Every built page under out/en/ has an out/id/ twin and vice versa.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, OUT, makeReport } from './lib.mjs';

const report = makeReport('i18n');
const load = (l) => JSON.parse(readFileSync(join(ROOT, 'messages', `${l}.json`), 'utf8'));

function flatten(v, prefix = '', out = {}) {
  if (Array.isArray(v)) { out[`${prefix}.length`] = v.length; v.forEach((x, i) => flatten(x, `${prefix}.${i}`, out)); }
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) flatten(x, prefix ? `${prefix}.${k}` : k, out);
  else out[prefix] = v;
  return out;
}
// Top-level ICU argument names: {name}, {count, plural, …}, {d, date, …}
function args(s) {
  const names = new Set(); let depth = 0; let start = -1;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '{') { if (depth === 0) start = i + 1; depth += 1; }
    else if (s[i] === '}') { depth -= 1; if (depth === 0 && start >= 0) names.add(s.slice(start, i).split(',')[0].trim()); }
  }
  return [...names].sort().join(',');
}
const tags = (s) => [...s.matchAll(/<\/?([a-zA-Z][\w-]*)>/g)].map((x) => x[1]).sort().join(',');

const en = flatten(load('en'));
const id = flatten(load('id'));
for (const k of Object.keys(en)) if (!(k in id)) report.fail('i18n', 'messages', `missing in id.json: ${k}`);
for (const k of Object.keys(id)) if (!(k in en)) report.fail('i18n', 'messages', `missing in en.json: ${k}`);
for (const k of Object.keys(en)) {
  if (!(k in id) || k.endsWith('.length')) continue;
  const a = en[k]; const b = id[k];
  if (typeof a !== typeof b) { report.fail('i18n', k, `type differs (${typeof a} / ${typeof b})`); continue; }
  if (typeof a !== 'string') continue;
  if (!a.trim() !== !b.trim()) report.fail('i18n', k, `empty in ${a.trim() ? 'id' : 'en'} only`); // both empty = intentional
  if (args(a) !== args(b)) report.fail('i18n', k, `ICU arguments differ: en {${args(a)}} id {${args(b)}}`);
  if (tags(a) !== tags(b)) report.fail('i18n', k, `rich-text tags differ: en <${tags(a)}> id <${tags(b)}>`);
  if (/,\s*spellout/.test(a) || /,\s*spellout/.test(b)) report.fail('i18n', k, '`spellout` is not supported by next-intl');
}
for (const k of Object.keys(en)) if (k.endsWith('.length') && en[k] !== id[k]) report.fail('i18n', k.replace(/\.length$/, ''), `array length en ${en[k]} / id ${id[k]}`);
report.pass('i18n', 'messages', `${Object.keys(en).length} keys checked`);

// case-study bodies
const projDir = join(ROOT, 'content/projects');
for (const slug of readdirSync(projDir)) {
  if (slug.startsWith('_') || !existsSync(join(projDir, slug, 'meta.json'))) continue;
  for (const l of ['en', 'id']) if (!existsSync(join(projDir, slug, `${l}.mdx`))) report.fail('i18n', `content/projects/${slug}`, `${l}.mdx missing`);
}

// built routes
function pagesUnder(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) pagesUnder(p, acc);
    else if (e.name === 'index.html' || e.name.endsWith('.json')) acc.push(p);
  }
  return acc;
}
if (existsSync(join(OUT, 'en'))) {
  const set = (l) => new Set(pagesUnder(join(OUT, l)).map((p) => relative(join(OUT, l), p)));
  const e = set('en'); const i = set('id');
  for (const p of e) if (!i.has(p)) report.fail('i18n', 'out/', `/en/${p} has no /id/ twin`);
  for (const p of i) if (!e.has(p)) report.fail('i18n', 'out/', `/id/${p} has no /en/ twin`);
  report.pass('i18n', 'out/', `${e.size} en pages, ${i.size} id pages`);
} else {
  report.info('i18n', 'out/', 'not built; route parity skipped');
}

report.finish();
