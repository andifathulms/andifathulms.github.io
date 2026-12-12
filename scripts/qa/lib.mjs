// scripts/qa/lib.mjs
// Shared helpers for the QA kit (docs/redesign/08-qa.md).
// Plain Node + Playwright. Nothing here runs during `npm run build` or in CI.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const ROOT = process.env.QA_ROOT || fileURLToPath(new URL('../..', import.meta.url));
export const OUT = join(ROOT, 'out');
export const QA_OUT = join(ROOT, 'qa-output');
export const LOCALES = ['en', 'id'];
export const SITE_URL = 'https://andifathulms.github.io';

// The phase whose gate is being run. Checks that only become true in a later
// phase report WARN instead of FAIL. Default 8 = everything enforced.
export const PHASE = Number.parseInt(process.env.QA_PHASE ?? '8', 10);

// First phase after which each assertion must pass. Keep in sync with the
// table "What the gate enforces, by phase" in docs/redesign/08-qa.md.
export const ENFORCE_FROM = {
  overflow: 0,          // no horizontal scroll at any viewport
  console: 0,           // no console errors, page errors, failed requests
  links: 0,             // internal links resolve, repo/live links follow manifests
  i18n: 0,              // en/id key parity, placeholder parity, route parity
  targets: 0,           // header/footer: 44 px tall, icon controls 44 x 44 (00 task 6);
                        // full 44 x 44 for chrome from 03; page content from routePhase()
  vtNames: 0,           // view-transition names unique
  motionFirstFrame: 0,  // h1 + LCP image opaque in the first frame (home from 04: today's fade-up hero)
  reducedMotion: 0,     // final state under prefers-reduced-motion
  contrast: 1,          // Kertas tokens exist and pass
  fontBudget: 1,        // <= 165 KiB of preloaded fonts per route
  jsBudget: 1,          // <= 225 KiB gz JS per route
  htmlBudget: 1,        // <= 60 KiB gz document per route
  searchIndex: 2,       // /[locale]/search-index.json exists
  imageBudget: 2,       // thumbs exist from phase 2
  ctaFirstScreen: 4,    // home primary CTA fully inside the first viewport
  homeHeight: 4,        // home <= 5,000 px at 1440
  labRsc: 5,            // <= 30 RSC fetches for a full /lab scroll
};

// The phase that rebuilds each page. Page-level assertions (touch targets in
// page content, first-frame motion) are enforced once that phase has landed,
// so a gate never fails on a page nobody has touched yet.
export function routePhase(route) {
  if (route === '') return 4;                       // 04-home
  if (route === 'work/' || route === 'lab/') return 5; // 05-work-and-lab
  if (/^work\/[^/]+\/$/.test(route)) return 6;     // 06-case-study
  return 7;                                         // 07-about-contact-cv
}

export const VIEWPORTS = {
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  laptop: { viewport: { width: 1366, height: 657 }, deviceScaleFactor: 1 },
  small: { viewport: { width: 360, height: 660 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 },
};

export const STATIC_ROUTES = ['', 'work/', 'lab/', 'about/', 'contact/', 'cv/'];
// One case study per template variant: government public with login, government
// public, government private, lab. QA_ALL=1 checks every slug instead.
export const SAMPLE_CASES = ['daily-taqwa', 'aksara', 'montara', 'climate-watch'];

export function requireOut() {
  if (!existsSync(join(OUT, 'en', 'index.html'))) {
    console.error('out/ is missing. Run `npm run build` first.');
    process.exit(2);
  }
}

export function caseSlugs() {
  const dir = join(OUT, 'en', 'work');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((s) => !s.startsWith('_') && existsSync(join(dir, s, 'index.html')))
    .sort();
}

export function routes({ all = process.env.QA_ALL === '1' } = {}) {
  const slugs = caseSlugs();
  const cases = all ? slugs : SAMPLE_CASES.filter((s) => slugs.includes(s));
  return [...STATIC_ROUTES, ...cases.map((s) => `work/${s}/`)];
}

export const routeName = (locale, route) =>
  `${locale}-${route.replace(/\/$/, '').replace(/\//g, '_') || 'home'}`;

// ---------------------------------------------------------------- server
const MIME = {
  '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.xml': 'application/xml', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json',
};
const COMPRESSIBLE = new Set(['.html', '.txt', '.js', '.css', '.json', '.xml', '.svg', '.webmanifest']);

function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]); } catch { return null; }
  const abs = normalize(join(OUT, p));
  if (abs !== OUT && !abs.startsWith(OUT + sep)) return null;
  const candidates = [abs, join(abs, 'index.html'), `${abs}.html`];
  for (const c of candidates) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}

