// scripts/qa/console-check.mjs
// Console and network gate at 1440x900, every route x en/id:
//  - no console errors, uncaught page errors, failed requests or HTTP >= 400
//  - no broken images after a full scroll
//  - every <img> has alt, every link and button has a name, exactly one h1,
//    <html lang> matches the locale
//  - /lab: a full scroll triggers <= 30 RSC (.txt) fetches (HoverPrefetchLink)
// Console warnings are reported as WARN.
import { requireOut, startServer, launch, walk, routes, LOCALES, VIEWPORTS, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('console');
const { base, close } = await startServer();
const browser = await launch();

for (const locale of LOCALES) {
  for (const route of routes()) {
    const ctx = await browser.newContext({ ...VIEWPORTS.desktop });
    const page = await ctx.newPage();
    const errors = []; const warnings = []; let rsc = 0;
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160));
      if (m.type() === 'warning') warnings.push(m.text().slice(0, 160));
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 160)}`));
    page.on('requestfailed', (r) => {
      const why = r.failure()?.errorText || '';
      if (!why.includes('ERR_ABORTED')) errors.push(`failed: ${r.url().replace(base, '')} ${why}`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url().replace(base, '')}`);
    });
    page.on('request', (r) => { if (/\.txt(\?|$)/.test(r.url())) rsc += 1; });

    const tag = `${locale}/${route}`;
    await page.goto(`${base}/${locale}/${route}`, { waitUntil: 'networkidle' });
    const rscAtLoad = rsc;
    await walk(page, 500);
    await page.waitForTimeout(500);
    const a = await page.evaluate((loc) => {
      const named = (el) => (el.textContent || '').trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.querySelector('img[alt]:not([alt=""])');
      return {
        lang: document.documentElement.lang,
        langOk: document.documentElement.lang === loc,
        h1: document.querySelectorAll('h1').length,
        brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('loading') !== 'lazy').map((i) => i.getAttribute('src')),
        brokenLazy: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('loading') === 'lazy').map((i) => i.getAttribute('src')),
        imgNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src')),
        unnamed: [...document.querySelectorAll('a[href], button')].filter((el) => !el.closest('[aria-hidden="true"]') && !named(el)).map((el) => el.outerHTML.slice(0, 80)),
      };
    }, locale);

    if (errors.length) report.fail('console', tag, [...new Set(errors)].slice(0, 6).join(' | '));
    else report.pass('console', tag);
    if (warnings.length) report.warn('console', tag, `warnings: ${[...new Set(warnings)].slice(0, 3).join(' | ')}`);
    const broken = [...a.brokenImgs, ...a.brokenLazy];
    if (broken.length) report.fail('console', tag, `broken images: ${broken.slice(0, 4).join(', ')}`);
    if (a.imgNoAlt.length) report.fail('console', tag, `img without alt: ${a.imgNoAlt.slice(0, 4).join(', ')}`);
    if (a.unnamed.length) report.fail('console', tag, `links/buttons without a name: ${a.unnamed.slice(0, 3).join(' | ')}`);
    if (a.h1 !== 1) report.fail('console', tag, `${a.h1} h1 elements (want 1)`);
    if (!a.langOk) report.fail('console', tag, `<html lang="${a.lang}">, want "${locale}"`);
    if (route === 'lab/') {
      const total = rsc;
      if (total > 30) report.fail('labRsc', tag, `${total} RSC fetches in a full scroll (${rscAtLoad} at load), budget 30`);
      else report.pass('labRsc', tag, `${total} RSC fetches`);
    }
    await ctx.close();
  }
}

// The 404 page: served with status 404, one h1, no script errors.
{
  const ctx = await browser.newContext({ ...VIEWPORTS.mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  const res = await page.goto(`${base}/en/no-such-page/`, { waitUntil: 'networkidle' });
  const h1 = await page.locator('h1').count();
  if (res?.status() !== 404) report.fail('console', '404', `status ${res?.status()}, want 404`);
  else if (h1 !== 1 || errors.length) report.fail('console', '404', `${h1} h1, errors: ${errors.join(' | ')}`);
  else report.pass('console', '404');
  await ctx.close();
}

await browser.close();
await close();
report.finish();
