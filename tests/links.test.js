// The finished site's links (tools/site-links.js; December 22, 2026): every
// link, file, picture and "#part" on every page the deploy makes must be
// there, and so must every file and section the README and docs link to.
// Links the scripts write while a page runs are tests/e2e/links.e2e.js's;
// whether a packet link's file holds the question is tools/link-check.js's,
// which needs the downloaded packets.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { buildSite, checkSite, checkDocs } = require('../tools/site-links.js');

const DATA = path.join(__dirname, '..', 'data');

test('no link on the finished site is broken', () => {
  const dir = buildSite();
  try {
    const { problems, pages } = checkSite(dir);
    assert.ok(pages > 1000, 'the set and packet pages were built');
    assert.deepStrictEqual(problems, []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("no link between the README's and docs' files and sections is broken", () => {
  assert.deepStrictEqual(checkDocs().problems, []);
});

test('every question, played or not, has a link to its source', () => {
  const bad = [];
  for (const d of ['bank', 'removed']) for (const f of fs.readdirSync(path.join(DATA, d))) {
    const j = JSON.parse(fs.readFileSync(path.join(DATA, d, f), 'utf8'));
    if (!Array.isArray(j)) continue;
    for (const p of j) for (const q of p.q || []) {
      let ok = false;
      try { ok = /^https?:$/.test(new URL(q.u || p.u).protocol); } catch (e) { /* none, or not an address */ }
      if (!ok) bad.push(`${d}/${f} ${q.i}`);
    }
  }
  assert.deepStrictEqual(bad, []);
});
