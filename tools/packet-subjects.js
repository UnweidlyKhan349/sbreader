#!/usr/bin/env node
/* The subject each question's packet prints, for the set and packet pages
   (December 20, 2026: the owner asked that the set list follow the packets,
   so a question the bank moved from the packet's "General Science" to
   Biology still reads "General Science" there). Since December 22, 2026 it's
   exactly as printed ("BIOLOGY", "ERSC-91", "Longtermism", "Math [SE]"), as
   everything else on those pages; before that, abbreviations were written
   out and capitals changed. Play, Multiplayer and the Database keep the
   bank's subject, which their filters use.

     node tools/packet-subjects.js           write data/packet-subjects/<slug>.json
     node tools/packet-subjects.js --check   exit 1 if any file is out of date

   Each file is { "<question id>": "<printed subject>" }, only for questions
   whose printed subject differs from the bank's subject label
   (SBData.subjectLabel). A tournament with none has no file. Afterwards run
   node tools/meta-counts.js, which stamps each file in data/meta.json (`ps`).

   Where it reads the printed subject: the label the ingest parser read in
   front of the question in its packet (`raw.s`, parsed records matched to
   the bank through tools/ingest/corrections/), for played questions and the
   ones in data/removed/; without a parsed record, the packet's own text
   (tools/packet-find.js). Failing both, the subject recorded in
   data/source-subjects.json, when it names one of the five sciences
   ("other" doesn't say which name the packet printed, so those keep the
   bank's subject). Needs the ingest sources in .ingest/ (or $SB_INGEST_DIR;
   tools/ingest/README.md); without them it stops. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'packet-subjects');
globalThis.window = globalThis;
require(path.join(ROOT, 'js', 'data.js'));
const SBData = globalThis.SBData;

// Misspelled and cut-off subjects, put right (the packet pages' only kind of
// change to what's printed); null for a heading that names no subject.
const SLIPS = {
  CHEMSITRY: 'CHEMISTRY', CHMISTRY: 'CHEMISTRY', MISTRY: 'CHEMISTRY', CHEMESTRY: 'CHEMISTRY', CHEMISTY: 'CHEMISTRY', CHESMITRY: 'CHEMISTRY',
  PHYISCS: 'PHYSICS', 'PHYSICS-': 'PHYSICS', HYS: 'PHYS', BIOLIOGY: 'BIOLOGY', BIology: 'Biology', IOL: 'BIOL', ERCS: 'ERSC', ASRONOMY: 'ASTRONOMY',
  'GENEAL SCIENCE': 'GENERAL SCIENCE', 'EARTH AND PACE SCIENCE': 'EARTH AND SPACE SCIENCE', 'EATH AND SPACE SCIENCE': 'EARTH AND SPACE SCIENCE',
  'EARTHAND SPACE': 'EARTH AND SPACE', 'Earth &Space Science': 'Earth & Space Science', 'MATH Math': 'MATH', ions: null,
};
// The printed subject as the page shows it: without the "Toss up" or
// "Bonus" printed beside it (the page says that itself) and an empty "[]".
function shown(raw) {
  let w = String(raw || '').replace(/\s+/g, ' ').replace(/\s*\[\s*\]/g, '')
    .replace(/^MS FINALS\b|^Visual Bonus\s*[-–—]\s*/i, '').replace(/\b(?:toss[- ]?up|bonus|lightning round)\b(?:\s+short\b)?/gi, '').trim();
  // "FIELD ASTR-93", "HYS-91": the last code on a line that ran together
  const code = w.match(/([A-Z]{3,4})-(9\d)$/);
  if (code) w = `${{ HYS: 'PHYS', RSC: 'ERSC' }[code[1]] || code[1]}-${code[2]}`;
  if (w in SLIPS) w = SLIPS[w];
  return w || null;
}

function expected() {
  let ingest;
  try {
    ingest = { build: require('./ingest/build.js'), common: require('./ingest/lib/common') };
  } catch (e) { throw new Error('tools/ingest could not be loaded: ' + e.message); }
  const { parsedFor, match } = ingest.build;
  const { find } = require('./packet-find');
  // what the packet prints over a question: its parsed record's, or its text's
  const printedFor = (q, u, rec) => {
    if (rec) return rec.raw ? rec.raw.s || rec.ps : rec.ps;
    const hit = u ? find(q, u, null, q.q, q.c) : null;
    return hit && !hit.unsure ? hit.s : null;
  };
  const { readJson, CORRECTIONS } = ingest.common;
  const meta = readJson(path.join(ROOT, 'data', 'meta.json'));
  const sources = readJson(path.join(ROOT, 'data', 'source-subjects.json'));
  const out = new Map();
  let missing = 0;
  for (const t of meta.tournaments) {
    const labels = {};
    const note = (q, printed) => {
      const label = printed != null ? shown(printed) : null;
      const fallback = sources[q.i];
      const name = label || (fallback && fallback !== 'other' ? SBData.subjectLabel(fallback) : null);
      if (name && name !== SBData.subjectLabel(q.s)) labels[q.i] = name;
    };
    const bank = readJson(path.join(ROOT, 'data', 'bank', t.slug + '.json'));
    const corrFile = path.join(CORRECTIONS, t.slug + '.json');
    const corr = fs.existsSync(corrFile) ? readJson(corrFile) : null;
    bank.forEach((p, j) => {
      const parsed = parsedFor(p.u);
      const entries = new Map(((corr && corr[j]) || []).map((e) => [e.i, e]));
      if (!parsed.length && [...entries.values()].some((e) => e.m >= 0)) missing++;
      p.q.forEach((q) => {
        const e = entries.get(q.i);
        note(q, printedFor(q, p.u, e && e.m >= 0 ? parsed[e.m] : null));
      });
    });
    const removedFile = path.join(ROOT, 'data', 'removed', t.slug + '.json');
    if (fs.existsSync(removedFile)) {
      readJson(removedFile).forEach((p) => {
        const parsed = parsedFor(p.u);
        const hit = match(p.q, parsed);
        p.q.forEach((q, k) => note(q, printedFor(q, p.u, hit[k] >= 0 ? parsed[hit[k]] : null)));
      });
    }
    const ids = Object.keys(labels).sort((a, b) => a - b);
    if (ids.length) out.set(t.slug, '{\n' + ids.map((id) => `"${id}":${JSON.stringify(labels[id])}`).join(',\n') + '\n}\n');
  }
  if (missing) throw new Error(`${missing} packets have no parsed questions: are the ingest sources (.ingest/) there?`);
  return out;
}

function main() {
  const check = process.argv.includes('--check');
  const want = expected();
  const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.endsWith('.json')) : [];
  const stale = [];
  have.forEach((f) => { if (!want.has(f.replace(/\.json$/, ''))) stale.push(f); });
  want.forEach((body, slug) => {
    const f = path.join(OUT, slug + '.json');
    if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== body) stale.push(slug + '.json');
  });
  if (check) {
    if (stale.length) { console.error('Out of date: ' + stale.join(', ') + '\nRun: node tools/packet-subjects.js'); process.exit(1); }
    console.log('data/packet-subjects/ is up to date.');
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  have.forEach((f) => { if (!want.has(f.replace(/\.json$/, ''))) fs.unlinkSync(path.join(OUT, f)); });
  let n = 0;
  want.forEach((body, slug) => { fs.writeFileSync(path.join(OUT, slug + '.json'), body); n += body.split('\n').length - 3; });
  console.log(`Wrote ${want.size} files: ${n} questions whose packet prints its subject in other words.`);
}

module.exports = { shown };
if (require.main === module) main();
