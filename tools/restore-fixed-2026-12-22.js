#!/usr/bin/env node
/* Puts back into play the questions left out as wrong, unreadable or
   missing a figure that a good fix makes sound (December 22, 2026: the owner
   asked, "for every question you removed for being wrong, see if there's a
   good fix you can make to bring it back"). See docs/data-history.md. Run
   once:

     node tools/restore-fixed-2026-12-22.js

   and for the second batch, the questions left out as dated, "not science"
   or a repeat, read later the same day:

     node tools/restore-fixed-2026-12-22.js restore-dated-2026-12-22.json

   and for the ones still out after that, each read again beside its packet on
   December 23, 2026:

     node tools/restore-fixed-2026-12-22.js restore-again-2026-12-23.json

   tools/restore-fixed-2026-12-22.json holds what changes:
     restore  id -> the fields that differ from the removed record (`q` the
              question, `c` the choices, `a` the whole answer, `s` the
              subject, `im` its picture)
     add      questions the packets print that were never in the bank
     copies   id -> [the kept question's id, the reason]: practice-set
              questions that are word for word a question already played
     reasons  id -> the fields put right on a question that stays out

   The set and packet pages go on showing the packet's own words: whatever
   the fix changes is kept in data/packet-wording/. Afterwards:
   `node tools/ingest/build.js --write-corrections --only <slugs>`,
   `node tools/packet-subjects.js`, `node tools/meta-counts.js`. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { unpack, pack } = require('./bank.js');
const wording = require('./packet-wording.js');

const ROOT = path.join(__dirname, '..');
const REMOVED = path.join(ROOT, 'data', 'removed');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const { restore, add, copies, reasons } = readJson(path.join(__dirname, process.argv[2] || 'restore-fixed-2026-12-22.json'));
const meta = readJson(path.join(ROOT, 'data', 'meta.json'));
const nameOf = new Map(meta.tournaments.map((t) => [t.slug, t.name]));

const put = (rec, fix) => {
  for (const [k, v] of Object.entries(fix)) if (v == null) delete rec[k]; else rec[k] = v;
  return rec;
};

// Take the restored questions out of data/removed/, as flat records.
const back = [];
const before = new Map();
const rewritten = [];
for (const f of fs.readdirSync(REMOVED).filter((x) => x.endsWith('.json'))) {
  const slug = f.slice(0, -5);
  const packets = readJson(path.join(REMOVED, f));
  let changed = false;
  for (const p of packets) {
    p.q = p.q.filter((q) => {
      if (copies[q.i]) { q.x = copies[q.i][1]; changed = true; }
      if (reasons[q.i]) { put(q, reasons[q.i]); changed = true; }
      if (!restore[q.i]) return true;
      const { x, ...rest } = q; // eslint-disable-line no-unused-vars
      before.set(q.i, { ...rest });
      const rec = put({ i: q.i, t: nameOf.get(slug), ts: slug, rl: p.rl, r: p.r, u: p.u, ...rest }, restore[q.i]);
      rec.f = rec.c ? 'MC' : 'SA';
      back.push(rec);
      changed = true;
      return false;
    });
  }
  if (!changed) continue;
  // Written as JSON first, then laid out again by tools/removed-restore.py's
  // writer (one question a line), so the files keep one layout.
  fs.writeFileSync(path.join(REMOVED, f), JSON.stringify(packets.filter((p) => p.q.length)));
  rewritten.push(slug);
}
// Put each beside its packet neighbours: before the first question of the
// same packet numbered after it, else after the packet's last question,
// else after the tournament's last question.
const recs = unpack();
const ids = new Set(recs.map((r) => r.i));
const missing = Object.keys(restore).filter((id) => !before.has(+id) && !ids.has(+id));
if (missing.length) throw new Error('in neither the bank nor data/removed: ' + missing.join(', '));
const fresh = add.filter((r) => !ids.has(r.i));
const samePacket = (a, b) => a.ts === b.ts && a.rl === b.rl && a.r === b.r && a.u === b.u;
for (const rec of [...back, ...fresh]) {
  if (ids.has(rec.i)) throw new Error(`id ${rec.i} is already in the bank`);
  ids.add(rec.i);
  const last = (hit) => { for (let k = recs.length - 1; k >= 0; k--) if (hit(recs[k])) return k + 1; return -1; };
  let at = rec.n ? recs.findIndex((r) => samePacket(r, rec) && r.qt === rec.qt && r.n > rec.n) : -1;
  if (at < 0) at = last((r) => samePacket(r, rec));
  if (at < 0) at = last((r) => r.ts === rec.ts);
  if (at < 0) throw new Error(`no ${rec.ts} in the bank`);
  recs.splice(at, 0, rec);
}
pack(recs);
if (rewritten.length) {
  const py = 'import importlib.util, sys\n'
    + 'spec = importlib.util.spec_from_file_location("rr", sys.argv[1]); rr = importlib.util.module_from_spec(spec); spec.loader.exec_module(rr)\n'
    + 'for ts in sys.argv[2:]: rr.write_removed(ts, rr.read_removed(ts))\n';
  execFileSync('python3', ['-c', py, path.join(__dirname, 'removed-restore.py'), ...rewritten], { cwd: ROOT, stdio: 'inherit' });
}

// The packet's own words, wherever the fix changed them.
const all = wording.readAll();
for (const rec of back) {
  const was = wording.shown(before.get(rec.i)), is = wording.shown(rec);
  if (!all.has(rec.ts)) all.set(rec.ts, {});
  const have = all.get(rec.ts)[rec.i] || {};
  const entry = {};
  for (const k of Object.keys(was)) if (JSON.stringify(was[k]) !== JSON.stringify(is[k])) entry[k] = was[k];
  // choices that ran into the question are set out as choices on the page too
  // (where the packet gives none at all, c stays null and the page shows none)
  if (rec.c && !before.get(rec.i).c) {
    delete entry.l;
    if (Object.values(rec.c).every((x) => was.q.includes(x))) { delete entry.q; delete entry.c; delete have.q; }
  }
  if (have.al != null) for (const k of ['l', 't', 'ac', 'rj']) delete entry[k];
  const now = { ...entry, ...have };
  for (const k of Object.keys(now)) if (JSON.stringify(now[k]) === JSON.stringify(is[k])) delete now[k];
  if (Object.keys(now).length) all.get(rec.ts)[rec.i] = now; else delete all.get(rec.ts)[rec.i];
}
// These held another tournament's question of the same shape, not the
// packet's; the bank has the packet's own words now.
for (const id of [123276, 123494, 123497, 123515, 123516, 123533, 124930, 124932]) for (const e of all.values()) delete e[id];
wording.writeAll(all);

// The subject each packet prints (data/source-subjects.json), as the bank
// already reads the same printed label elsewhere, and the ids an audit has read.
const labels = {};
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'packet-subjects'))) Object.assign(labels, readJson(path.join(ROOT, 'data', 'packet-subjects', f)));
const srcFile = path.join(ROOT, 'data', 'source-subjects.json');
const src = readJson(srcFile);
const votes = {};
for (const [id, label] of Object.entries(labels)) {
  const s = src[id];
  if (s) { votes[label] = votes[label] || {}; votes[label][s] = (votes[label][s] || 0) + 1; }
}
const ovFile = path.join(ROOT, 'data', 'subject-overrides.json');
const ov = readJson(ovFile);
for (const rec of [...back, ...fresh]) {
  const v = votes[labels[rec.i]];
  const s = v ? Object.entries(v).sort((a, b) => b[1] - a[1])[0][0] : null;
  src[rec.i] = s;
  if (s && s !== 'other' && s !== rec.s) ov[rec.i] = `${s}→${rec.s}`;
}
const lines = (o) => '{\n' + Object.entries(o).map(([k, x]) => `"${k}":${JSON.stringify(x)}`).join(',\n') + '\n}\n';
fs.writeFileSync(srcFile, lines(src));
fs.writeFileSync(ovFile, lines(ov));
const checkedFile = path.join(ROOT, 'docs', 'audit', 'checked-ids.txt');
const checked = new Set(fs.readFileSync(checkedFile, 'utf8').split('\n').filter(Boolean).map(Number));
for (const rec of [...back, ...fresh]) checked.add(rec.i);
fs.writeFileSync(checkedFile, [...checked].sort((a, b) => a - b).join('\n') + '\n');

const pairs = Object.entries(copies).map(([id, [kept]]) => `${id}=${kept}`);
console.log(execFileSync('python3', [path.join(__dirname, 'keycheck_sync.py'), ...pairs], { cwd: ROOT, encoding: 'utf8' }).trim());
console.log(`Restored ${back.length} questions, added ${fresh.length}.`);
