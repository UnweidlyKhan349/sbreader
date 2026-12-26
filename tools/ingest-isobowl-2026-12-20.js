#!/usr/bin/env node
/* Adds the ISOBowl tournaments found new on December 20, 2026 (the owner
   asked for a fresh scrape of isobowl.com):
     MOOSE 2026 MS   isobowl's "MOOSE - MS" (middle school, December 13,
                     2026; 14 rounds of 23 toss-up/bonus pairs, 644
                     questions). Not the bank's MOOSE 2021, a different year.
     ISOBowl Invitational 2026   its HS division's Round Robin 1, the only
                     round isobowl releases so far (48 questions; the RISE
                     division serves the same 48, so they are added once).

   Steps (each run separately):
     node tools/ingest-isobowl-2026-12-20.js prep <dir>
         reads .ingest/raw/isobowl-<slug>.json (tools/ingest/fetch.js, or
         fetched by hand with the same API), converts the records with
         tools/ingest/parse.js (parseIsobowl), applies the mechanical
         clean-ups below and writes <dir>/ready_in_NN.json for the readying
         readers (docs/audit/INGEST-INSTRUCTIONS.md), about 120 records each.
     node tools/ingest-isobowl-2026-12-20.js add <dir>
         reads the readers' <dir>/ready_out_NN.json, and writes the new
         tournaments into data/bank/ and data/meta.json. A record a reader
         flagged is written to data/removed/<slug>.json with the flag as its
         reason instead (the set list still shows it). Then run
         tools/ingest/sources.js, build.js --write-corrections --only <slugs>,
         meta-counts.js, packet-subjects.js and the full audit.

   Mechanical clean-ups: "^(\circ)" (LaTeX left after parseIsobowl) is °,
   spoken readings "[READ AS: …]" are dropped (the readers check the math
   they stood for), and powers of ten read out ("6.022 times 10 to the 23")
   are written 6.022 × 10^23. */
const fs = require('fs');
const path = require('path');
const { parseIsobowl } = require('./ingest/parse.js');
const { RAW } = require('./ingest/lib/common');
const { unpack, pack, formatShard } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const TOURNAMENTS = [
  { slug: 'moose-2026-ms', name: 'MOOSE 2026 MS', iso: 'moose-ms', level: 'ms', date: '2026-12-13' },
  { slug: 'isobowl-invitational-2026', name: 'ISOBowl Invitational 2026', iso: 'isobowl-invitational-tournament', level: 'hs', date: '2026-08-29' },
];
const PER_FILE = 120;

