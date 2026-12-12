#!/usr/bin/env node
/**
 * Prints /en/cv/ and /id/cv/ from the built site to A4 PDFs. Local only.
 *
 *   npm run build
 *   npm run cv:pdf                 # writes cv-out/cv-{en,id}.pdf
 *   npm run cv:pdf -- --publish    # also replaces public/CV_…pdf with the EN print
 *
 * Uses the repo's Playwright devDependency (08 Part A). If Chromium is
 * missing: npx playwright install chromium. CV_BASE=<url> prints from a
 * server you already run instead of starting one.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { requireOut, startServer } from './qa/lib.mjs';

const OUT = 'cv-out';
const PUBLISHED = 'public/CV_Andi_Fathul_Mukminin_Salahuddin.pdf';

let base = process.env.CV_BASE?.replace(/\/$/, '');
let close = async () => {};
if (!base) {
  requireOut();
  ({ base, close } = await startServer(Number(process.env.CV_PORT || 4175)));
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
let failed = false;

for (const locale of ['en', 'id']) {
  await page.goto(`${base}/${locale}/cv/`, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  const file = `${OUT}/cv-${locale}.pdf`;
  const pdf = await page.pdf({ path: file, format: 'A4', preferCSSPageSize: true, printBackground: false });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const nameVisible = await page.isVisible('.cv-sheet h1');
  const contactVisible = await page.isVisible('.cv-contact');
  console.log(`${locale}: ${pages} page(s), name ${nameVisible ? 'shown' : 'MISSING'}, contacts ${contactVisible ? 'shown' : 'MISSING'} → ${file}`);
  if (pages > 2 || !nameVisible || !contactVisible) failed = true;
}
await browser.close();
await close();

if (process.argv.includes('--publish')) {
  if (failed) console.error('Not publishing: fix the problems above first.');
  else {
    copyFileSync(`${OUT}/cv-en.pdf`, PUBLISHED);
    console.log(`Replaced ${PUBLISHED}`);
  }
}
process.exit(failed ? 1 : 0);
