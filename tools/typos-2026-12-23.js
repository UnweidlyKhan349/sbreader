#!/usr/bin/env node
/* Plain spelling slips found while the restored questions were read a second
   time (December 23, 2026), put right wherever they occur: in the bank, in
   the unplayed questions and on the packet pages. Only misspelled words, "ph"
   for pH, "A 10 N" for "An 10 N" and the like; nothing that changes what a
   question asks. Run once: node tools/typos-2026-12-23.js, then
   node tools/meta-counts.js. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
// [misspelling, spelling]; the first letter's case is kept.
const WORDS = [
  ['equillibrium', 'equilibrium'], ['trinitrotolulene', 'trinitrotoluene'], ['fibrcartilage', 'fibrocartilage'],
  ['fimbrae', 'fimbriae'], ['hungtinton', 'huntington'], ['coelocanth', 'coelacanth'], ['fictituous', 'fictitious'],
  ['wineberg', 'weinberg'], ['occer', 'occur'], ['fruisana', 'fusarium'], ['flourine', 'fluorine'],
  ['occuring', 'occurring'], ['isoceles', 'isosceles'], ['seperat(es|ing|ed|e)', 'separat$1'],
  ['recieve(s|d)?', 'receive$1'], ['temperture', 'temperature'], ['phylectic', 'phyletic'],
  ['neiil', 'neil'], ['noble-cas', 'noble-gas'], ['straightline', 'straight line'],
].map(([a, b]) => [new RegExp(`\\b${a}\\b`, 'gi'), b]);
const PHRASES = [
  [/(?<!uncertainty )\bprinciple quantum (number|level)/g, 'principal quantum $1'],
  [/(?<!uncertainty )\bPrinciple quantum (number|level)/g, 'Principal quantum $1'],
  [/\bone of more (collisions|hydrides)/g, 'one or more $1'],
  [/\bloop of conducting of wire/g, 'loop of conducting wire'],
  [/\ball the of following/g, 'all of the following'],
  [/\bpolarizer in oriented/g, 'polarizer is oriented'],
  [/\bAn (10 N|resistor)\b/g, 'A $1'],
  [/\bcomplimentary (DNA|angle|reactions)/g, 'complementary $1'],
  [/\bph (of|is) (?=\d)/g, 'pH $1 '],
  [/\bif the ph is\b/g, 'if the pH is'],
  [/\bexosphere\? it concentrate /g, 'exosphere? it concentrates '],
];
const FIX = {   // one question's own slip, or its lost superscripts and spaces
  31302: [[/(is|=) - (?=sin|x|cos)/g, '$1 -']],   // "is - sin(x)" was shown as "is-sin(x)"
  42066: [[/√mn/g, '√(mn)']],
  105000: [[/^10-(\d)$/g, '10^-$1']],
  117413: [[/^10-(\d\d)$/g, '10^-$1']],
  117446: [[/1x10-\^-7/g, '1 × 10^-7']],
  97618: [[/first, following by the/g, 'first, followed by the']],
  112440: [[/between the black\b/g, 'between the block']],
  120541: [[/^an oblate/g, 'An oblate']],
  121531: [[/\bthe mot solar\b/g, 'the most solar']],
  121650: [[/\bit concentrate\b/g, 'it concentrates']],
};
const cased = (from, to) => (/^[A-Z]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to);
function mend(s, id) {
  for (const [re, to] of WORDS) {
    s = s.replace(re, (m, g) => {
      const w = cased(m, to.replace('$1', typeof g === 'string' ? g : ''));
      return m === m.toUpperCase() ? w.toUpperCase() : w;
    });
  }
  for (const [re, to] of PHRASES.concat(FIX[id] || [])) s = s.replace(re, to);
  return s;
}
// Every string of a question's record but its links and labels.
function deep(v, id) {
  if (typeof v === 'string') return mend(v, id);
  if (Array.isArray(v)) return v.map((x) => deep(x, id));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, id)]));
  return v;
}
const changed = new Set(); const slugs = new Set();

const recs = unpack();
for (const r of recs) {
  for (const k of ['q', 'c', 'a']) {
    if (r[k] == null) continue;
    const to = deep(r[k], r.i);
    if (JSON.stringify(to) !== JSON.stringify(r[k])) {
      if (process.argv.includes('--list')) console.log(r.i, JSON.stringify(r[k]).slice(0, 160));
      r[k] = to; changed.add(r.i); slugs.add(r.ts);
    }
  }
}
pack(recs);

// The other two folders are text files, so only the words change in them.
let other = 0;
for (const dir of ['data/packet-wording', 'data/removed']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    if (!f.endsWith('.json')) continue;
    const file = path.join(ROOT, dir, f);
    const old = fs.readFileSync(file, 'utf8');
    let s = mend(old, 0);
    for (const id of Object.keys(FIX)) {
      s = s.split('\n').map((l) => (l.startsWith(`"${id}"`) ? FIX[id].reduce((t, [re, to]) => t.replace(re, to), l) : l)).join('\n');
    }
    if (s !== old) { JSON.parse(s); fs.writeFileSync(file, s); other++; }
  }
}
console.log(`${changed.size} questions in ${slugs.size} tournaments; ${other} other files`);
console.log([...slugs].sort().join(','));
