// scripts/qa/measure.mjs
// Where the primary CTA sits on the first screen, per viewport and locale.
// Home: the "View CV" link (first link to /<locale>/cv/ inside <main>, or the
// element marked data-qa="primary-cta") must be fully inside the first viewport.
// Reference values from DESIGN-SPEC.md: top 295px at 1440x900, 458px (EN) /
// 517px (ID) at 390x844. Case studies are measured for the record.
import { requireOut, startServer, launch, LOCALES, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('measure');
const { base, close } = await startServer();
const browser = await launch();

const SIZES = [[1440, 900], [1366, 657], [1024, 768], [390, 844], [360, 660]];
const REFERENCE = { '1440x900': { en: 295, id: 295 }, '390x844': { en: 458, id: 517 } };
const TOLERANCE = 40;

for (const locale of LOCALES) {
  for (const [w, h] of SIZES) {
    const mobile = w < 900;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}/${locale}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate((loc) => {
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
      const visible = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().height > 0;
      const cta = document.querySelector('[data-qa="primary-cta"]')
        || [...document.querySelectorAll(`main a[href="/${loc}/cv/"], main a[href="/${loc}/cv"]`)].find(visible);
      const h1 = document.querySelector('h1');
      const lh = h1 ? parseFloat(getComputedStyle(h1).lineHeight) : 0;
      return {
        cta: box(cta),
        h1: h1 ? { px: getComputedStyle(h1).fontSize, weight: getComputedStyle(h1).fontWeight, lines: lh ? Math.round(h1.getBoundingClientRect().height / lh) : null } : null,
      };
    }, locale);
    const tag = `${locale}-home-${w}x${h}`;
    if (!m.cta) {
      report.fail('ctaFirstScreen', tag, 'no primary CTA found (link to /cv/ inside <main> or [data-qa="primary-cta"])');
    } else if (m.cta.bottom > h) {
      report.fail('ctaFirstScreen', tag, `CTA bottom ${m.cta.bottom}px > viewport ${h}px`);
    } else {
      report.pass('ctaFirstScreen', tag, `top ${m.cta.top}px`);
    }
    const ref = REFERENCE[`${w}x${h}`]?.[locale];
    if (m.cta && ref != null && Math.abs(m.cta.top - ref) > TOLERANCE) {
      report.warn('ctaReference', tag, `top ${m.cta.top}px, spec ${ref}px (+/-${TOLERANCE})`);
    }
    report.info('h1', tag, m.h1 ? `${m.h1.px} w${m.h1.weight}, ${m.h1.lines} line(s)` : 'no h1');
    await ctx.close();
  }
}

// Case study first screen, for the record (DESIGN-SPEC 6.4: facts + actions)
for (const locale of LOCALES) {
  for (const [w, h] of [[1366, 657], [390, 844], [360, 660]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}/${locale}/work/daily-taqwa/`, { waitUntil: 'networkidle' });
    const top = await page.evaluate(() => {
      const el = document.querySelector('[data-qa="case-actions"]') || document.querySelector('main a[target="_blank"], main a[href^="mailto:"]');
      return el ? Math.round(el.getBoundingClientRect().top) : null;
    });
    report.info('caseActionTop', `${locale}-daily-taqwa-${w}x${h}`, top == null ? 'no action found' : `${top}px`);
    await ctx.close();
  }
}

await browser.close();
await close();
report.finish();
