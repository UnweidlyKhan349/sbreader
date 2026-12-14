#!/usr/bin/env node
/* Files questions under new subjects (December 9, 2026).

     node tools/subject-apply.js moves.json

   moves.json is a list of { "id": 123, "to": "chem" } (bio, chem, phys,
   math, ess or energy). Each question's subject changes in the bank, and
   data/subject-overrides.json follows: a question whose packet printed one
   of the five sciences (data/source-subjects.json) and is now filed under
   something else gets "printed→filed"; one that is back under its printed
   subject, or whose packet printed none or "other", loses its entry.
   Run node tools/meta-counts.js and npm test afterwards. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const SUBJECTS = new Set(['bio', 'chem', 'phys', 'math', 'ess', 'energy']);
const moves = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const recs = unpack();
const byId = new Map(recs.map((r) => [r.i, r]));
const printed = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'source-subjects.json'), 'utf8'));
const ovFile = path.join(ROOT, 'data', 'subject-overrides.json');
const ov = JSON.parse(fs.readFileSync(ovFile, 'utf8'));

let n = 0;
for (const { id, to } of moves) {
  const r = byId.get(id);
  if (!r) throw new Error(`no question ${id}`);
  if (!SUBJECTS.has(to)) throw new Error(`unknown subject ${to} for ${id}`);
  if (r.s === to) continue;
  r.s = to;
  n++;
  const p = printed[id];
  if (p != null && p !== 'other' && p !== to) ov[id] = `${p}→${to}`;
  else delete ov[id];
}
pack(recs);
const keys = Object.keys(ov).sort((a, b) => Number(a) - Number(b));
fs.writeFileSync(ovFile, '{\n' + keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(ov[k])}`).join(',\n') + '\n}\n');
console.log(`${n} moved`);
