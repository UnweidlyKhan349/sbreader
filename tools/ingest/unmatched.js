#!/usr/bin/env node
/* Lists the questions the source packets have that the bank has nowhere:
   neither as a played question (data/bank/) nor as one that isn't played
   (data/removed/). Run after fetch.js and extract.js.

     node tools/ingest/unmatched.js [--only <slug>[,<slug>]] [--json out.json]

   Each tournament's source files are parsed (build.js parsedFor) and each
   parsed question, once, is looked for among all the tournament's bank and
   removed questions: the same text, 60% of its words in common (with or without
   the choices), or nearly every word of a stored question in it. What is
   left over is printed per tournament, with the file. The parser isn't
   perfect, so a leftover can be a header or a question read twice; each one
   has to be read before it goes in. */
const fs = require('fs');
const path = require('path');
const { ROOT, SOURCES, readJson } = require('./lib/common');
const { parsedFor } = require('./build');

const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const meta = readJson(path.join(ROOT, 'data', 'meta.json'));
const sources = readJson(SOURCES).tournaments.filter((t) => !only || only.has(t.slug));

function questionsOf(file) {
  if (!fs.existsSync(file)) return [];
  const out = [];
  readJson(file).forEach((p) => p.q.forEach((q) => out.push({ ...q, u: p.u })));
  return out;
}

// Words of a question, for "does the bank have this one?" (as build.js's similarity).
const words = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 2));
function similarity(x, y) {
  if (!x.size || !y.size) return 0;
  let n = 0;
  x.forEach((w) => { if (y.has(w)) n++; });
  return n / Math.max(x.size, y.size);
}
// Nearly all of a stored question's words are in the parsed text (which may
// carry its choices, a pronunciation or a note besides).
function covers(stored, parsed) {
  if (stored.size < 4) return false;
  let n = 0;
  stored.forEach((w) => { if (parsed.has(w)) n++; });
  return n / stored.size >= 0.85;
}
const keyOf = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const report = [];
let total = 0;
for (const t of sources) {
  if (!meta.tournaments.some((x) => x.slug === t.slug)) continue;
  // Everything the bank keeps for this tournament, played or not (a question
  // restored from the history may link to an older copy of its packet, so
  // the match is over the whole tournament, not file by file).
  const have = questionsOf(path.join(ROOT, 'data', 'bank', t.slug + '.json'))
    .concat(questionsOf(path.join(ROOT, 'data', 'removed', t.slug + '.json')));
  const haveKeys = new Set(have.map((q) => keyOf(q.q)));
  // (with its choices: a packet's parsed text can run the choices into the question)
  const haveWords = have.map((q) => ({ w: words(q.q), wc: words(q.q + ' ' + Object.values(q.c || {}).join(' ')) }));
  // Every parsed question of the tournament's source files, once (a Drive
  // folder link holds the same files its packets link to one by one).
  const seen = new Set();
  const left = [];
  for (const u of new Set(t.packets.map((p) => String(p.u || '').split('#')[0]))) {
    for (const p of parsedFor(u)) {
      const k = keyOf(p.q);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      if (haveKeys.has(k)) continue;
      const w = words(p.q);
      if (haveWords.some((h) => similarity(w, h.w) >= 0.6 || covers(h.w, w) || similarity(w, h.wc) >= 0.6)) continue;
      left.push({ u, qt: p.qt, n: p.n, s: p.s, f: p.f, q: p.q, a: p.a && p.a.t, l: p.a && p.a.l, c: p.c });
    }
  }
  if (left.length) {
    total += left.length;
    report.push({ slug: t.slug, count: left.length, questions: left });
    console.log(`${t.slug.padEnd(40)} ${left.length}`);
  }
}
console.log(`${total} parsed source questions match nothing in data/bank or data/removed.`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));
