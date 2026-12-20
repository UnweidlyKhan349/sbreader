#!/usr/bin/env node
/* The subject each question's packet prints, where the bank files it under
   another one, for the set and packet pages (December 20, 2026: the owner
   asked that the set list follow the packets, so a question the bank moved
   from the packet's "General Science" to Biology still reads "General
   Science" there). Play, Multiplayer and the Database keep the bank's
   subject, which their filters use.

     node tools/packet-subjects.js           write data/packet-subjects/<slug>.json
     node tools/packet-subjects.js --check   exit 1 if any file is out of date

   Each file is { "<question id>": "<printed subject>" }, only for questions
   whose printed subject, as shown, differs from the bank's subject label
   (SBData.subjectLabel). A tournament with none has no file. Afterwards run
   node tools/meta-counts.js, which stamps each file in data/meta.json (`ps`).

   Where it reads the printed subject: the label the ingest parser read in
   front of the question in its packet (parsed records' `ps`, matched to the
   bank through tools/ingest/corrections/), for played questions and the
   ones in data/removed/. Where there is no parsed record (a question kept
   whole in the corrections, a speriphery contribution, a packet whose text
   isn't saved), the subject recorded in data/source-subjects.json, when it
   names one of the five sciences ("other" doesn't say which name the packet
   printed, so those keep the bank's subject). Needs the ingest sources in
   .ingest/ (or $SB_INGEST_DIR; tools/ingest/README.md); without them it stops. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'packet-subjects');
globalThis.window = globalThis;
require(path.join(ROOT, 'js', 'data.js'));
const SBData = globalThis.SBData;

// Abbreviations and spellings packets use, written out as the site names the
// subject; anything else is shown as printed, in title case.
const NAMES = {
  BIO: 'Biology', BIOL: 'Biology', BIOLOGY: 'Biology',
  CHEM: 'Chemistry', CHEMISTRY: 'Chemistry',
  PHYS: 'Physics', PHYSICS: 'Physics',
  MATH: 'Math', MATHEMATICS: 'Math',
  'EARTH AND SPACE': 'Earth & Space', 'EARTH & SPACE': 'Earth & Space',
  'EARTH AND SPACE SCIENCE': 'Earth & Space', 'EARTH & SPACE SCIENCE': 'Earth & Space',
  'EARTH AND SPACE SCIENCES': 'Earth & Space', 'EARTH & SPACE SCIENCES': 'Earth & Space', ESS: 'Earth & Space',
  ASTR: 'Astronomy', ERSC: 'Earth Science', EART: 'Earth Science', EARTH: 'Earth Science',
  ENER: 'Energy', ENERGY: 'Energy', GENR: 'General Science', COMP: 'Computer Science',
};
function shown(raw) {
  const w = String(raw || '').toUpperCase().replace(/_/g, ' ').replace(/-\d+$/, '').replace(/\s+/g, ' ').trim();
  if (!w) return null;
  if (NAMES[w]) return NAMES[w];
  return w.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bAnd\b/g, 'and');
}

function expected() {
  let ingest;
  try {
    ingest = { build: require('./ingest/build.js'), common: require('./ingest/lib/common') };
  } catch (e) { throw new Error('tools/ingest could not be loaded: ' + e.message); }
  const { parsedFor, match } = ingest.build;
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
        note(q, e && e.m >= 0 && parsed[e.m] ? parsed[e.m].ps : null);
      });
    });
    const removedFile = path.join(ROOT, 'data', 'removed', t.slug + '.json');
    if (fs.existsSync(removedFile)) {
      readJson(removedFile).forEach((p) => {
        const parsed = parsedFor(p.u);
        const hit = match(p.q, parsed);
        p.q.forEach((q, k) => note(q, hit[k] >= 0 ? parsed[hit[k]].ps : null));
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
  console.log(`Wrote ${want.size} files: ${n} questions whose packet prints another subject.`);
}

module.exports = { shown };
if (require.main === module) main();
