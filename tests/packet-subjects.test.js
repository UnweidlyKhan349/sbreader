// data/packet-subjects/<slug>.json (tools/packet-subjects.js): the subject a
// question's packet prints, as printed, where the bank's name for it
// differs, which the set and packet pages show.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadCorpus, ROOT } = require('./helpers');

const { raw, rawMeta: meta } = loadCorpus();
const SBData = globalThis.SBData;
const DIR = path.join(ROOT, 'data', 'packet-subjects');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

function allQuestions() {
  const out = new Map(raw.map((q) => [q.i, q]));
  for (const t of meta.tournaments) {
    const f = path.join(ROOT, 'data', 'removed', t.slug + '.json');
    if (fs.existsSync(f)) read(f).forEach((p) => p.q.forEach((q) => out.set(q.i, { ...q, ts: t.slug })));
  }
  return out;
}

test('each printed subject belongs to a question of that tournament and differs from its subject', () => {
  const qs = allQuestions();
  const slugs = new Set(meta.tournaments.map((t) => t.slug));
  const bad = [];
  for (const f of fs.readdirSync(DIR)) {
    const slug = f.replace(/\.json$/, '');
    if (!slugs.has(slug)) { bad.push(`${f}: no such tournament`); continue; }
    for (const [id, label] of Object.entries(read(path.join(DIR, f)))) {
      const q = qs.get(Number(id));
      if (!q || q.ts !== slug) bad.push(`${slug} ${id}: not one of its questions`);
      else if (typeof label !== 'string' || !label.trim()) bad.push(`${slug} ${id}: empty`);
      else if (label === SBData.subjectLabel(q.s)) bad.push(`${slug} ${id}: same as its subject`);
    }
  }
  assert.deepStrictEqual(bad.slice(0, 10), []);
});

test('every question filed away from a science its packet prints has its printed subject', () => {
  // data/source-subjects.json names the science each packet prints ("other"
  // for Energy, General Science and the like, which doesn't say which).
  const sources = read(path.join(ROOT, 'data', 'source-subjects.json'));
  const printed = {};
  for (const f of fs.readdirSync(DIR)) Object.assign(printed, read(path.join(DIR, f)));
  const missing = raw.filter((q) => sources[q.i] && sources[q.i] !== 'other' && sources[q.i] !== q.s && !printed[q.i]).map((q) => q.i);
  assert.deepStrictEqual(missing.slice(0, 10), [], 'run node tools/packet-subjects.js');
});

test('the set pages show the printed subject; Play shows the bank\'s', () => {
  const q = { qtype: 'tossup', subject: 'bio', format: 'SA', question: 'x' };
  assert.match(SBData.readoutHeaderHTML(q), /Biology/);
  SBData.applyPacketSubjects([Object.assign(q, { id: 7 })], { 7: 'General Science' });
  assert.match(SBData.readoutHeaderHTML(q), /General Science/);
});

test('a printed subject is kept as printed, but for slips and the "Toss up" beside it', () => {
  const { shown } = require('../tools/packet-subjects');
  const cases = { 'ERSC-91': 'ERSC-91', BIOLOGY: 'BIOLOGY', Longtermism: 'Longtermism', 'Math [SE]': 'Math [SE]', 'Physics []': 'Physics', CHEMSITRY: 'CHEMISTRY', 'Math toss up': 'Math', 'HYS-91': 'PHYS-91', BONUS: null, Tossup: null };
  for (const [raw, want] of Object.entries(cases)) assert.strictEqual(shown(raw), want, raw);
});
