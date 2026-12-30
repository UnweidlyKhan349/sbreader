#!/usr/bin/env node
/* Adds the rounds isobowl.com has released since the last time, and only
   those (December 30, 2026). isobowl unseals a tournament round by round:
   the Invitational's Round Robins opened on December 30, its Double
   Eliminations later. TOURNAMENTS below says which of its tournaments are
   which of the bank's; a new one is made if the bank lacks it.

     node tools/ingest-isobowl-rounds.js fetch
         downloads each tournament again to .ingest/raw/isobowl-<iso>.json
         and says which rounds are served, sealed and already in the bank
     node tools/ingest-isobowl-rounds.js prep <dir>
         writes the new rounds' records to <dir>/ready_in_NN.json for the
         readying readers (docs/audit/INGEST-INSTRUCTIONS.md)
     node tools/ingest-isobowl-rounds.js add <dir>
         puts the readers' <dir>/ready_out_NN.json in data/bank/ and
         data/meta.json; a record they flagged goes to data/removed/ with the
         flag as its reason, and a picture ("im": [{"f": file in <dir>, "w",
         "h"}]) is copied to data/img/<slug>/. Then: tools/ingest/sources.js, build.js
         --write-corrections --only <slugs>, meta-counts.js, packet-wording.js
         merge, packet-subjects.js and the full audit (docs/audit/HANDOFF.md,
         New ingestions).

   The HS and RISE divisions of the Invitational play the same questions, so
   only HS is listed. Look at a tournament's rounds already in the bank with
   tools/isobowl-compare.js <iso>: organisers edit them later. */
const fs = require('fs');
const path = require('path');
const { parseIsobowl } = require('./ingest/parse.js');
const { RAW } = require('./ingest/lib/common');
const { unpack, pack, formatShard } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const TOURNAMENTS = [
  { slug: 'isobowl-invitational-2026', name: 'ISOBowl Invitational 2026', iso: 'isobowl-invitational-tournament', level: 'hs', date: '2026-08-29' },
  { slug: 'isobowl-invitational-2026-ms', name: 'ISOBowl Invitational 2026 MS', iso: 'isobowl-invitational-tournament-ms-division', level: 'ms', date: '2026-08-29' },
];
const PER_FILE = 100;
const API = 'https://isobowl.com/api/tournaments';

// The rounds the bank (or data/removed/) already has.
function haveRounds(slug) {
  const have = new Set();
  for (const d of ['bank', 'removed']) {
    const f = path.join(ROOT, 'data', d, slug + '.json');
    if (fs.existsSync(f)) for (const p of JSON.parse(fs.readFileSync(f, 'utf8'))) have.add(p.r);
  }
  return have;
}
async function fetchAll() {
  const json = async (u) => { const x = await fetch(u); if (!x.ok) throw new Error(`HTTP ${x.status}`); return x.json(); };
  const list = (await json(API)).tournaments;
  for (const t of TOURNAMENTS) {
    const it = list.find((x) => x.slug === t.iso);
    const { rounds } = await json(`${API}/${it._id}/rounds`);
    const out = { tournament: it, rounds: [] }, have = haveRounds(t.slug);
    for (const r of rounds) {
      try { out.rounds.push({ ...r, questions: (await json(`${API}/${it._id}/rounds/${r.roundNumber}/questions`)).questions }); } catch (e) { out.rounds.push({ ...r, error: e.message }); }
    }
    fs.mkdirSync(RAW, { recursive: true });
    fs.writeFileSync(path.join(RAW, `isobowl-${t.iso}.json`), JSON.stringify(out));
    console.log(`${t.name}: ${out.rounds.map((r) => `${r.name} ${r.questions ? `${r.questions.length}${have.has(r.roundNumber) ? ' (in the bank)' : ' NEW'}` : r.error}`).join(', ')}`);
  }
}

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
    const have = haveRounds(t.slug);
    for (const r of data.rounds) {
      if (have.has(r.roundNumber)) continue;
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
        // Math as isobowl stores it, for the reader: a fraction with an
        // exponent in it doesn't come through ("\\frac{4^{19}-1}{19}").
        const src = r.questions.find((y) => y.questionNumber === x.n && (y.questionType === 'bonus' ? 'bonus' : 'tossup') === x.qt);
        const tex = src && [src.questionText, src.possibleChoices, src.answerText, src.choiceW, src.choiceX, src.choiceY, src.choiceZ, src.accept].filter(Boolean).map(String);
        if (tex && tex.some((y) => /\$\$|\\/.test(y))) rec.latex = tex;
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
    const old = (d) => { const f = path.join(ROOT, 'data', d, t.slug + '.json'); return new Map(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).map((p) => [p.r, p]) : []); };
    const packets = old('bank'), removed = old('removed');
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
      // Its picture: { f: file in <dir>, w, h }, prepared by hand from the
      // organisers' slides (isobowl.com serves no pictures).
      if (x.im) {
        fs.mkdirSync(path.join(ROOT, 'data', 'img', t.slug), { recursive: true });
        q.im = x.im.map((p, n) => {
          const f = `${t.slug}/${q.i}${n ? '-' + (n + 1) : ''}${path.extname(p.f)}`;
          fs.copyFileSync(path.join(dir, p.f), path.join(ROOT, 'data', 'img', f));
          return { f, w: p.w, h: p.h };
        });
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
    if (!meta.tournaments.some((x) => x.slug === t.slug)) meta.tournaments.push({ slug: t.slug, name: t.name, count: 0, level: t.level, date: t.date, kind: 'tournament' });
    console.log(`${t.slug}: ${order(packets).reduce((n, p) => n + p.q.length, 0)} played, ${[...removed.values()].reduce((n, p) => n + p.q.length, 0)} removed.`);
  }
  meta.tournaments.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  fs.writeFileSync(path.join(ROOT, 'data', 'meta.json'), JSON.stringify(meta));
  pack(unpack());   // data/bank/index.json with the new ids
}

const [cmd, dir] = process.argv.slice(2);
if (cmd === 'fetch') fetchAll();
else if (cmd === 'prep' && dir) prep(dir);
else if (cmd === 'add' && dir) add(dir);
else { console.error('Usage: node tools/ingest-isobowl-rounds.js fetch | prep <dir> | add <dir>'); process.exit(1); }
