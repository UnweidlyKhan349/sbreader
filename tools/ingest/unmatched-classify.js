#!/usr/bin/env node
/* Second step after tools/ingest/unmatched.js --json <file>: for each source
   question the tournament doesn't store, looks for the same question
   anywhere else in the bank or data/removed (60% of its words in common, or
   nearly all of a stored question's words in it), and writes the file back
   with `elsewhere: {i, ts, played}` where one is found.

     node tools/ingest/unmatched-classify.js <unmatched.json> */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const file = process.argv[2];
const report = JSON.parse(fs.readFileSync(file, 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
const words = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 2));
const all = [];
for (const t of meta.tournaments) {
  for (const [dir, played] of [['bank', true], ['removed', false]]) {
    const f = path.join(ROOT, 'data', dir, t.slug + '.json');
    if (!fs.existsSync(f)) continue;
    JSON.parse(fs.readFileSync(f, 'utf8')).forEach((p) => p.q.forEach((q) => all.push({ i: q.i, ts: t.slug, played, w: words(q.q) })));
  }
}
// word -> stored questions holding it, to look only at questions sharing a rare word
const index = new Map();
all.forEach((q, k) => q.w.forEach((w) => { if (!index.has(w)) index.set(w, []); index.get(w).push(k); }));
function find(text) {
  const w = words(text);
  if (w.size < 3) return null;
  const rare = [...w].sort((a, b) => (index.get(a) || []).length - (index.get(b) || []).length).slice(0, 3);
  const cand = new Set();
  rare.forEach((x) => (index.get(x) || []).forEach((k) => cand.add(k)));
  let best = null, score = 0;
  for (const k of cand) {
    const h = all[k];
    let n = 0;
    h.w.forEach((x) => { if (w.has(x)) n++; });
    const s = Math.max(n / Math.max(w.size, h.w.size), h.w.size >= 4 && n / h.w.size >= 0.85 ? 0.85 : 0);
    if (s > score) { score = s; best = h; }
  }
  return score >= 0.6 ? best : null;
}
let found = 0, total = 0;
for (const t of report) for (const q of t.questions) {
  total++;
  const h = find(q.q);
  if (h) { found++; q.elsewhere = { i: h.i, ts: h.ts, played: h.played }; }
}
fs.writeFileSync(file, JSON.stringify(report, null, 1));
console.log(`${found} of ${total} are stored in another set (or under other words in this one); ${total - found} are nowhere in the bank.`);
