#!/usr/bin/env node
/* One-off (December 20, 2026): writes the math that question texts and
   multiple-choice choices still read aloud ("x squared", "the square root of
   the quantity 9 minus x squared", "log base 3 of", "the integral from 0 to
   infinity of …") in notation, as the owner asked ("it's usually better to
   replace math out loud with math in notation").
   A loose search picked 1,612 questions; six readers rewrote the spoken math
   in those that had any, leaving everything else as printed and leaving an
   expression in words where its grouping is ambiguous; a second reader read
   every change and corrected 15. The result is the table in
   tools/spoken-math-questions-2026-12-20.json ({ id: { q?, c? } }), which this
   applies. A multiple-choice key's text follows its choice. Idempotent.
     node tools/spoken-math-questions-2026-12-20.js
   Then: node tools/ingest/build.js --write-corrections --only <the slugs it prints>. */
const fs = require('fs');
const path = require('path');
const { unpack, pack } = require('./bank.js');
const table = JSON.parse(fs.readFileSync(path.join(__dirname, 'spoken-math-questions-2026-12-20.json'), 'utf8'));
const recs = unpack();
const slugs = new Set();
let n = 0;
for (const r of recs) {
  const t = table[r.i];
  if (!t) continue;
  let changed = false;
  if (t.q && t.q !== r.q) { r.q = t.q; changed = true; }
  if (t.c && r.c && JSON.stringify(t.c) !== JSON.stringify(r.c)) {
    r.c = t.c; changed = true;
    if (r.a.l && r.c[r.a.l] !== undefined) r.a.t = r.c[r.a.l];
  }
  if (changed) { n++; slugs.add(r.ts); }
}
pack(recs);
console.log(`${n} questions changed in ${slugs.size} tournaments: ${[...slugs].sort().join(',')}`);
