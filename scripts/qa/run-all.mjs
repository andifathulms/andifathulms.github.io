// scripts/qa/run-all.mjs
// The acceptance gate: runs every QA check in turn and prints one summary.
//   QA_PHASE=03 npm run qa          gate after phase 03 (later checks WARN)
//   npm run qa                      everything enforced (phase 8)
//   npm run qa -- --static          only the checks that need no browser
// Lighthouse is separate (`npm run qa:lighthouse`): slow and needs network.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { requireOut, PHASE } from './lib.mjs';

requireOut();
const here = dirname(fileURLToPath(import.meta.url));
const STATIC = ['i18n.mjs', 'contrast.mjs', 'budgets.mjs', 'links.mjs'];
const BROWSER = ['console-check.mjs', 'targets.mjs', 'motion-check.mjs', 'vt-names.mjs', 'measure.mjs', 'shoot.mjs'];
const list = process.argv.includes('--static') ? STATIC : [...STATIC, ...BROWSER];

const results = [];
for (const script of list) {
  console.log(`\n=== ${script} ===`);
  const r = spawnSync(process.execPath, [join(here, script)], { stdio: 'inherit', env: process.env });
  results.push([script, r.status]);
}
console.log(`\n=== QA gate, QA_PHASE=${PHASE} ===`);
for (const [s, code] of results) console.log(`${code === 0 ? 'ok  ' : 'FAIL'}  ${s}${code > 1 ? ` (exit ${code})` : ''}`);
const failed = results.filter(([, c]) => c !== 0).length;
console.log(failed ? `\n${failed} check(s) failed. Details in qa-output/*.json.` : '\nGate passed.');
process.exit(failed ? 1 : 0);
