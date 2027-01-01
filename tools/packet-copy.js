#!/usr/bin/env node
/* An exact copy of every question's text in its packet: subject line, text,
   choices, answer line, writers' tags and notes, with nothing taken out or
   put right (the owner's request, December 31, 2026). It is a record to
   check against, apart from the bank and from the set and packet pages.

     node tools/packet-copy.js <folder> [slug ...]

   Needs the downloaded packets (tools/ingest/README.md). Each packet file is
   cut at the start of each question, so nothing between two questions is
   lost. isobowl's and scibowldb's questions are their own records, field by
   field. Writes <folder>/<slug>.jsonl, one question a line:
   { i: id, u: link, file: name in a shared folder, text } or
   { i, u, fields }, and { i, u, none: why } where it wasn't found. */
const fs = require('fs');
const path = require('path');
const { RAW, sourceKind, readJson } = require('./ingest/lib/common');
const { parsedFor, match } = require('./ingest/build');
const { locate, textsOf } = require('./packet-find');

const ROOT = path.join(__dirname, '..');
const [out, ...only] = process.argv.slice(2);
if (!out) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(20)); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const load = (d, s) => { const f = path.join(ROOT, 'data', d, s + '.json'); return fs.existsSync(f) ? readJson(f) : null; };

// The site's own records behind parsed ones, in the same order.
let sbdb = null;
function records(u) {
  if (sourceKind(u) === 'isobowl') {
    const slug = u.match(/tournaments\/([^/?#]+)/)[1], n = +u.match(/\/packets\/(\d+)\/print/)[1];
    const f = path.join(RAW, `isobowl-${slug}.json`);
    const r = fs.existsSync(f) && (readJson(f).rounds || []).find((x) => x.roundNumber === n);
    return r ? r.questions : [];
  }
  if (!sbdb) { sbdb = new Map(); for (const x of readJson(path.join(RAW, 'scibowldb.json')).questions) sbdb.set(String(x.id), x); }
  const [qt, id] = u.replace('https://scibowldb.com/', '').split('/');
  const x = sbdb.get(id);
  if (!x) return [];
  return [Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(qt === 'tossup' ? 'bonus_' : 'tossup_')))];
}

// Where the question's own heading starts, going back from its text.
const HEADING = /(?:^|\n)[ \t\f]*((?:[^\n]{0,30}\b)?(?:TOSS[- ]?UPS?|BONUS)\b|\(?\d{1,3}[).:]|#?\d{1,3}\b[^\n]{0,40}(?:SHORT|MULTIPLE)|[^\n]{0,60}(?:SHORT[ -]ANSWER|MULTIPLE[ -]CHOICE))/gi;
function headingStart(t, at, floor) {
  const from = Math.max(floor, at - 260);
  let before = t.slice(from, at);
  // not past the answer of the question before
  const cut = Math.max(...[...before.matchAll(/ANSWER\s*[:)]/gi)].map((m) => m.index), -1);
  let base = from;
  if (cut >= 0) { const nl = before.indexOf('\n', cut); if (nl < 0) return at; base += nl; before = before.slice(nl); }
  const hits = [...before.matchAll(HEADING)];
  if (!hits.length) return at;
  let k = hits.length - 1;
  // "TOSS-UP" on the line above "1) BIOLOGY Short Answer ..."
  while (k > 0 && /^\s*[^\n]{0,30}\b(?:TOSS[- ]?UPS?|BONUS)\b[^\n]{0,12}\s*$/i.test(before.slice(hits[k - 1].index, hits[k].index))) k--;
  return base + hits[k].index + (/^\n/.test(hits[k][0]) ? 1 : 0);
}

const total = { text: 0, fields: 0, none: 0 };
for (const slug of only.length ? only : readJson(path.join(ROOT, 'data', 'meta.json')).tournaments.map((t) => t.slug)) {
  const words = load('packet-wording', slug) || {};
  const byLink = new Map();
  for (const d of ['bank', 'removed']) for (const p of load(d, slug) || []) {
    if (!byLink.has(p.u)) byLink.set(p.u, []);
    byLink.get(p.u).push(...p.q);
  }
  const lines = [];
  for (const [u, qs] of byLink) {
    const kind = sourceKind(u);
    const parsed = parsedFor(u);
    const hit = match(qs, parsed);
    if (kind === 'isobowl' || kind === 'scibowldb') {
      const recs = records(u);
      qs.forEach((q, k) => {
        const x = recs[hit[k] >= 0 ? hit[k] : kind === 'scibowldb' ? 0 : -1];
        if (x) { total.fields++; lines.push({ i: q.i, u, fields: x }); } else { total.none++; lines.push({ i: q.i, u, none: 'not on the site' }); }
      });
      continue;
    }
    const files = textsOf(u);
    // a list of questions (scibowl.com's): each entry whole, without its
    // submitters' names and email addresses
    if (files.length === 1 && /^\s*\[\s*\{/.test(files[0].t)) {
      let list = null;
      try { list = JSON.parse(files[0].t); } catch (e) { /* not a list after all */ }
      if (list) {
        const flat = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const words1 = (x) => new Set(String(x || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []);
        const byText = new Map();
        const said = list.map((x) => words1([x.question, x.answer, x.W, x.X, x.Y, x.Z].join(' ')));
        list.forEach((x, k) => { const f = flat(x.question); if (!byText.has(f)) byText.set(f, k); });
        qs.forEach((q, k) => {
          let n = hit[k] >= 0 ? hit[k] : -1;
          const e = words[q.i] || {};
          if (n < 0 && byText.has(flat(e.q || q.q))) n = byText.get(flat(e.q || q.q));
          if (n < 0) {
            const mine = words1([e.q || q.q, q.a.t, ...Object.values(q.c || {})].join(' '));
            let top = 0;
            said.forEach((w, j) => { let c = 0; for (const x of mine) if (w.has(x)) c++; const r = c / Math.max(mine.size, w.size, 1); if (r > top) { top = r; n = j; } });
            if (top < 0.6) n = -1;
          }
          if (n < 0) { total.none++; lines.push({ i: q.i, u, none: 'not found in the file' }); return; }
          const { author, uploader, ...x } = list[n];
          total.fields++; lines.push({ i: q.i, u, fields: x });
        });
        continue;
      }
    }
    if (!files.some((f) => f.sk.length > 200)) { qs.forEach((q) => { total.none++; lines.push({ i: q.i, u, none: 'no text in the file' }); }); continue; }
    const at = [];
    qs.forEach((q, k) => {
      const e = words[q.i] || {};
      const x = locate(q, u, e.q || q.q) || locate(q, u, q.q) || (hit[k] >= 0 && parsed[hit[k]].raw && locate(q, u, parsed[hit[k]].raw.q));
      if (x) at.push({ q, tx: x.tx, at: x.at }); else { total.none++; lines.push({ i: q.i, u, none: 'not found in the file' }); }
    });
    // every question the parser saw ends the one before it, ours or not
    for (const tx of files) {
      const mine = at.filter((x) => x.tx === tx).sort((a, b) => a.at - b.at);
      let floor = 0;
      mine.forEach((x) => { x.from = headingStart(tx.t, x.at, floor); floor = x.at; });
      mine.forEach((x, k) => {
        const next = mine.slice(k + 1).find((y) => y.from > x.at);
        const text = tx.t.slice(x.from, next ? next.from : tx.t.length).trim();
        total.text++;
        lines.push({ i: x.q.i, u, ...(tx.name ? { file: tx.name } : {}), text });
      });
    }
  }
  lines.sort((a, b) => a.i - b.i);
  fs.writeFileSync(path.join(out, slug + '.jsonl'), lines.map((x) => JSON.stringify(x)).join('\n') + '\n');
}
console.log(total);
