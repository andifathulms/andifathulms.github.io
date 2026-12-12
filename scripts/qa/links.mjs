// scripts/qa/links.mjs
// Dead-link checker over out/ (no browser, no server):
//  1. Every internal href/src in every built page resolves to a file in out/,
//     and every #fragment exists in the target page.
//  2. Every URL in out/sitemap.xml resolves.
//  3. Links follow the manifests (content/projects/*/meta.json, v1 or v2):
//     - a github.com/<owner>/<repo> link may appear only if some manifest lists
//       that repo as public (v2 repos[].public === true; v1 githubUrl)
//     - a case study whose manifest has a live/staging URL and is not private
//       links to it; a private/unreleased one links to none
//  4. `--external`: also requests every external URL once (WARN only, needs network).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, posix } from 'node:path';
import { OUT, ROOT, SITE_URL, requireOut, makeReport } from './lib.mjs';

requireOut();
const report = makeReport('links');
const checkExternal = process.argv.includes('--external');

// ------------------------------------------------------------ manifests
const projDir = join(ROOT, 'content/projects');
const manifests = readdirSync(projDir)
  .filter((s) => !s.startsWith('_') && existsSync(join(projDir, s, 'meta.json')))
  .map((s) => JSON.parse(readFileSync(join(projDir, s, 'meta.json'), 'utf8')));
const norm = (u) => String(u).replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\.git$/, '').replace(/\/+$/, '').toLowerCase();
const publicRepos = new Set();
for (const m of manifests) {
  if (Array.isArray(m.repos)) for (const r of m.repos) { if (r && r.public === true && r.url) publicRepos.add(norm(r.url)); }
  else for (const u of [m.githubUrl].flat().filter(Boolean)) publicRepos.add(norm(u));
}
const isHidden = (m) => m.release ? ['private', 'unreleased'].includes(m.release) : m.status === 'private';
const projectUrls = (m) => [m.liveUrl, m.stagingUrl].filter(Boolean).map(norm);

// ------------------------------------------------------------ pages
function htmlFiles(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '_next') htmlFiles(p, acc); }
    else if (e.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const pages = htmlFiles(OUT);
const idCache = new Map();
const idsOf = (file) => {
  if (!idCache.has(file)) {
    const h = readFileSync(file, 'utf8');
    idCache.set(file, new Set([...h.matchAll(/\s(?:id|name)="([^"]+)"/g)].map((x) => decode(x[1]))));
  }
  return idCache.get(file);
};

function resolveInternal(path) {
  let p;
  try { p = decodeURIComponent(path); } catch { p = path; }
  const abs = join(OUT, p);
  for (const c of [abs, join(abs, 'index.html'), `${abs}.html`]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}
const SITE_SEGMENTS = /^\/(en|id|_next|images|og|icon|apple-icon|favicon|sitemap|robots|404)/;

const external = new Map(); // url -> first page
let checked = 0;
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const rel = '/' + relative(OUT, file).split('\\').join('/');
  const refs = [];
  for (const x of html.matchAll(/<(a|link|img|script|source|iframe)\b[^>]*?\s(href|src)="([^"]*)"/gi)) refs.push(decode(x[3]));
  for (const x of html.matchAll(/\ssrcset="([^"]*)"/gi)) for (const part of x[1].split(',')) refs.push(decode(part.trim().split(/\s+/)[0]));
  const anchors = [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)].map((x) => decode(x[1]));

  for (let ref of new Set(refs)) {
    if (!ref || /^(mailto:|tel:|data:|javascript:|blob:)/i.test(ref)) continue;
    if (ref.startsWith(SITE_URL)) {
      const path = ref.slice(SITE_URL.length) || '/';
      if (!SITE_SEGMENTS.test(path) && path !== '/' && !resolveInternal(path.replace(/[?#].*$/, ''))) { external.set(ref, rel); continue; }
      ref = path;
    }
    if (/^https?:\/\//i.test(ref) || ref.startsWith('//')) { if (!external.has(ref)) external.set(ref, rel); continue; }
    const [pathPart, frag] = ref.split('#');
    const clean = pathPart.split('?')[0];
    const target = clean === '' ? file : resolveInternal(clean.startsWith('/') ? clean : posix.join(posix.dirname(rel), clean));
    checked += 1;
    if (!target) { report.fail('links', rel, `dead: ${ref}`); continue; }
    if (frag && target.endsWith('.html') && !idsOf(target).has(frag)) report.fail('links', rel, `missing #${frag} in ${ref || '(same page)'}`);
  }

  // GitHub repos only when a manifest says they are public
  for (const href of anchors) {
    const n = norm(href);
    const repo = n.match(/^github\.com\/[^/]+\/[^/]+/);
    if (repo && !publicRepos.has(repo[0])) report.fail('links', rel, `GitHub repo not public in any manifest: ${href}`);
  }

  // Case studies: live/staging links agree with the manifest
  const cs = rel.match(/^\/(en|id)\/work\/([^/]+)\/index\.html$/);
  if (cs) {
    const m = manifests.find((x) => x.slug === cs[2]);
    if (!m) { report.fail('links', rel, `case study without a manifest (${cs[2]})`); continue; }
    const own = projectUrls(m);
    const hrefs = anchors.filter((h) => /^https?:\/\//.test(h)).map(norm);
    const linksOwn = own.some((u) => hrefs.some((h) => h.startsWith(u) || u.startsWith(h + '/')));
    if (isHidden(m) && linksOwn) report.fail('links', rel, `private/unreleased project links its URL ${own.join(', ')}`);
    if (!isHidden(m) && own.length && !linksOwn) report.fail('links', rel, `manifest has ${own[0]} but the page does not link it`);
  }
}

// sitemap
const sm = join(OUT, 'sitemap.xml');
if (existsSync(sm)) {
  for (const x of readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = x[1].replace(SITE_URL, '') || '/';
    if (!resolveInternal(path)) report.fail('links', 'sitemap.xml', `dead: ${x[1]}`);
  }
} else report.fail('links', 'sitemap.xml', 'missing');

report.info('links', 'summary', `${pages.length} pages, ${checked} internal refs, ${external.size} external URLs, ${publicRepos.size} public repos`);

if (checkExternal) {
  for (const [url, page] of external) {
    const u = url.startsWith('//') ? `https:${url}` : url;
    try {
      let res = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000) });
      if (res.status === 405 || res.status === 403) res = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(8000) });
      if (res.status >= 400) report.warn('external', page, `${res.status} ${url}`);
    } catch (e) {
      report.warn('external', page, `${e.name} ${url}`);
    }
  }
}

report.finish();
