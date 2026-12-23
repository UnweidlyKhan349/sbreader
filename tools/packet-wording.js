#!/usr/bin/env node
/* The packet's own text of each question, for the set and packet pages (the
   owner's rule: those pages show the packet's text, "question, subject,
   answer, everything", with only obvious typos, formatting and missing
   symbols put right). Play, Multiplayer and the Database show the bank's.

     node tools/packet-wording.js merge <report.json> [--only slug,slug] [--from <commit>]
                                                    write what the packets print
     node tools/packet-wording.js record <commit>   record what <commit> changed
     node tools/packet-wording.js record --uncommitted
                                                    record what the working copy changed
     node tools/packet-wording.js --check           exit 1 if an entry is stale

   `merge` (December 22, 2026; run it for each new tournament, with
   .ingest/ in place) reads every question's packet, played or not, and
   writes data/packet-wording/<slug>.json. See packet-text.js for what it
   takes from the packet and what it keeps, and
   tools/packet-wording-choices.json for the cases decided by hand. The
   report lists every place the words differ, for a person to read. It
   refuses a tournament already merged unless --from names the commit whose
   entries it should start from (c5482d3 has the ones before the first
   merge). Afterwards run node tools/meta-counts.js, which stamps each file
   in data/meta.json (`pw`).

   `record` reads the bank (data/bank/ and data/removed/) as it was just
   before <commit> and as it was after it. For every question whose text,
   choices, key or shown accepts the commit changed, the wording from before
   is written, for the fields that still differ from the bank now. An entry
   already there is kept (the earliest wording is the packet's), so
   recording a later change to the same question adds only the fields it
   touched. Run it on the commit that made the change, once it's committed;
   then node tools/meta-counts.js. With --uncommitted it compares the last
   commit with the working copy instead (tools/keycheck.js apply runs it so).

   Each file is { "<id>": { "q": text, "c": { W, X, Y, Z } (null
   if the packet gives no choices and the bank's question has some), "cl": the
   choices' printed letters ("abcd"), "al": the whole answer line as printed,
   or, where the packet couldn't be read, "l": key letter, "t": key, "ac":
   [shown accepts], "rj": [rejects] } }, each field only when it differs. A
   multiple-choice key is shown as its letter's choice, so an entry with "l"
   needs no "t". */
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
    if (have.al != null) for (const k of ['l', 't', 'ac', 'rj']) delete entry[k]; // the line is there already
    all.get(cur.slug)[id] = { ...entry, ...have };
    n++;
  }
  writeAll(all);
  console.log(`${n} questions recorded from ${commit}`);
}

