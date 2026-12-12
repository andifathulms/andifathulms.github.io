// scripts/qa/lighthouse.mjs
// Lighthouse mobile pass against the built site served from out/ (with gzip,
// like GitHub Pages). Runs `npx lighthouse` (fetched on first use; needs
// network once) with Playwright's Chromium. Target: >= 90 in Performance,
// Accessibility, Best Practices and SEO on every listed URL.
//   npm run qa:lighthouse                 6 routes x en/id
//   npm run qa:lighthouse -- /en/lab/     one URL
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireOut, startServer, QA_OUT, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('lighthouse');
const dir = join(QA_OUT, 'lighthouse');
mkdirSync(dir, { recursive: true });
const TARGET = 0.9;
const CATS = ['performance', 'accessibility', 'best-practices', 'seo'];
const URLS = process.argv.slice(2).filter((a) => a.startsWith('/'));
const paths = URLS.length ? URLS : ['en', 'id'].flatMap((l) => ['', 'work/', 'lab/', 'work/daily-taqwa/', 'about/', 'contact/'].map((r) => `/${l}/${r}`));

// Lighthouse needs full Chromium (not the headless shell): Playwright's build,
// or any Chrome via CHROME_PATH.
let chromePath = process.env.CHROME_PATH;
if (!chromePath) {
  const { chromium } = await import('playwright');
  chromePath = chromium.executablePath();
}
const { base, close } = await startServer();

const run = (cmd, args, env) => new Promise((ok) => {
  const child = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'], env });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d; });
  child.on('close', (status) => ok({ status, stderr }));
});

for (const p of paths) {
  const name = p.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'root';
  const outFile = join(dir, `${name}.json`);
  // Three runs, median performance score (Lighthouse varies run to run).
  const scores = [];
  for (let i = 0; i < 3; i += 1) {
    // async spawn: the static server runs in this process and must keep serving
    const r = await run('npx', ['--yes', 'lighthouse@12', `${base}${p}`,
      `--only-categories=${CATS.join(',')}`, '--output=json', `--output-path=${outFile}`,
      '--quiet', '--chrome-flags=--headless=new'], { ...process.env, CHROME_PATH: chromePath });
    if (r.status !== 0) { report.fail('lighthouse', p, `lighthouse exited ${r.status}: ${(r.stderr || '').slice(-200)}`); break; }
    const lhr = JSON.parse(readFileSync(outFile, 'utf8'));
    scores.push(Object.fromEntries(CATS.map((c) => [c, lhr.categories[c]?.score ?? 0])));
    scores[scores.length - 1].lcp = lhr.audits['largest-contentful-paint']?.numericValue;
    scores[scores.length - 1].cls = lhr.audits['cumulative-layout-shift']?.numericValue;
  }
  if (!scores.length) continue;
  scores.sort((a, b) => a.performance - b.performance);
  const med = scores[Math.floor(scores.length / 2)];
  const line = CATS.map((c) => `${c} ${Math.round(med[c] * 100)}`).join(', ') + `, LCP ${Math.round(med.lcp)}ms, CLS ${med.cls?.toFixed(3)}`;
  // Accessibility, Best Practices, SEO: >= 90 from phase 00 (all 100 at the
  // 12 Dec 2026 baseline). Performance: from phase 01 (fonts), except home,
  // whose fading hero (baseline 82, LCP 5.0 s) goes in 04-home.
  const lowPerf = med.performance < TARGET;
  const lowOther = CATS.filter((c) => c !== 'performance' && med[c] < TARGET);
  if (lowOther.length) report.fail('lighthouse', p, `${line} (below 90: ${lowOther.join(', ')})`);
  if (lowPerf) report.failFrom(/^\/(en|id)\/$/.test(p) ? 4 : 1, 'lighthouse', p, `${line} (performance below 90)`);
  if (!lowPerf && !lowOther.length) report.pass('lighthouse', p, line);
}

await close();
report.finish();
console.log('Reports: qa-output/lighthouse/*.json (open in https://googlechrome.github.io/lighthouse/viewer/)');
