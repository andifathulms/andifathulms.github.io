// scripts/qa/budgets.mjs
// Byte budgets read from the built HTML in out/ (no browser):
//   fonts   preloaded woff2 per route            <= 165 KiB  (DECISIONS 1)
//   js      <script src> per route, gzipped       <= 225 KiB
//   html    the page document, gzipped            <= 60 KiB
//   images  eager <img>/preloaded images per route <= 250 KB; any one image <= 200 KB
// Baseline on 12 Dec 2026 (before phase 00): fonts 314.8 KiB, js 208-212 KiB gz,
// html 17-50 KiB gz, eager images 1-61 KB.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { OUT, requireOut, routes, LOCALES, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('budgets');
const KiB = 1024;
const BUDGET = { fontKiB: 165, jsKiB: 225, htmlKiB: 60, eagerImgKB: 250, oneImgKB: 200 };

const fileOf = (src) => {
  const p = decodeURI(src.split('?')[0].split('#')[0]).replace(/^https:\/\/andifathulms\.github\.io/, '');
  if (!p.startsWith('/')) return null;
  const f = join(OUT, p);
  return existsSync(f) && statSync(f).isFile() ? f : null;
};
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i')) || [])[1];
const sum = (files, fn = (f) => statSync(f).size) => [...new Set(files.filter(Boolean))].reduce((t, f) => t + fn(f), 0);

for (const locale of LOCALES) {
  for (const route of routes({ all: true })) {
    const htmlFile = join(OUT, locale, route, 'index.html');
    if (!existsSync(htmlFile)) { report.fail('budgets', `${locale}/${route}`, 'index.html missing', 'links'); continue; }
    const html = readFileSync(htmlFile, 'utf8');
    const tag = `${locale}/${route}`;
    const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((x) => x[0]);

    const fonts = links.filter((l) => /rel="preload"/.test(l) && /as="font"/.test(l)).map((l) => fileOf(attr(l, 'href')));
    const fontBytes = sum(fonts);
    if (fontBytes / KiB > BUDGET.fontKiB) report.fail('fontBudget', tag, `${(fontBytes / KiB).toFixed(1)} KiB preloaded fonts > ${BUDGET.fontKiB}`);
    else report.pass('fontBudget', tag, `${(fontBytes / KiB).toFixed(1)} KiB`);

    const scripts = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/gi)].map((x) => fileOf(x[1]));
    const jsGz = sum(scripts, (f) => gzipSync(readFileSync(f)).length);
    if (jsGz / KiB > BUDGET.jsKiB) report.fail('jsBudget', tag, `${(jsGz / KiB).toFixed(1)} KiB gz JS > ${BUDGET.jsKiB}`);
    else report.pass('jsBudget', tag, `${(jsGz / KiB).toFixed(1)} KiB gz`);

    const htmlGz = gzipSync(html).length;
    if (htmlGz / KiB > BUDGET.htmlKiB) report.fail('htmlBudget', tag, `document ${(htmlGz / KiB).toFixed(1)} KiB gz > ${BUDGET.htmlKiB}`);

    const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
    const eager = [
      ...imgs.filter((t) => attr(t, 'loading') !== 'lazy').map((t) => fileOf(attr(t, 'src') || '')),
      ...links.filter((l) => /rel="preload"/.test(l) && /as="image"/.test(l)).map((l) => fileOf(attr(l, 'href') || '')),
    ];
    const eagerBytes = sum(eager);
    if (eagerBytes / 1000 > BUDGET.eagerImgKB) report.fail('imageBudget', tag, `${Math.round(eagerBytes / 1000)} KB eager images > ${BUDGET.eagerImgKB}`);
    else report.pass('imageBudget', tag, `${Math.round(eagerBytes / 1000)} KB eager`);
    for (const f of new Set(imgs.map((t) => fileOf(attr(t, 'src') || '')).filter(Boolean))) {
      const kb = statSync(f).size / 1000;
      if (kb > BUDGET.oneImgKB) report.fail('imageBudget', tag, `${f.replace(OUT, '')} is ${Math.round(kb)} KB > ${BUDGET.oneImgKB}`);
    }
    report.info('weight', tag, `html ${(htmlGz / KiB).toFixed(1)} KiB gz, ${imgs.length} img`);
  }
}

// The ⌘K index must be fetched, not inlined (DECISIONS 3).
for (const locale of LOCALES) {
  const idx = join(OUT, locale, 'search-index.json');
  if (existsSync(idx)) report.info('weight', `${locale}/search-index.json`, `${(gzipSync(readFileSync(idx)).length / KiB).toFixed(1)} KiB gz`);
  else report.fail('searchIndex', `${locale}/search-index.json`, 'missing (arrives in phase 02)');
}

report.finish();