// Every question whose packet we can read, played or not, set beside it
// (packet-text.js, packet-find.js; needs .ingest/). What the page shows is
// kept wherever a person has already read its words against the packet and
// the two differ; the packet gives everything else. It starts
// from words not merged yet (--from <commit>: as they were then).
function merge(report, only, from) {
  const { parsedFor, match } = require('./ingest/build');
  const { find, skel, isFurniture } = require('./packet-find');
  const { mergeText, mergeAnswer, noteLines, tidy } = require('./packet-text');
  const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
  const hand = readJson(path.join(ROOT, 'tools', 'packet-wording-choices.json'));
  const LETTERS = ['W', 'X', 'Y', 'Z'];
  // the words written out by hand, last (null: the bank's own)
  const byHand = (q, e) => {
    for (const [k, v] of Object.entries((hand.text || {})[q.i] || {})) if (v == null || same(v, shown(q)[k])) delete e[k]; else e[k] = v;
  };
  const all = readAll();
  // Always from words nobody has merged yet: merging what a merge wrote
  // would put its tags and notes in twice.
  if (from) {
    for (const slug of [...all.keys()]) if (!only || only.includes(slug)) all.delete(slug);
    for (const f of git('ls-tree', '--name-only', from, 'data/packet-wording/').split('\n').filter(Boolean)) {
      const slug = path.basename(f, '.json');
      if (!only || only.includes(slug)) all.set(slug, JSON.parse(git('show', `${from}:${f}`)));
    }
  }
  const done = [...all].filter(([slug, e]) => (!only || only.includes(slug)) && Object.values(e).some((x) => x.al != null)).map(([slug]) => slug);
  if (done.length) throw new Error(`already merged: ${done.slice(0, 5).join(', ')}${done.length > 5 ? ' …' : ''}`);
  const subjects = {};
  const log = [];
  const count = {};
  const tally = (k) => { count[k] = (count[k] || 0) + 1; };
  for (const t of readJson(path.join(ROOT, 'data', 'meta.json')).tournaments) {
    if (only && !only.includes(t.slug)) { all.delete(t.slug); continue; }
    const file = (d) => path.join(ROOT, 'data', d, t.slug + '.json');
    const entries = all.get(t.slug) || {};
    const corr = readJson(path.join(ROOT, 'tools', 'ingest', 'corrections', t.slug + '.json')) || [];
    const used = new Map();
    const list = [];
    readJson(file('bank')).forEach((p, j) => {
      const parsed = parsedFor(p.u);
      const m = new Map((corr[j] || []).map((e) => [e.i, e.m]));
      if (!used.has(p.u)) used.set(p.u, new Set());
      p.q.forEach((q) => { const k = m.get(q.i); if (k >= 0) used.get(p.u).add(k); list.push({ q, u: p.u, rec: k >= 0 ? parsed[k] : null, compared: k >= 0 }); });
    });
    (readJson(file('removed')) || []).forEach((p) => {
      const parsed = parsedFor(p.u);
      const hit = match(p.q, parsed);
      p.q.forEach((q, k) => list.push({ q, u: p.u, rec: hit[k] >= 0 && !(used.get(p.u) || new Set()).has(hit[k]) ? parsed[hit[k]] : null, compared: false }));
    });
    for (const { q, u, rec, compared } of list) {
      const w = entries[q.i] || {};
      const shownQ = w.q != null ? w.q : q.q;
      const shownC = w.c || q.c;
      const kind = compared ? 'played' : 'other';
      const raw = u && !hand.shown.includes(q.i) ? find(q, u, rec, shownQ, shownC, hand.same.includes(q.i)) : null;
      if (!raw) { tally(kind + ': no packet text'); if ((hand.text || {})[q.i]) byHand(q, entries[q.i] = { ...w }); continue; }
      if (raw.unsure) {
        tally(kind + ': unsure'); log.push([q.i, t.slug, 'UNSURE', shownQ, raw.q]); continue;
      }
      tally(kind + ': merged');
      const read = w.al != null || (compared && !raw.found && !hand.same.includes(q.i));
      const given = skel([q.a.t, ...(shownC ? LETTERS.map((L) => shownC[L]) : [])].join(''));
      const opts = { compared: read, junk: (x) => isFurniture(x, u), own: hand.packet.includes(q.i), given: raw.c || !shownC ? skel(q.a.t) : given };
      const note = (f, left) => left.forEach((h) => log.push([q.i, t.slug, f + (read ? ' read' : ''), ...h]));
      const e = {};
      const mq = hand.same.includes(q.i) ? { text: raw.q, left: [] } : mergeText(shownQ, raw.q, opts);
      note('q', mq.left);
      mq.text = tidy(mq.text);
      if (mq.text !== q.q) e.q = mq.text;
      let c = shownC || null;
      if (c && raw.c && LETTERS.every((L) => raw.c[L])) {
        c = {};
        const m = LETTERS.map((L) => mergeText(shownC[L], raw.c[L], opts));
        LETTERS.forEach((L, k) => { c[L] = tidy(m[k].text); note(L, m[k].left); });
        if (raw.cl) e.cl = raw.cl;
      } else if (!c && raw.c && hand.same.includes(q.i) && LETTERS.every((L) => raw.c[L])) {
        // the bank asks for short what the packet prints with choices
        c = {};
        LETTERS.forEach((L) => { c[L] = tidy(raw.c[L]); });
        if (raw.cl) e.cl = raw.cl;
      }
      if (c && !same(c, q.c)) e.c = c;
      const letter = w.l || (q.a && q.a.l);
      const text = w.al != null ? w.al : c && letter && c[letter] ? c[letter] : w.t != null ? w.t : q.a.t;
      const under = noteLines(raw.note, raw.a || '', { junk: opts.junk, slug: t.slug });
      const line = [raw.a, raw.accept && `(ACCEPT: ${raw.accept})`, raw.reject && `(DO NOT ACCEPT: ${raw.reject})`, under].filter(Boolean).join(' ');
      if (raw.a && !hand.stray.includes(q.i)) {
        const lists = [...(w.ac || []), ...(w.rj || []), ...((q.a && q.a.ac) || []), ...((q.a && q.a.rj) || [])];
        const ma = (hand.answer || []).includes(q.i) ? { text: line, left: [] } : mergeAnswer({ text, lists, mc: !!c }, line, opts);
        note('a', ma.left);
        e.al = tidy(ma.text);
        // (as the page would write it anyway)
        const own = [q.a.l && c ? `${q.a.l}) ${c[q.a.l]}` : q.a.t, (q.a.ac || []).length ? `(ACCEPT: ${q.a.ac.join(q.a.ac.some((x) => x.includes(',')) ? '; ' : ', ')})` : ''].filter(Boolean).join(' ');
        if (e.al === own && !(q.a.rj || []).length) delete e.al;
      } else for (const k of ['l', 't', 'ac', 'rj']) if (w[k] != null) e[k] = w[k];
      if (raw.s) subjects[q.i] = raw.s;
      byHand(q, e);
      entries[q.i] = e;
      if (!Object.keys(e).length) delete entries[q.i];
    }
    all.set(t.slug, entries);
  }
  writeAll(all);
  if (report) fs.writeFileSync(report, JSON.stringify({ log, subjects }));
  console.log(count);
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
      if (e.l && !(e.c || is.c || {})[e.l]) bad.push(`${slug} ${id}: l names no choice`);
      if (e.cl && (!(e.c || is.c) || e.cl.length !== 4)) bad.push(`${slug} ${id}: cl without choices`);
      if (e.al != null && (typeof e.al !== 'string' || !e.al.trim())) bad.push(`${slug} ${id}: al is empty`);
      for (const k of ['q', 'c', 'l', 't', 'ac', 'rj']) if (k in e && same(e[k], is[k])) bad.push(`${slug} ${id}: ${k} is the same as the bank's`);
    }
  }
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log('data/packet-wording/ is consistent with the bank.');
}

if (require.main === module) {
  const [cmd, arg, ...rest] = process.argv.slice(2);
  const opt = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : null);
  if (cmd === 'record') record(arg);
  else if (cmd === 'merge') merge(arg, opt('--only') ? opt('--only').split(',') : null, opt('--from'));
  else if (cmd === '--check') check();
  else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(3)); process.exit(1); }
}

module.exports = { shown, readAll, writeAll };
