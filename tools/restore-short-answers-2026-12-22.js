#!/usr/bin/env node
/* Puts back into play 14 questions left out as "an explanation" or "not
   something a player can answer" whose answer is a term, a number or one
   short standard phrase. The owner's line, from grading the last questions
   (December 21, 2026): "one term answers are ok, but long why/explanation
   questions with long answers are not. think, would someone reasonably be
   able to write the answer word for word in an actual scibowl tournament?"
   See docs/data-history.md. Run once:

     node tools/restore-short-answers-2026-12-22.js */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { unpack, pack } = require('./bank.js');

const ROOT = path.join(__dirname, '..');
const REMOVED = path.join(ROOT, 'data', 'removed');
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
const nameOf = new Map(meta.tournaments.map((t) => [t.slug, t.name]));

// id -> what changes: `q` the question with its damage repaired, `t` the key
// where the packet's was damaged (else the packet's answer line stays the
// key), `ax` more ways to say it.
const FIX = {
  93723: {},                                     // Rayleigh scattering
  99275: {},                                     // front: boundary between two air masses
  102110: { q: 'Find the square root of the complex number 2 + 2√3 i in a + bi form.', t: '√3 + i', ax: ['-√3 - i', '±(√3 + i)'] },
  102442: { ax: ['DOES NOT EXIST', 'THERE IS NO WAVELENGTH', 'THERE IS NO SOUND WAVE', 'UNDEFINED', 'SOUND CANNOT TRAVEL IN A VACUUM', 'NONE'] },
  104646: { q: 'In the reaction 2Ca(s) + O2(g) → 2CaO(s), identify the reducing agent and the oxidizing agent.', ax: ['CALCIUM; OXYGEN', 'CALCIUM AND OXYGEN', 'REDUCING AGENT: CALCIUM; OXIDIZING AGENT: OXYGEN', 'Ca; O2'] },
  109490: { q: 'Find the slant height of a cone with its area of base 25π and height 12.', t: '13' },   // the next question had run into the key
  117470: { ax: ['LONG', 'SHALLOW WATER WAVE', 'SHALLOW WATER'] },
  117502: {},                                    // eurythermal
  118301: {},                                    // nucleus
  118413: { q: 'What is the definition of osmosis?' },
  118537: {},                                    // cytokinesis: division of the cytoplasm
  119232: { q: 'What does the 2nd law of thermodynamics state?' },
  126476: {},                                    // latent heat
  126539: {},                                    // lift
};

// Questions that stay out, with their real reason in place of "The answer is
// an explanation".
const FUSED = 'Unreadable: other questions run into this one in the packet';
const REASON = {
  102665: 'Unreadable after conversion',
  109983: FUSED,
  111816: FUSED,
  117120: FUSED,
  113417: 'Wrong or unusable: a wrong key, broken text or no single right answer',   // two choices are "mafic"
  111554: 'Not science (place-name geography or minor history)',
};

const readRemoved = (slug) => JSON.parse(fs.readFileSync(path.join(REMOVED, slug + '.json'), 'utf8'));
// Written as JSON first, then laid out again by tools/removed-restore.py's
// writer (one question a line), so the files keep one layout.
const rewritten = new Set();
const writeRemoved = (slug, packets) => {
  fs.writeFileSync(path.join(REMOVED, slug + '.json'), JSON.stringify(packets.filter((p) => p.q.length)));
  rewritten.add(slug);
};
function relayout() {
  const py = 'import importlib.util, sys\n'
    + 'spec = importlib.util.spec_from_file_location("rr", sys.argv[1]); rr = importlib.util.module_from_spec(spec); spec.loader.exec_module(rr)\n'
    + 'for ts in sys.argv[2:]: rr.write_removed(ts, rr.read_removed(ts))\n';
  if (rewritten.size) execFileSync('python3', ['-c', py, path.join(ROOT, 'tools', 'removed-restore.py'), ...rewritten], { cwd: ROOT, stdio: 'inherit' });
}

// Take the restored questions out of data/removed/, as flat records.
const back = [];
const touched = new Map();
for (const f of fs.readdirSync(REMOVED)) {
  if (!f.endsWith('.json')) continue;
  const slug = f.slice(0, -5);
  const packets = readRemoved(slug);
  let changed = false;
  for (const p of packets) {
    p.q = p.q.filter((q) => {
      if (REASON[q.i]) { q.x = REASON[q.i]; changed = true; }
      if (FIX[q.i]) {
        const { x, ...rest } = q; // eslint-disable-line no-unused-vars
        const fix = FIX[q.i];
        const old = q.a;
        const a = { t: fix.t || old.t };
        if (old.ac) a.ac = old.ac;
        const ax = [...(old.ax || []), ...(fix.ax || [])].filter((s, k, all) => all.indexOf(s) === k);
        if (ax.length) a.ax = ax;
        if (old.rj) a.rj = old.rj;
        const rec = { i: q.i, t: nameOf.get(slug), ts: slug, rl: p.rl, r: p.r, u: p.u, ...rest, q: fix.q || q.q, a };
        back.push(rec);
        changed = true;
        return false;
      }
      return true;
    });
  }
  if (changed) touched.set(slug, packets);
}
const missing = Object.keys(FIX).filter((id) => !back.some((r) => r.i === +id));
if (missing.length) throw new Error('not in data/removed: ' + missing.join(', '));

// Put each beside its packet neighbours: before the first question of the
// same packet numbered after it, else after the packet's last question,
// else after the tournament's last question.
const recs = unpack();
const samePacket = (a, b) => a.ts === b.ts && a.rl === b.rl && a.r === b.r && a.u === b.u;
for (const rec of back) {
  if (recs.some((r) => r.i === rec.i)) throw new Error(`id ${rec.i} is already in the bank`);
  let at = rec.n ? recs.findIndex((r) => samePacket(r, rec) && r.qt === rec.qt && r.n > rec.n) : -1;
  if (at < 0) { const last = recs.map((r, k) => (samePacket(r, rec) ? k : -1)).filter((k) => k >= 0).pop(); if (last != null) at = last + 1; }
  if (at < 0) { const last = recs.map((r, k) => (r.ts === rec.ts ? k : -1)).filter((k) => k >= 0).pop(); if (last == null) throw new Error(`no ${rec.ts} in the bank`); at = last + 1; }
  recs.splice(at, 0, rec);
}

pack(recs);
for (const [slug, packets] of touched) writeRemoved(slug, packets);

relayout();

// The subject files (data/source-subjects.json) and the derived lists.
console.log(execFileSync('python3', [path.join(ROOT, 'tools', 'keycheck_sync.py')], { cwd: ROOT, encoding: 'utf8' }).trim());
console.log(`Restored ${back.length} questions.`);
