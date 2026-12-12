// scripts/qa/motion-check.mjs
// Motion gate (DESIGN-SPEC 7.1):
//  1. Motion ON: in the first animation frame after DOMContentLoaded the h1 and
//     the largest image in the viewport (the LCP candidate) have an effective
//     opacity of 1 (own opacity x every ancestor's). The LCP element reported by
//     the browser after load is checked again.
//  2. Reduced motion: the first frame is already final, nothing is still
//     animating after load, every visible image in <main> is opaque after a full
//     scroll, and the register folio marks are in place.
import { requireOut, startServer, launch, walk, LOCALES, VIEWPORTS, makeReport } from './lib.mjs';

// Today's home hero fades its h1 and collage in ("fade-up"); 04-home removes
// it, so home is enforced from phase 4 and every other page from phase 0.
const fromPhase = (route) => (route === '' ? 4 : 0);

requireOut();
const report = makeReport('motion');
const { base, close } = await startServer();
const browser = await launch();

// Runs in the page before any of its scripts.
const INIT = () => {
  const eff = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return Math.round(o * 1000) / 1000; };
  const largestImage = () => {
    let best = null; let area = 0;
    for (const img of document.images) {
      const r = img.getBoundingClientRect();
      const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
      const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (w <= 0 || h <= 0) continue;
      if (!img.checkVisibility({ checkVisibilityCSS: true })) continue;
      if (w * h > area) { area = w * h; best = img; }
    }
    return best;
  };
  window.__qa = { eff, largestImage, lcp: [] };
  try {
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__qa.lcp.push(e); })
      .observe({ type: 'largest-contentful-paint', buffered: true });
  } catch { /* not supported */ }
  document.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => {
      const h1 = document.querySelector('h1');
      const img = largestImage();
      window.__qa.first = {
        h1: h1 ? eff(h1) : null,
        img: img ? { src: img.currentSrc || img.src, opacity: eff(img) } : null,
        animatingText: document.getAnimations()
          .filter((a) => a.effect && a.effect.target && h1 && (a.effect.target === h1 || a.effect.target.contains?.(h1)))
          .map((a) => a.animationName || 'animation'),
      };
    });
  });
};

const short = (s) => (s || '').replace(/^https?:\/\/[^/]+/, '').slice(-60);

// 1. Motion on
const ON_PAGES = ['', 'work/', 'lab/', 'work/daily-taqwa/', 'work/montara/'];
for (const locale of LOCALES) {
  for (const route of ON_PAGES) {
    for (const vp of ['desktop', 'mobile']) {
      const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion: 'no-preference' });
      await ctx.addInitScript(INIT);
      const page = await ctx.newPage();
      const res = await page.goto(`${base}/${locale}/${route}`, { waitUntil: 'load' });
      const tag = `${locale}/${route || ''} ${vp}`;
      if (!res || res.status() >= 400) { report.info('skip', tag, `HTTP ${res?.status()}`); await ctx.close(); continue; }
      await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const q = window.__qa;
        const last = q.lcp[q.lcp.length - 1];
        const el = last?.element || null;
        return {
          first: q.first || null,
          lcp: last ? { t: Math.round(last.startTime), tag: el ? el.tagName.toLowerCase() : 'gone', src: el?.currentSrc || el?.src || last.url || '', opacityNow: el ? q.eff(el) : null } : null,
        };
      });
      const f = r.first;
      if (!f) { report.failFrom(fromPhase(route), 'motionFirstFrame', tag, 'first-frame sample missing'); await ctx.close(); continue; }
      if (f.h1 == null) report.failFrom(fromPhase(route), 'motionFirstFrame', tag, 'no h1');
      else if (f.h1 < 1) report.failFrom(fromPhase(route), 'motionFirstFrame', tag, `h1 opacity ${f.h1} in first frame`);
      else report.pass('motionFirstFrame', tag, 'h1 1');
      if (f.animatingText.length) report.failFrom(fromPhase(route), 'motionFirstFrame', tag, `h1 is animated: ${f.animatingText.join(', ')}`);
      if (f.img) {
        if (f.img.opacity < 1) report.failFrom(fromPhase(route), 'motionFirstFrame', tag, `largest image opacity ${f.img.opacity} in first frame (${short(f.img.src)})`);
        else report.pass('motionFirstFrame', tag, `image 1 (${short(f.img.src)})`);
      }
      if (r.lcp) {
        report.info('lcp', tag, `${r.lcp.tag} ${short(r.lcp.src)} at ${r.lcp.t}ms`);
        if (r.lcp.opacityNow != null && r.lcp.opacityNow < 1) report.failFrom(fromPhase(route), 'motionFirstFrame', tag, `LCP element opacity ${r.lcp.opacityNow} after load`);
      }
      await ctx.close();
    }
  }
}

// 2. Reduced motion: final state
const RM_PAGES = ['', 'work/', 'lab/', 'about/', 'contact/', 'cv/', 'work/daily-taqwa/', 'work/montara/', 'work/climate-watch/'];
for (const route of RM_PAGES) {
  for (const vp of ['desktop', 'mobile']) {
    const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion: 'reduce' });
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    const res = await page.goto(`${base}/en/${route}`, { waitUntil: 'networkidle' });
    const tag = `en/${route} ${vp}`;
    if (!res || res.status() >= 400) { report.info('skip', tag, `HTTP ${res?.status()}`); await ctx.close(); continue; }
    const first = await page.evaluate(() => window.__qa.first);
    if (first?.h1 != null && first.h1 < 1) report.fail('reducedMotion', tag, `h1 opacity ${first.h1} in first frame`);
    if (first?.img && first.img.opacity < 1) report.fail('reducedMotion', tag, `largest image opacity ${first.img.opacity} in first frame`);
    await walk(page);
    await page.waitForTimeout(100);
    const r = await page.evaluate(() => {
      const q = window.__qa;
      const running = document.getAnimations()
        .filter((a) => a.playState === 'running' && a.timeline === document.timeline)
        .map((a) => ({ name: a.animationName || a.transitionProperty || 'animation', t: a.effect.getComputedTiming() }))
        .filter(({ t }) => t.iterations === Infinity || (t.endTime - (t.localTime ?? 0)) > 50)
        .map(({ name }) => name);
      const dim = [...document.querySelectorAll('main img')]
        .filter((img) => img.checkVisibility({ checkVisibilityCSS: true }) && img.getBoundingClientRect().width > 0)
        .filter((img) => q.eff(img) < 1)
        .map((img) => `${(img.currentSrc || img.src).split('/').slice(-2).join('/')}@${q.eff(img)}`);
      const marks = [...document.querySelectorAll('.fm-register')]
        .filter((m) => q.eff(m) < 1 || getComputedStyle(m).translate !== 'none' && getComputedStyle(m).translate !== '0px')
        .length;
      return { running, dim, marks };
    });
    if (r.running.length) report.fail('reducedMotion', tag, `still animating: ${[...new Set(r.running)].join(', ')}`);
    if (r.dim.length) report.fail('reducedMotion', tag, `images not opaque: ${r.dim.slice(0, 4).join(', ')}`);
    if (r.marks) report.fail('reducedMotion', tag, `${r.marks} register mark(s) not in final place`);
    if (!r.running.length && !r.dim.length && !r.marks) report.pass('reducedMotion', tag);
    await ctx.close();
  }
}

await browser.close();
await close();
report.finish();