function roundLabel(name, n) {
  const m = String(name || '').match(/^(RR|DE)\s*(\d+)$/i);
  if (!m) return name || `Round ${n}`;
  return (m[1].toUpperCase() === 'RR' ? 'Round Robin ' : 'Double Elimination ') + m[2];
}
function tidy(s) {
  if (s == null) return s;
  return String(s)
    .replace(/\^\(\\circ\)\s*/g, '°')
    .replace(/\s*\[READ AS:[^\]]*\]/gi, '')
    // "6.022 times 10 to the 23" (as tools/spoken-math-keys-2026-12-20.js)
    .replace(/(\d[\d.,]*)\s+(?:times|x|X)\s+(?:ten|10)\s+(?:raised\s+)?to\s+the\s+(?:power\s+of\s+)?(negative\s+|minus\s+|–\s*|-\s*)?(\d+)(?:st|nd|rd|th)?(?:\s+power)?\b/gi, (m, a, neg, e) => `${a} × 10^${neg ? '-' : ''}${e}`)
    .replace(/(\d[\d.,]*)\s+times\s+10\^/gi, '$1 × 10^')
    .replace(/\s+([?,.:;])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function records() {
  const out = [];
  for (const t of TOURNAMENTS) {
    const file = path.join(RAW, `isobowl-${t.iso}.json`);
    if (!fs.existsSync(file)) throw new Error(`${file} is missing: fetch it first`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const byRound = parseIsobowl(data);
    for (const r of data.rounds) {
      const recs = byRound.get(r.roundNumber) || [];
      recs.forEach((x) => {
        const rec = {
          k: `${t.slug}|${r.roundNumber}|${x.qt}|${x.n}`,
          printed: x.s, f: x.f, qt: x.qt, visual: false,
          q: tidy(x.q), a: { ...x.a, t: tidy(x.a.t) },
        };
        if (x.a.ac) rec.a.ac = x.a.ac.map(tidy);
        if (x.a.rj) rec.a.rj = x.a.rj.map(tidy);
        if (x.c) rec.c = Object.fromEntries(Object.entries(x.c).map(([L, v]) => [L, tidy(v)]));
        if (rec.f === 'MC' && rec.a.l && rec.c) rec.a.t = rec.c[rec.a.l];
        out.push({ t, round: r, rec });
      });
    }
  }
  return out;
}

function prep(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const all = records().map((x) => x.rec);
  for (let i = 0; i * PER_FILE < all.length; i++) {
    fs.writeFileSync(path.join(dir, `ready_in_${String(i + 1).padStart(2, '0')}.json`), JSON.stringify(all.slice(i * PER_FILE, (i + 1) * PER_FILE), null, 1));
  }
  console.log(`${all.length} records in ${Math.ceil(all.length / PER_FILE)} files.`);
}

function add(dir) {
  const ready = new Map();
  fs.readdirSync(dir).filter((f) => /^ready_out_\d+\.json$/.test(f)).forEach((f) => {
    for (const x of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) ready.set(x.k, x);
  });
  const all = records();
  const missing = all.filter((x) => !ready.has(x.rec.k));
  if (missing.length) throw new Error(`${missing.length} records have no readied version, e.g. ${missing[0].rec.k}`);
  let next = Math.max(...unpack().map((r) => r.i)) + 1;
  const removedIds = (() => {
    const ids = [];
    for (const f of fs.readdirSync(path.join(ROOT, 'data', 'removed'))) for (const p of JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'removed', f), 'utf8'))) for (const q of p.q) ids.push(q.i);
    return ids;
  })();
  next = Math.max(next, ...removedIds.map((i) => i + 1));
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
  for (const t of TOURNAMENTS) {
    if (meta.tournaments.some((x) => x.slug === t.slug)) throw new Error(`${t.slug} is already in meta.json`);
    const packets = new Map(), removed = new Map();
    for (const { t: tt, round, rec } of all) {
      if (tt !== t) continue;
      const x = ready.get(rec.k);
      const q = { i: next++, s: x.s, f: x.f, qt: rec.qt, n: Number(rec.k.split('|')[3]), q: x.q };
      const a = { t: x.a.t };
      if (x.f === 'MC') { a.l = x.a.l; q.a = a; q.c = x.c; } else {
        if (x.a.ac && x.a.ac.length) a.ac = x.a.ac;
        if (x.a.ax && x.a.ax.length) a.ax = x.a.ax;
        if (x.a.rj && x.a.rj.length) a.rj = x.a.rj;
        q.a = a;
      }
      const key = round.roundNumber;
      const target = x.flag ? removed : packets;
      if (!target.has(key)) target.set(key, { rl: roundLabel(round.name, key), r: key, u: `https://isobowl.com/premier/tournaments/${t.iso}/packets/${key}/print`, q: [] });
      if (x.flag) q.x = x.flag;
      target.get(key).q.push(q);
    }
    const order = (m) => [...m.values()].sort((p, q) => p.r - q.r);
    fs.writeFileSync(path.join(ROOT, 'data', 'bank', t.slug + '.json'), formatShard(order(packets)));
    if (removed.size) fs.writeFileSync(path.join(ROOT, 'data', 'removed', t.slug + '.json'), formatShard(order(removed)));
    meta.tournaments.push({ slug: t.slug, name: t.name, count: 0, level: t.level, date: t.date, kind: 'tournament' });
    console.log(`${t.slug}: ${order(packets).reduce((n, p) => n + p.q.length, 0)} played, ${[...removed.values()].reduce((n, p) => n + p.q.length, 0)} removed.`);
  }
  meta.tournaments.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  fs.writeFileSync(path.join(ROOT, 'data', 'meta.json'), JSON.stringify(meta));
  pack(unpack());   // data/bank/index.json with the new ids
}

const [cmd, dir] = process.argv.slice(2);
if (cmd === 'prep' && dir) prep(dir);
else if (cmd === 'add' && dir) add(dir);
else { console.error('Usage: node tools/ingest-isobowl-2026-12-20.js prep|add <dir>'); process.exit(1); }