// Serves out/ like GitHub Pages: directory -> index.html, missing -> 404.html
// with status 404, gzip for text. QA_BASE=<url> skips the server entirely.
export async function startServer(port = Number(process.env.QA_PORT || 4173)) {
  if (process.env.QA_BASE) return { base: process.env.QA_BASE.replace(/\/$/, ''), close: async () => {} };
  const server = createServer((req, res) => {
    const file = resolveFile(req.url || '/');
    const status = file ? 200 : 404;
    const target = file || join(OUT, '404.html');
    if (!existsSync(target)) { res.writeHead(404); res.end('not found'); return; }
    const ext = extname(target);
    let body = readFileSync(target);
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
    if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      body = gzipSync(body);
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', ok); });
  return { base: `http://127.0.0.1:${port}`, close: () => new Promise((ok) => server.close(ok)) };
}

// ---------------------------------------------------------------- browser
export async function launch() {
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch {
    console.error('Playwright is missing. Run `npm install` then `npx playwright install chromium`.');
    process.exit(2);
  }
  return chromium.launch(process.env.QA_CHROMIUM ? { executablePath: process.env.QA_CHROMIUM } : {});
}

// Walk the page so lazy images load, then return to the top.
export async function walk(page, step = 700) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += step) {
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
    await page.waitForTimeout(50);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(150);
}

// ---------------------------------------------------------------- reporting
export function makeReport(name) {
  const rows = [];
  const add = (level, check, where, detail = '') => rows.push({ level, check, where, detail });
  return {
    rows,
    info: (check, where, detail) => add('INFO', check, where, detail),
    pass: (check, where, detail) => add('PASS', check, where, detail),
    // FAIL when the check is enforced at QA_PHASE, otherwise WARN
    fail: (check, where, detail, key = check) =>
      add(PHASE >= (ENFORCE_FROM[key] ?? 0) ? 'FAIL' : 'WARN', check, where, detail),
    // FAIL once QA_PHASE >= phase, otherwise WARN
    failFrom: (phase, check, where, detail) => add(PHASE >= phase ? 'FAIL' : 'WARN', check, where, detail),
    warn: (check, where, detail) => add('WARN', check, where, detail),
    finish() {
      mkdirSync(QA_OUT, { recursive: true });
      writeFileSync(join(QA_OUT, `${name}.json`), JSON.stringify({ phase: PHASE, rows }, null, 2));
      for (const r of rows) {
        if (r.level === 'PASS' && process.env.QA_VERBOSE !== '1') continue;
        console.log(`${r.level.padEnd(4)}  ${r.check.padEnd(18)} ${r.where}${r.detail ? `  ${r.detail}` : ''}`);
      }
      const fails = rows.filter((r) => r.level === 'FAIL').length;
      const warns = rows.filter((r) => r.level === 'WARN').length;
      const passes = rows.filter((r) => r.level === 'PASS').length;
      console.log(`\n${name}: ${passes} pass, ${warns} warn, ${fails} fail (QA_PHASE=${PHASE}). Report: qa-output/${name}.json`);
      process.exitCode = fails ? 1 : 0;
    },
  };
}
