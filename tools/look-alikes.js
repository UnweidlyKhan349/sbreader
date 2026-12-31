#!/usr/bin/env node
/* Answers that are one or two letters from another answer (since December
   30, 2026). A slip in spelling makes an answer Close, but "transpiration"
   for TRANSCRIPTION is no slip: it's another word, spelled right. The grader
   (js/answer-check.js, REAL_TERMS) keeps a list of the words this could
   happen with, made here from the bank: every word the bank's answers use
   that is near enough another one to have been Close, when the two aren't
   forms of one word (polyploid, polyploidy).

     node tools/look-alikes.js           says which words the bank would add to
                                         the list or drop from it
     node tools/look-alikes.js pairs     prints every pair, to read
     node tools/look-alikes.js write     writes the list into js/answer-check.js
                                         (then node tools/stamp-assets.js)

   LEAVE_OUT are second spellings and misspellings the packets use: typing
   one of those is a near miss, not another answer. Read the new pairs of a
   big batch of questions before writing them. */
const fs = require('fs');
const path = require('path');
require('../js/answer-check.js');
const { unpack } = require('./bank.js');
const FILE = path.join(__dirname, '..', 'js', 'answer-check.js');
const { typoTolerance, levenshtein, sameRoot } = globalThis.SBAnswer.words;

const LEAVE_OUT = new Set(`AEOLIAN EOLIAN ALBUMEN ALBUMIN ALUMINIUM AMMENSALISM ANASTAMOSING ANASTOMOSING ARCHEAN ARCHAEAN BETELGUESE
  CALORIS CERENKOV CHERENKOV CNIDERIA DISC DISK DIASTEREOISOMERS DIASTEREOMERS DRIER DRYER DIKE DYKE EUGLENIDS EUGLENOIDS EUKARYOTA FERREDOXIN
  FERRODOXIN FIORD FIORDS FJORD FJORDS FLAVOR FLAVOUR GAUPEL GRAUPEL GINKGOPHYTA GINKOPHYTA GRAY GREY GRAYWACKE GREYWACKE
  HAEMOLYMPH HEMOLYMPH HAEMOPHILIA HEMOPHILIA HENRI HENRY HETEROGENEOUS HETEROGENOUS HOMOGENEOUS HOMOGENOUS HYDROPHILLIC
  KIRCHOFF KOMATITE LEGHAEMOGLOBIN LEGHEMOGLOBIN LEIBNITZ LEIBNIZ MOLLUSCS MOLLUSKS PALAEONTOLOGY PALEONTOLOGY QBIT QUBIT
  SAVANNA SAVANNAH SCHWARZCHILD SCHWARZSCHILD SCORPIO STOPPING SULPHATE SYMPROPORTIONATION SYNPROPORTIONATION THOMPSON THOMSON
  TRANSMETALATION TRANSMETALLATION TUNNELING TUNNELLING UBIQUITINATION UBIQUITYLATION`.trim().split(/\s+/));

function find() {
  const alone = new Map(), within = new Map();
  const add = (m, w) => m.set(w, (m.get(w) || 0) + 1);
  for (const q of unpack()) {
    for (const k of (q.f === 'MC' ? Object.values(q.c || {}) : [q.a.t, ...(q.a.ac || [])])) {
      const words = String(k || '').toUpperCase().trim().split(/\s+/);
      if (words.length > 3) continue;
      for (const w of words) if (/^[A-Z]{4,}$/.test(w)) { add(within, w); if (words.length === 1) add(alone, w); }
    }
  }
  const W = [...within.keys()].filter((w) => ((alone.get(w) || 0) >= 2 || within.get(w) >= 6) && !LEAVE_OUT.has(w)).sort();
  const bags = W.map((w) => { const c = new Int8Array(26); for (const x of w) c[x.charCodeAt(0) - 65]++; return c; });
  const terms = new Set(), pairs = [];
  for (let i = 0; i < W.length; i++) {
    for (let j = i + 1; j < W.length; j++) {
      const most = typoTolerance(Math.max(W[i].length, W[j].length));
      if (Math.abs(W[i].length - W[j].length) > most) continue;
      let d = 0;
      for (let c = 0; c < 26 && d <= 2 * most; c++) d += Math.abs(bags[i][c] - bags[j][c]);
      if (d > 2 * most || sameRoot(W[i], W[j]) || levenshtein(W[i], W[j]) > most) continue;
      pairs.push(`${W[i]}/${W[j]}`);
      terms.add(W[i]).add(W[j]);
    }
  }
  return { pairs, terms: [...terms].sort() };
}

const LIST_RE = /(const REAL_TERMS = new Set\(`\n)([\s\S]*?)(`\.trim\(\))/;
const src = fs.readFileSync(FILE, 'utf8');
const { pairs, terms } = find();
if (process.argv[2] === 'pairs') console.log(pairs.join('\n'));
else if (process.argv[2] === 'write') {
  const lines = [''];
  for (const w of terms) { if (lines[lines.length - 1].length + w.length > 150) lines.push(''); lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w; }
  fs.writeFileSync(FILE, src.replace(LIST_RE, (_, a, b, c) => a + lines.join('\n') + '\n' + c));
  console.log(`${terms.length} words, from ${pairs.length} pairs.`);
} else {
  const have = new Set(src.match(LIST_RE)[2].trim().split(/\s+/)), now = new Set(terms);
  console.log('Would add:', terms.filter((w) => !have.has(w)).join(' ') || '(nothing)');
  console.log('Would drop:', [...have].filter((w) => !now.has(w)).join(' ') || '(nothing)');
}
