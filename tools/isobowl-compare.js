#!/usr/bin/env node
/* What isobowl.com serves today, set beside the bank (December 28, 2026).
   Run it when someone says isobowl has new packets, before ingesting
   anything: a "new" tournament there can be a set the bank already has under
   another name (the Hawaii Science Bowl Tournament is HSBT 2026).

     node tools/isobowl-compare.js              every tournament: rounds served, sealed or missing, and how many
                                                of its questions the bank has (and in which set)
     node tools/isobowl-compare.js <name>       one tournament (its isobowl address name), question by question:
                                                not in the bank, reworded, or keyed differently, and (since later that
                                                day) every small difference: a word, a choice, an accept or a "do not
                                                accept" the bank lacks. A misspelling or a wrong term hides in those.

   Unplayed questions (data/removed/) count as the bank's. A reworded question
   is shown with the bank's text and, where it differs, the packet's
   (data/packet-wording/), so a repair of ours isn't taken for an edit of
   theirs. Reading the lines is the work: a short formula or a question
   repeated elsewhere can be matched to the wrong one. Sealed rounds answer 403
   and are left alone. Nothing is written. Needs the network (about 20
   seconds for the whole site). */
const fs = require('fs');
const path = require('path');
const { parseIsobowl } = require('./ingest/parse.js');
const { pool, sleep } = require('./ingest/lib/common');

const DATA = path.join(__dirname, '..', 'data');
const API = 'https://isobowl.com/api/tournaments';

async function get(url) {
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (r.status !== 429 && r.status < 500) return { status: r.status, body: await r.json().catch(() => ({})) };
      if (k === 4) return { status: r.status, body: {} };
    } catch (e) { if (k === 4) throw e; }
    await sleep(1500 * k);
  }
}

const plain = (s) => String(s || '').replace(/\[read[^\]]*\]/gi, ' ').replace(/[\^_\\{}]/g, '').toLowerCase();
const words = (s) => new Set(plain(s).match(/[a-z0-9.√π]+/g) || []);
const answer = (a) => plain(a.l || a.t).replace(/\b(and|only)\b|[^a-z0-9.√π+\-/]/g, '');
// The wording letter for letter, less what is only a way of writing it.
const letters = (s) => plain(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9α-ωπ√]+/g, '');
function smallDifferences(x, q) {
  const out = [];
  if (letters(x.q) !== letters(q.q)) out.push('wording');
  if (x.c && q.c && ['W', 'X', 'Y', 'Z'].some((k) => letters(x.c[k]) !== letters(q.c[k]))) out.push('choices');
  const has = (list) => new Set(list.map(letters));
  const takes = has([q.a.t, ...(q.a.ac || []), ...(q.a.ax || [])]), refuses = has(q.a.rj || []);
  const more = [...(x.a.ac || []).filter((k) => !takes.has(letters(k))), ...(x.a.rj || []).filter((k) => !refuses.has(letters(k))).map((k) => `not ${k}`)];
  if (more.length) out.push(`answers (${more.join('; ')})`);
  return out;
}
function likeness(a, b) {
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both || 1);
}

function bankIndex() {
  const all = [], byWord = new Map();
  for (const dir of ['bank', 'removed']) {
    for (const f of fs.readdirSync(path.join(DATA, dir))) {
      if (f === 'index.json' || f === 'aliases.json') continue;
      const slug = f.replace('.json', '');
      for (const p of JSON.parse(fs.readFileSync(path.join(DATA, dir, f), 'utf8'))) for (const q of p.q) all.push({ ...q, slug, rl: p.rl, played: dir === 'bank' });
    }
  }
  all.forEach((q, i) => {
    q.words = words(q.q);
    for (const w of q.words) { if (!byWord.has(w)) byWord.set(w, []); byWord.get(w).push(i); }
  });
  // The bank's question most like x. Only those sharing its rarest words are
  // compared, and of equally close ones the set most of the tournament is in
  // (`home`) wins. The candidates are kept for the second look, with `home`.
  const seen = new Map();
  const candidates = (x) => {
    if (seen.has(x)) return seen.get(x);
    const w = words(x.q), count = new Map();
    const rare = [...w].filter((t) => byWord.has(t)).sort((a, b) => byWord.get(a).length - byWord.get(b).length).slice(0, 6)
      .filter((t, k) => k < 2 || byWord.get(t).length < 4000);
    for (const t of rare) for (const i of byWord.get(t)) count.set(i, (count.get(i) || 0) + 1);
    const at = [[], [], [], [], [], [], []];
    for (const [i, n] of count) at[n].push(i);
    const near = [];
    for (let n = 6; n > 0 && near.length < 60; n--) for (const i of at[n].slice(0, 400)) near.push({ q: all[i], score: likeness(w, all[i].words) });
    near.sort((a, b) => b.score - a.score);
    seen.set(x, near.slice(0, 8));
    return seen.get(x);
  };
  return (x, home) => candidates(x).reduce((best, m) => (m.score + (m.q.slug === home ? 0.1 : 0) > best.score + (best.q && best.q.slug === home ? 0.1 : 0) ? m : best), { q: null, score: 0 });
}

