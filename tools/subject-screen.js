#!/usr/bin/env node
/* Screens every question's subject by its wording, to pick out the ones a
   person should read (December 9, 2026).

     node tools/subject-screen.js [out.jsonl] [--min 0.98]

   A naive Bayes model learns each subject's words (the question, its
   choices and its answer) from the bank itself, in five folds: each
   question is scored by a model that never saw it. A question is listed
   when the model gives another subject at least --min of the probability
   (default 0.98) and its own subject under 2%. The list is ordered by how
   sure the model is, and each line says what the packet printed
   (data/source-subjects.json), so a reader can weigh a disagreement with
   both the packet and the model.

   The model knows words, not science: it is a screen, never a decision.
   Every listed question is read before anything moves (see
   docs/audit/SUBJECT-INSTRUCTIONS.md). */
const fs = require('fs');
const path = require('path');
const { loadCorpus } = require('../tests/helpers.js');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const minAt = args.indexOf('--min');
const MIN = minAt >= 0 ? Number(args[minAt + 1]) : 0.98;
const OUT = args.find((a, i) => !a.startsWith('--') && (minAt < 0 || i !== minAt + 1));

const qs = loadCorpus().questions;
const printed = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'source-subjects.json'), 'utf8'));
const SUBJECTS = ['bio', 'chem', 'energy', 'ess', 'math', 'phys'];

const STOP = new Set('the a an of to in is and or what which for that by on as with are be this its from at it following if their his her was were has have not who how than these those into can will do does would your you all one two three'.split(' '));
function tokens(q) {
  const ch = q.choices ? Object.values(q.choices).join(' ') : '';
  const ans = q.answer ? [q.answer.text, ...(q.answer.accept || [])].join(' ') : '';
  const text = `${q.question} ${ch} ${ans}`.toLowerCase().replace(/[^a-z0-9αβγδεθλμπρσφωΔΩ^+\-]+/g, ' ');
  const words = text.split(' ').filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
  const out = new Set(words);
  for (let i = 0; i + 1 < words.length; i++) out.add(words[i] + '_' + words[i + 1]);
  return [...out];
}

const docs = qs.map((q) => ({ q, s: q.subject, t: tokens(q) }));
const FOLDS = 5;
const fold = (q) => ((q.id * 2654435761) >>> 0) % FOLDS;

function train(skip) {
  const counts = {}; const totals = {}; const docsBy = {}; const vocab = new Set();
  for (const s of SUBJECTS) { counts[s] = new Map(); totals[s] = 0; docsBy[s] = 0; }
  for (const d of docs) {
    if (fold(d.q) === skip || !counts[d.s]) continue;
    docsBy[d.s]++;
    for (const w of d.t) { counts[d.s].set(w, (counts[d.s].get(w) || 0) + 1); totals[d.s]++; vocab.add(w); }
  }
  return { counts, totals, docsBy, V: vocab.size, N: Object.values(docsBy).reduce((a, b) => a + b, 0) };
}

const flagged = [];
for (let f = 0; f < FOLDS; f++) {
  const m = train(f);
  for (const d of docs) {
    if (fold(d.q) !== f || !m.counts[d.s]) continue;
    const lp = {};
    for (const s of SUBJECTS) {
      let x = Math.log(m.docsBy[s] / m.N);
      const denom = Math.log(m.totals[s] + m.V);
      for (const w of d.t) x += Math.log((m.counts[s].get(w) || 0) + 1) - denom;
      lp[s] = x;
    }
    const top = Math.max(...Object.values(lp));
    let z = 0; for (const s of SUBJECTS) z += Math.exp(lp[s] - top);
    const p = {}; for (const s of SUBJECTS) p[s] = Math.exp(lp[s] - top) / z;
    const best = SUBJECTS.reduce((a, b) => (p[a] >= p[b] ? a : b));
    if (best !== d.s && p[best] >= MIN && p[d.s] < 0.02) {
      flagged.push({ id: d.q.id, filed: d.s, model: best, p: Number(p[best].toFixed(4)), pFiled: Number(p[d.s].toExponential(2)),
        printed: printed[d.q.id] === undefined ? null : printed[d.q.id], tournament: d.q.tournament });
    }
  }
}
flagged.sort((a, b) => a.pFiled - b.pFiled);

const by = {};
for (const x of flagged) { const k = `${x.filed}→${x.model}`; by[k] = (by[k] || 0) + 1; }
const agree = flagged.filter((x) => x.printed === x.filed).length;
console.log(`${flagged.length} of ${qs.length} questions listed (min ${MIN}); the packet printed the filed subject for ${agree} of them, the model's for ${flagged.filter((x) => x.printed === x.model).length}.`);
console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
if (OUT) { fs.writeFileSync(OUT, flagged.map((x) => JSON.stringify(x)).join('\n') + '\n'); console.log('Written to', OUT); }
