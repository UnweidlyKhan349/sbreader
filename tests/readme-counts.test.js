// The counts written in prose in the README, docs/REFERENCE.md and docs/tournaments.md match the
// bank, so they can't drift out of date unnoticed (the visual count read 601
// for a week after 11 visual questions were removed). Refresh them with
// `python3 tools/doc-counts.py`.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const fmt = (n) => n.toLocaleString('en-US');
const FIX = 'run python3 tools/doc-counts.py';

const meta = JSON.parse(read('data/meta.json'));
const qs = [];
const per = {};
const vis = {};
for (const t of meta.tournaments) {
  per[t.slug] = 0;
  vis[t.slug] = 0;
  for (const p of JSON.parse(read(`data/bank/${t.slug}.json`))) {
    for (const q of p.q) {
      qs.push({ ...q, r: p.r });
      per[t.slug]++;
      if (q.im) vis[t.slug]++;
    }
  }
}
const readme = read('README.md');
const reference = read('docs/REFERENCE.md');

test('the README headline counts the bank as it is', () => {
  const n = qs.length;
  const tu = qs.filter((q) => q.qt === 'tossup').length;
  const sa = qs.filter((q) => q.f === 'SA').length;
  assert.ok(readme.includes(`**Current question bank: ${fmt(n)} questions from ${meta.tournaments.length} sets** (${fmt(tu)} tossups / ${fmt(n - tu)} bonuses; ${fmt(sa)} short answer / ${fmt(n - sa)} multiple choice)`), `question counts are stale: ${FIX}`);
  const visual = qs.filter((q) => q.im);
  const images = visual.reduce((a, q) => a + q.im.length, 0);
  assert.ok(readme.includes(`including **${fmt(visual.length)} visual questions** whose figures (${fmt(images)} images)`), `visual counts are stale: ${FIX}`);
  const pg = qs.filter((q) => 'pg' in q).length;
  assert.ok(readme.includes(`and ${fmt(pg)} of those links open the packet`), `page-link count is stale: ${FIX}`);
});

test('the README subject table counts the bank as it is', () => {
  const rows = { Biology: 'bio', 'Earth & Space': 'ess', Physics: 'phys', Math: 'math', Chemistry: 'chem', Energy: 'energy' };
  for (const [name, key] of Object.entries(rows)) {
    const c = qs.filter((q) => q.s === key).length;
    assert.ok(readme.includes(`| ${name} | ${fmt(c)} |`), `${name} count is stale: ${FIX}`);
  }
});

test('docs/REFERENCE.md gives the right number of questions with no round number', () => {
  const unlabeled = qs.filter((q) => q.r == null).length;
  assert.ok(reference.includes(`(${fmt(unlabeled)} questions have no round number)`), `the Database's unlabeled count in docs/REFERENCE.md should be ${fmt(unlabeled)}`);
  assert.ok(reference.includes(`**Rounds still unlabeled on purpose** (${fmt(unlabeled)} questions)`), `Known limitations' unlabeled count should be ${fmt(unlabeled)}`);
});

test('docs/tournaments.md counts every tournament\'s questions and visual questions', () => {
  const doc = read('docs/tournaments.md');
  for (const t of meta.tournaments) {
    const v = vis[t.slug] ? fmt(vis[t.slug]) : '';
    assert.ok(doc.includes(`| ${t.name} | ${fmt(per[t.slug])} | ${v} |`), `${t.name}'s row is stale: ${FIX}`);
  }
  const nv = Object.values(vis).reduce((a, b) => a + b, 0);
  assert.ok(doc.includes(`| **Total (${meta.tournaments.length})** | **${fmt(qs.length)}** | **${fmt(nv)}** |`), `the total row is stale: ${FIX}`);
});
