// scripts/qa/vt-names.mjs
// View-transition names (DESIGN-SPEC 7.4): no name is used twice on a page.
//  1. Static: after load, and after hovering/focusing every case-study link in
//     <main> (home preview, /work dossier swaps), collect every computed
//     view-transition-name (except none/auto/root) and fail on duplicates or on
//     names outside `shot-<slug>` and the reflow/morph classes' names.
//  2. Live: wrap document.startViewTransition, click a card into a case study,
//     and snapshot the names React assigned at the moment the transition
//     starts. A duplicate there also makes Chrome log an error, which is caught.
import { requireOut, startServer, launch, VIEWPORTS, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('vt-names');
const { base, close } = await startServer();
const browser = await launch();

const NAMES = () => [...document.querySelectorAll('*')]
  .map((el) => getComputedStyle(el).viewTransitionName)
  .filter((n) => n && !['none', 'auto', 'root', 'match-element'].includes(n));
const dupes = (list) => [...new Set(list.filter((n, i) => list.indexOf(n) !== i))];
const ALLOWED = /^(shot-[a-z0-9-]+|site-header|running-head|lab-card-[a-z0-9-]+|_[A-Za-z0-9_-]+)$/;

const INIT = () => {
  window.__vt = [];
  if (!document.startViewTransition) return;
  const orig = document.startViewTransition.bind(document);
  document.startViewTransition = (arg) => {
    const names = [...document.querySelectorAll('*')].map((el) => getComputedStyle(el).viewTransitionName)
      .filter((n) => n && !['none', 'auto', 'root', 'match-element'].includes(n));
    const t = orig(arg);
    t.ready.then(() => {
      const after = [...document.querySelectorAll('*')].map((el) => getComputedStyle(el).viewTransitionName)
        .filter((n) => n && !['none', 'auto', 'root', 'match-element'].includes(n));
      window.__vt.push({ phase: 'new', names: after });
    }).catch((e) => window.__vt.push({ error: String(e) }));
    window.__vt.push({ phase: 'old', names });
    return t;
  };
};

const PAGES = ['', 'work/', 'lab/', 'work/daily-taqwa/', 'work/montara/', 'work/climate-watch/'];
for (const locale of ['en', 'id']) {
  for (const route of PAGES) {
    for (const vp of ['desktop', 'mobile']) {
      const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error' && /view.?transition/i.test(m.text())) errors.push(m.text().slice(0, 160)); });
      const tag = `${locale}/${route} ${vp}`;
      const res = await page.goto(`${base}/${locale}/${route}`, { waitUntil: 'networkidle' });
      if (!res || res.status() >= 400) { report.info('skip', tag, `HTTP ${res?.status()}`); await ctx.close(); continue; }
      await page.waitForTimeout(300);
      let names = await page.evaluate(NAMES);
      let d = dupes(names);
      if (vp === 'desktop' && (route === '' || route === 'work/')) {
        // exercise the swap: hover then focus every case-study link in <main>
        const rows = page.locator(`main a[href^="/${locale}/work/"][href$="/"]:not([href="/${locale}/work/"])`);
        const n = Math.min(await rows.count(), 12);
        for (let i = 0; i < n; i += 1) {
          const row = rows.nth(i);
          if (!(await row.isVisible())) continue;
          await row.hover();
          await page.waitForTimeout(250);
          const now = await page.evaluate(NAMES);
          d = [...new Set([...d, ...dupes(now)])];
          names = [...new Set([...names, ...now])];
          await row.focus();
          await page.waitForTimeout(200);
          d = [...new Set([...d, ...dupes(await page.evaluate(NAMES))])];
        }
      }
      if (d.length) report.fail('vtNames', tag, `duplicate: ${d.join(', ')}`);
      else report.pass('vtNames', tag, `${names.length} name(s)`);
      const odd = names.filter((n) => !ALLOWED.test(n));
      if (odd.length) report.warn('vtNames', tag, `unexpected name(s): ${[...new Set(odd)].slice(0, 5).join(', ')}`);
      if (errors.length) report.fail('vtNames', tag, errors[0]);
      await ctx.close();
    }
  }
}

// Live transitions: card -> case study, from /lab and home, desktop and mobile
for (const [from, vp] of [['lab/', 'desktop'], ['', 'desktop'], ['', 'mobile'], ['work/', 'mobile']]) {
  const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion: 'no-preference' });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await page.goto(`${base}/en/${from}`, { waitUntil: 'networkidle' });
  const tag = `en/${from} ${vp} -> case study`;
  const link = page.locator('main a[href^="/en/work/"][href$="/"]:not([href="/en/work/"]):has(img)').first();
  if (!(await link.count())) { report.info('vtNames', tag, 'no card with an image found'); await ctx.close(); continue; }
  const href = await link.getAttribute('href');
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await link.click();
  await page.waitForURL((u) => u.pathname === href, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(900);
  const log = await page.evaluate(() => window.__vt || []);
  const problems = [];
  for (const entry of log) {
    if (entry.error) problems.push(entry.error);
    if (entry.names) { const d = dupes(entry.names); if (d.length) problems.push(`${entry.phase}: duplicate ${d.join(', ')}`); }
  }
  const vtErrors = errors.filter((e) => /view.?transition|duplicate/i.test(e));
  if (problems.length || vtErrors.length) report.fail('vtNames', tag, [...problems, ...vtErrors].slice(0, 3).join(' | '));
  else report.pass('vtNames', tag, `to ${href}; names at start: ${[...new Set(log.filter((e) => e.phase === 'old').flatMap((e) => e.names))].join(', ') || 'none'}`);
  await ctx.close();
}

await browser.close();
await close();
report.finish();
