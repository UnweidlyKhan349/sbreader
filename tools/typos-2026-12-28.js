#!/usr/bin/env node
/* Two slips the readings and the scans had passed over (the owner, December
   28, 2026), put right wherever they occur: in the bank, in the unplayed
   questions and on the packet pages.
     - "phosphorous" for the element phosphorus, its forms and its compounds
       (phosphorous acid, H3PO3, is spelled right and stays);
     - punctuation doubled or left behind: "sky?.", "reached.; 2)",
       "relative brightness,, using", "following:?".
   Nothing that changes what a question asks. Run once (--list shows each
   change and writes nothing), then node tools/meta-counts.js.
   tools/question-scan.js keeps both from coming back. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const RULES = [
  [/\b(p)hosphorous\b(?!\s+acid)/gi, (m, p) => (m === m.toUpperCase() ? 'PHOSPHORUS' : `${p}hosphorus`)],
  [/\?\.(?!\.)/g, '?'],                                    // "the sky?."
  [/(?<=[a-z]{4})\.\?/g, '?'],                             // "dimensions.?" (not "U.S.?")
  [/\?[;,](?= ?\d\))/g, '?'],                              // "shown?; 2)"
  [/(?<=[a-z\d)])\.;(?= ?\d\))/g, ';'],                    // "is composite.; 2)"
  [/(?<=\p{L})\.\.(?=\s|$)/gu, '.'],                       // "the ganglion cells.."
  [/,\.(?!\.|\d)/g, '.'], [/,,(?=\s)/g, ','], [/,\?/g, '?'],
  [/:\?/g, '?'],
];
const FIX = {   // one question's own
  55294: [[/SiO,,/g, 'SiO2,']],
  114477: [[/is\.\.\?/g, 'is...?']],
  103200: [[/1 [–-] ?1\/3 ?\+ ?1\/5 ?[–-] ?1\/7 ?\+ ?1\/9 ?[–-] ?(?:…\.*|\.{3,}) = pi\/4/g, '1 – 1/3 + 1/5 – 1/7 + 1/9 – ... = pi/4']],
  98505: [[/True or false\?:/g, 'True or false:']],
  108969: [[/sequence\?:/g, 'sequence:']],
  122893: [[/cells\?:/g, 'cells:']],
  75884: [[/\?:/g, '?']], 84260: [[/\?:/g, '?']], 119231: [[/\?:/g, '?']],
};
const mend = (s, id) => (FIX[id] || []).concat(RULES).reduce((t, [re, to]) => t.replace(re, to), s);
function deep(v, id) {
  if (typeof v === 'string') return mend(v, id);
  if (Array.isArray(v)) return v.map((x) => deep(x, id));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, id)]));
  return v;
}
const LIST = process.argv.includes('--list');
const show = (id, from, to) => {
  let i = 0; while (from[i] === to[i]) i++;
  console.log(`${id}\t${from.slice(Math.max(0, i - 40), i + 25)}\t→\t${to.slice(Math.max(0, i - 40), i + 25)}`);
};
const changed = new Set(), slugs = new Set();
const recs = unpack();
for (const r of recs) {
  for (const k of ['q', 'c', 'a']) {
    if (r[k] == null) continue;
    // (the accepts are what a player may type, so an old spelling stays there)
    const to = k === 'a' ? { ...r.a, t: deep(r.a.t, r.i) } : deep(r[k], r.i);
    if (JSON.stringify(to) === JSON.stringify(r[k])) continue;
    if (LIST) show(`${r.i} ${r.ts} ${k}`, JSON.stringify(r[k]), JSON.stringify(to));
    r[k] = to; changed.add(r.i); slugs.add(r.ts);
  }
}
if (!LIST) pack(recs);

// The other two folders are text files, so only the strings change in them.
let other = 0;
for (const dir of ['data/packet-wording', 'data/removed']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    if (!f.endsWith('.json')) continue;
    const file = path.join(ROOT, dir, f);
    const old = fs.readFileSync(file, 'utf8');
    const s = old.split('\n').map((l) => {
      const id = +(l.match(/^\s*"(\d+)"/) || l.match(/"i":(\d+)/) || [])[1];
      const to = l.replace(/"(?:[^"\\]|\\.)*"/g, (str) => (/^"(?:https?:|images\/)/.test(str) ? str : `"${mend(str.slice(1, -1), id)}"`));
      if (LIST && to !== l) show(`${dir}/${f} ${id}`, l, to);
      return to;
    }).join('\n');
    if (s !== old) { JSON.parse(s); if (!LIST) fs.writeFileSync(file, s); other++; }
  }
}
console.log(`${changed.size} questions in ${slugs.size} tournaments; ${other} other files`);
console.log([...slugs].sort().join(','));
