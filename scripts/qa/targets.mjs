// scripts/qa/targets.mjs
// Touch targets >= 44 x 44 px at 390x844 (touch), on every route in both
// locales, with the mobile menu closed and open (DECISIONS 4, DESIGN-SPEC 10).
//   Site chrome (header, footer, mobile menu): every control >= 44 px tall and
//   icon-only controls >= 44 x 44 from phase 00; every control 44 x 44 from 03.
//   Page content: 44 x 44 once the phase that rebuilds the page has landed.
// Exempt (WCAG 2.5.8 inline exception): display:inline links inside running
// text (p, li, dd, figcaption, blockquote, td). Visually hidden elements (the
// skip link) are ignored.
import { requireOut, startServer, launch, routes, routePhase, LOCALES, VIEWPORTS, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('targets');
const { base, close } = await startServer();
const browser = await launch();
const MIN = 44;

const SCAN = (min) => {
  const sel = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="switch"], [role="option"], label[for]';
  const CHROME = 'header, footer, #site-header, #site-footer, #mobile-nav, [data-site-chrome]';
  const isInlineInText = (el) => {
    if (getComputedStyle(el).display !== 'inline') return false;
    const block = el.parentElement?.closest('p, li, dd, figcaption, blockquote, td');
    if (!block) return false;
    const text = block.textContent.replace(/\s+/g, ' ').trim();
    const own = el.textContent.replace(/\s+/g, ' ').trim();
    return text.length > own.length + 2; // the link sits among other words
  };
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest('[aria-hidden="true"], [inert]')) continue;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue; // visually hidden (sr-only)
    if (isInlineInText(el)) continue;
    const label = el.closest('label');
    if (el.matches('input') && label && label.getBoundingClientRect().height >= min) continue;
    if (r.width >= min && r.height >= min) continue;
    const visibleText = (el.innerText || '').trim();
    const aria = el.getAttribute('aria-label');
    out.push({
      chrome: !!el.closest(CHROME),
      heightOk: r.height >= min,
      iconOnly: !visibleText || (aria != null && aria.trim() !== visibleText),
      text: `${el.tagName.toLowerCase()} "${(aria || visibleText || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').slice(0, 32)}" ${Math.round(r.width)}x${Math.round(r.height)}`,
    });
  }
  return out;
};

function judge(items, tag, route) {
  const chromeNow = items.filter((i) => i.chrome && (!i.heightOk || i.iconOnly));
  const chromeLater = items.filter((i) => i.chrome && i.heightOk && !i.iconOnly);
  const body = items.filter((i) => !i.chrome);
  const list = (xs) => `${xs.length}: ${xs.slice(0, 8).map((x) => x.text).join('; ')}`;
  if (chromeNow.length) report.fail('targets', `${tag} chrome`, list(chromeNow));
  if (chromeLater.length) report.failFrom(3, 'targets', `${tag} chrome width`, list(chromeLater));
  if (body.length) report.failFrom(routePhase(route), 'targets', `${tag} content`, list(body));
  if (!items.length) report.pass('targets', tag);
}

for (const locale of LOCALES) {
  for (const route of routes()) {
    const ctx = await browser.newContext({ ...VIEWPORTS.mobile });
    const page = await ctx.newPage();
    const res = await page.goto(`${base}/${locale}/${route}`, { waitUntil: 'networkidle' });
    const tag = `${locale}/${route}`;
    if (!res || res.status() >= 400) { report.fail('targets', tag, `HTTP ${res?.status()}`); await ctx.close(); continue; }
    judge(await page.evaluate(SCAN, MIN), tag, route);

    // Open the mobile menu on home and scan it too.
    if (route === '') {
      const toggle = page.locator('header button[aria-expanded]').first();
      if (await toggle.count() && await toggle.isVisible()) {
        await toggle.click();
        await page.waitForTimeout(400);
        const open = (await page.evaluate(SCAN, MIN)).map((i) => ({ ...i, chrome: true }));
        judge(open, `${tag} menu open`, route);
      } else {
        report.warn('targets', tag, 'no visible header button[aria-expanded]; mobile menu not scanned');
      }
    }
    await ctx.close();
  }
}

await browser.close();
await close();
report.finish();
