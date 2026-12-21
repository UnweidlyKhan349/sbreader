#!/usr/bin/env node
/* The packet's wording for questions whose words the bank changed, for the
   set and packet pages (December 21, 2026: the owner's rule is that those
   pages always show the packet's wording, while Play, Multiplayer and the
   Database show the bank's).

     node tools/packet-wording.js record <commit>   record what <commit> changed
     node tools/packet-wording.js record --uncommitted
                                                    record what the working copy changed
     node tools/packet-wording.js --check           exit 1 if an entry is stale

   `record` reads the bank (data/bank/ and data/removed/) as it was just
   before <commit> and as it was after it. For every question whose text,
   choices, key or shown accepts the commit changed, the wording from before
   is written to data/packet-wording/<slug>.json, for the fields that still
   differ from the bank now. An entry already there is kept (the earliest
   wording is the packet's), so recording a later change to the same
   question adds only the fields it touched. Run it on the commit that made
   the change, once it's committed; then node tools/meta-counts.js, which
   stamps each file in data/meta.json (`pw`). With --uncommitted it
   compares the last commit with the working copy instead
   (tools/keycheck.js apply runs it so).

   Each file is { "<id>": { "q": text, "c": { W, X, Y, Z }, "l": key letter,
   "t": key, "ac": [shown accepts], "rj": [rejects] } }, each field only when
   it differs. A multiple-choice key is shown as its letter's choice, so an
   entry with "l" needs no "t". */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'packet-wording');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).toString();
const same = (x, y) => JSON.stringify(x == null ? null : x) === JSON.stringify(y == null ? null : y);

// Every question (played or removed) at a revision, or now: id -> { slug, rec }.
function questionsAt(rev) {
  const out = new Map();
  for (const dir of ['data/bank', 'data/removed']) {
    const names = rev
      ? git('ls-tree', '--name-only', rev, dir + '/').split('\n').filter(Boolean).map((f) => path.basename(f))
      : (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)) : []);
    for (const f of names) {
      if (!f.endsWith('.json') || f === 'aliases.json' || f === 'index.json') continue;
      const text = rev ? git('show', `${rev}:${dir}/${f}`) : fs.readFileSync(path.join(ROOT, dir, f), 'utf8');
      const packets = JSON.parse(text);
      if (!Array.isArray(packets)) continue;
      for (const p of packets) for (const q of p.q || []) out.set(q.i, { slug: f.replace(/\.json$/, ''), rec: q });
    }
  }
  return out;
}
// The fields the set pages show.
const shown = (r) => ({ q: r.q, c: r.c || null, l: (r.a && r.a.l) || null, t: r.a && r.a.t, ac: (r.a && r.a.ac) || [], rj: (r.a && r.a.rj) || [] });

function readAll() {
  const all = new Map();
  if (!fs.existsSync(OUT)) return all;
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json')) all.set(f.replace(/\.json$/, ''), JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
  return all;
}
function writeAll(all) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [slug, entries] of all) {
    const ids = Object.keys(entries).sort((a, b) => a - b);
    const file = path.join(OUT, slug + '.json');
    if (!ids.length) { if (fs.existsSync(file)) fs.unlinkSync(file); continue; }
    fs.writeFileSync(file, '{\n' + ids.map((id) => `${JSON.stringify(id)}:${JSON.stringify(entries[id])}`).join(',\n') + '\n}\n');
  }
}

function record(commit) {
  if (!commit) throw new Error('usage: node tools/packet-wording.js record <commit>');
  const before = questionsAt(commit === '--uncommitted' ? 'HEAD' : commit + '^');
  const now = questionsAt(null);
  const after = commit === '--uncommitted' ? now : questionsAt(commit);
  const all = readAll();
  let n = 0;
  for (const [id, b] of before) {
    const a = after.get(id), cur = now.get(id);
    if (!a || !cur) continue;
    const was = shown(b.rec), then = shown(a.rec), is = shown(cur.rec);
    const entry = {};
    for (const k of Object.keys(was)) if (!same(was[k], then[k]) && !same(was[k], is[k])) entry[k] = was[k];
    if (!Object.keys(entry).length) continue;
    if (!all.has(cur.slug)) all.set(cur.slug, {});
    const have = all.get(cur.slug)[id] || {};
    all.get(cur.slug)[id] = { ...entry, ...have };
    n++;
  }
  writeAll(all);
  console.log(`${n} questions recorded from ${commit}`);
}

// Each entry names a question that exists, and each field still differs
// from the bank (a field the bank has gone back to is stale).
function check() {
  const now = questionsAt(null);
  const bad = [];
  for (const [slug, entries] of readAll()) {
    for (const [id, e] of Object.entries(entries)) {
      const cur = now.get(Number(id));
      if (!cur) { bad.push(`${slug} ${id}: no such question`); continue; }
      if (cur.slug !== slug) bad.push(`${slug} ${id}: the question is in ${cur.slug}`);
      const is = shown(cur.rec);
      if (e.l && !(is.c && is.c[e.l])) bad.push(`${slug} ${id}: l names no choice`);
      for (const k of Object.keys(e)) if (same(e[k], is[k])) bad.push(`${slug} ${id}: ${k} is the same as the bank's`);
    }
  }
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log('data/packet-wording/ is consistent with the bank.');
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'record') record(arg);
else if (cmd === '--check') check();
else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(3)); process.exit(1); }
