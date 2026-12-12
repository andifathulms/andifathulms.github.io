// scripts/qa/shoot.mjs
// Screenshot suite: every route x en/id at 390x844 and 1440x900 (first screen +
// full page), plus home at 1366x657 and 360x660. Reduced motion, so every shot
// shows the final state. Also asserts no horizontal overflow and the home
// height budget.
//   npm run qa:shots                 sample case studies
//   QA_ALL=1 npm run qa:shots        every case study
//   npm run qa:shots -- work         only routes whose name contains "work"
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { requireOut, startServer, launch, walk, routes, routeName, LOCALES, VIEWPORTS, QA_OUT, makeReport } from './lib.mjs';

requireOut();
const filter = process.argv[2] || '';
const dir = join(QA_OUT, 'shots');
mkdirSync(dir, { recursive: true });
const report = makeReport('shots');
const { base, close } = await startServer();
const browser = await launch();

const jobs = [];
for (const locale of LOCALES) {
  for (const route of routes()) {
    for (const vp of ['mobile', 'desktop']) jobs.push({ locale, route, vp });
    if (route === '') for (const vp of ['laptop', 'small']) jobs.push({ locale, route, vp });
  }
}

for (const { locale, route, vp } of jobs) {
  const name = routeName(locale, route);
  if (filter && !name.includes(filter)) continue;
  const ctx = await browser.newContext({ ...VIEWPORTS[vp], reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}/${locale}/${route}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await walk(page);
  const { width, height } = VIEWPORTS[vp].viewport;
  const tag = `${name}-${width}x${height}`;
  await page.screenshot({ path: join(dir, `${tag}-fold.png`) });
  await page.screenshot({ path: join(dir, `${tag}-full.png`), fullPage: true });
  const m = await page.evaluate(() => {
    const docW = document.documentElement.scrollWidth;
    const culprits = docW > innerWidth
      ? [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}`)
      : [];
    return { docW, innerW: innerWidth, docH: document.documentElement.scrollHeight, culprits };
  });
  if (m.docW > m.innerW) report.fail('overflow', tag, `scrollWidth ${m.docW} > ${m.innerW}: ${m.culprits.join(', ')}`);
  else report.pass('overflow', tag);
  report.info('height', tag, `${m.docH}px`);
  if (route === '' && vp === 'desktop') {
    if (m.docH > 5000) report.fail('homeHeight', tag, `${m.docH}px > 5000px`);
    else report.pass('homeHeight', tag, `${m.docH}px`);
  }
  await ctx.close();
}

await browser.close();
await close();
report.finish();
console.log(`Screenshots: qa-output/shots/`);