async function load(t) {
  const { body } = await get(`${API}/${t._id}/rounds`);
  const rounds = body.rounds || [];
  await pool(rounds, 4, async (r) => {
    const x = await get(`${API}/${t._id}/rounds/${r.roundNumber}/questions`);
    if (x.body.questions) r.questions = x.body.questions; else r.status = x.status;
  });
  return { tournament: t, rounds };
}

async function main() {
  const name = process.argv[2];
  const list = (await get(API)).body.tournaments || [];
  const chosen = name ? list.filter((t) => t.slug === name) : list;
  if (!chosen.length) throw new Error(name ? `no tournament ${name} on isobowl.com` : 'isobowl.com gave no list');
  const sets = new Map();
  await pool(chosen, 3, async (t) => { sets.set(t.slug, await load(t)); });
  const nearest = bankIndex();
  for (const t of chosen) {
    const set = sets.get(t.slug), where = {}, lines = [];
    const recs = [...parseIsobowl(set)].flatMap(([round, xs]) => xs.map((x) => ({ x, round })));
    for (const r of recs) { const m = nearest(r.x); if (m.score >= 0.6) where[m.q.slug] = (where[m.q.slug] || 0) + 1; }
    const home = (Object.entries(where).sort((a, b) => b[1] - a[1])[0] || [])[0];
    const count = { same: 0, reworded: 0, 'not found': 0 };
    const pw = name && home && path.join(DATA, 'packet-wording', `${home}.json`);
    const wording = pw && fs.existsSync(pw) ? JSON.parse(fs.readFileSync(pw, 'utf8')) : {};
    for (const { x, round } of recs) {
      const { q, score } = nearest(x, home);
      const kind = score < 0.5 ? 'not found' : score < 0.95 ? 'reworded' : 'same';
      count[kind]++;
      if (!name) continue;
      const keyed = q && score >= 0.5 && answer(x.a) !== answer(q.a);
      const small = q && score >= 0.5 ? smallDifferences(x, q) : [];
      if (kind === 'same' && !keyed && !small.length) continue;
      lines.push(`\n${round} ${x.qt} ${x.n}: ${kind}${keyed ? ', keyed differently' : ''}${small.length ? `, other ${small.join(', ')}` : ''}\n  isobowl: ${x.q}${x.c ? ` ${JSON.stringify(x.c)}` : ''} => ${JSON.stringify(x.a)}`);
      if (q) lines.push(`  bank ${q.i} (${q.slug}, ${q.rl}${q.played ? '' : ', not played'}): ${q.q}${q.c ? ` ${JSON.stringify(q.c)}` : ''} => ${JSON.stringify(q.a)}`);
      if (q && wording[q.i]) lines.push(`  packet: ${wording[q.i].q || '(same question)'} => ${wording[q.i].al || ''}`);
    }
    const shut = set.rounds.filter((r) => !r.questions).map((r) => `${r.roundNumber} (${r.sealed ? 'sealed' : r.status})`);
    console.log(`${t.slug} | ${t.name} | ${(t.dateRange || {}).start || ''} | ${set.rounds.filter((r) => (r.questions || []).length).length} of ${set.rounds.length} rounds, ${recs.length} questions`
      + (recs.length ? ` | same ${count.same}, reworded ${count.reworded}, not found ${count['not found']} | mostly ${home || 'nowhere'}` : '')
      + (shut.length ? ` | not served: ${shut.join(' ')}` : ''));
    if (lines.length) console.log(lines.join('\n'));
  }
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; });
