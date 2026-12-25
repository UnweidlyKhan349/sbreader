// tools/build-pages.js: a real HTML page for every set and packet (built at
// deploy), each with its content in the HTML and its canonical address, and
// a sitemap listing them all.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { build, duplicateCanonicals, pageDates } = require('../tools/build-pages.js');

// The pages are built one tournament after another; each set's packets must
// also be numbered as the live set page numbers them (a sort order cached
// from the first tournament once put later sets' packets out of order).
test('every set and packet gets a page, listed in the sitemap, its packets numbered as the live pages do', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sbreader-pages-'));
  try {
    fs.copyFileSync(path.join(__dirname, '..', 'sitemap.xml'), path.join(out, 'sitemap.xml'));
    const r = build(out);
    const root = path.join(__dirname, '..');
    const meta = JSON.parse(fs.readFileSync(path.join(root, 'data', 'meta.json'), 'utf8'));
    assert.strictEqual(fs.readdirSync(path.join(out, 'sets')).length, meta.tournaments.length);
    const set = fs.readFileSync(path.join(out, 'sets', 'lost-3-ms', 'index.html'), 'utf8');
    assert.match(set, /<link rel="canonical" href="https:\/\/sbreader\.org\/sets\/lost-3-ms\/" \/>/);
    assert.match(set, /<base href="\/" \/>/);
    assert.match(set, /id="setPage" data-set="lost-3-ms"/);
    assert.strictEqual((set.match(/<h1[\s>]/g) || []).length, 1);
    const packet = fs.readFileSync(path.join(out, 'sets', 'lost-3-ms', '1.html'), 'utf8');
    assert.match(packet, /data-set="lost-3-ms" data-packet="1"/);
    assert.match(packet, /class="packet-question"/);
    assert.match(packet, /ANSWER: /);
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
    assert.strictEqual((sitemap.match(/<loc>[^<]*\/sets\//g) || []).length, r.urls);
    // With no earlier deploy to compare with, no page claims a date.
    assert.doesNotMatch(sitemap, /\/sets\/[^<]*<\/loc><lastmod>/);
    const dates = JSON.parse(fs.readFileSync(path.join(out, 'page-dates.json'), 'utf8'));
    assert.strictEqual(Object.keys(dates).length, r.urls);
    // The Set List has every set's row and link in its HTML, newest first.
    const list = fs.readFileSync(path.join(out, 'set-list.html'), 'utf8');
    const linked = [...list.matchAll(/<td><a href="sets\/([^"/]+)\/">/g)].map((m) => m[1]);
    assert.deepStrictEqual([...linked].sort(), meta.tournaments.map((t) => t.slug).sort());
    const dateOf = new Map(meta.tournaments.map((t) => [t.slug, t.date || '']));
    assert.ok(linked.every((s, i) => !i || dateOf.get(linked[i - 1]) >= dateOf.get(s)), 'newest first');
    assert.match(list, /spinner-border d-none" id="spinner"/);
    // DAST 2's first packet is DAST 1's first packet asked again: its page
    // names DAST 1's as the canonical address and stays out of the sitemap.
    const copy = fs.readFileSync(path.join(out, 'sets', 'dast-2', '1.html'), 'utf8');
    assert.match(copy, /<link rel="canonical" href="https:\/\/sbreader\.org\/sets\/dast1\/1" \/>/);
    assert.ok(!sitemap.includes('/sets/dast-2/1<'));
    assert.ok(sitemap.includes('/sets/dast1/1<'));
    assert.ok(r.copies > 0);
    // The set and packet pages show the packet's wording where the bank
    // changed the words (data/packet-wording/): BASH 2025's integral toss-up
    // reads as the packet printed it, not in the notation Play shows.
    const bash = fs.readdirSync(path.join(out, 'sets', 'bash-2025')).map((f) => fs.readFileSync(path.join(out, 'sets', 'bash-2025', f), 'utf8')).join('');
    assert.ok(bash.includes('What is the integral from 0 to 2 of the square root of open parenthesis 2x minus x'), 'the packet\'s wording');
    assert.ok(!bash.includes('What is ∫'), 'not the bank\'s notation');

    const scripts = ['data.js', 'play-common.js'].map((f) => fs.readFileSync(path.join(root, 'js', f), 'utf8'));
    for (const t of meta.tournaments) {
      // A fresh copy of the scripts for each set, as a browser has on its page.
      const win = vm.createContext({ console });
      win.window = win;
      scripts.forEach((code) => vm.runInContext(code, win));
      const { SBData, SBPlay } = win;
      const raw = JSON.parse(fs.readFileSync(path.join(root, 'data', 'bank', t.slug + '.json'), 'utf8'));
      SBData.meta = SBData.normalizeMeta(JSON.parse(JSON.stringify(meta)));
      SBData.questions = SBData.expandQuestions({ tournaments: [t] }, [{ slug: t.slug, packets: raw }]);
      const packets = SBPlay.packetsOf(t.slug);
      const html = fs.readFileSync(path.join(out, 'sets', t.slug, '1.html'), 'utf8');
      const title = html.match(/<title>([^<]*)<\/title>/)[1];
      assert.strictEqual(title, SBData.escapeHtml(`SBReader - ${t.name} ${packets[0].label}`), t.slug);
      const h1 = html.match(/<h1 class="visually-hidden" id="pageHeading">([^<]*)<\/h1>/)[1];
      assert.strictEqual(h1, SBData.escapeHtml(`${t.name} ${packets[0].label}`), t.slug);
    }
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

// A packet points to another only when at least half its questions are
// copies played there, and a chain ends at the page that is its own.
test('duplicateCanonicals: mostly-copied packets point to where their questions are played', () => {
  const pages = [
    { url: 'a/1', ids: [1, 2, 3, 4], removedIds: [] },
    { url: 'b/1', ids: [9], removedIds: [11, 12, 13] }, // 3 of 4 copied from a/1
    { url: 'c/1', ids: [20, 21, 22], removedIds: [31] }, // 1 of 4: its own page
    { url: 'd/1', ids: [], removedIds: [41, 42] }, // copies of b/1, which points on to a/1
  ];
  const aliases = { 11: 1, 12: 2, 13: 3, 31: 4, 41: 9, 42: 9 };
  const out = duplicateCanonicals(pages, aliases);
  assert.strictEqual(out.get('b/1'), 'a/1');
  assert.strictEqual(out.has('c/1'), false);
  assert.strictEqual(out.get('d/1'), 'a/1');
  assert.strictEqual(out.has('a/1'), false);
});

// The sitemap's dates: a page keeps its date while its words stay the same.
test('pageDates: only new pages and pages whose words changed get today\'s date', () => {
  const page = (url, body) => ({ url, title: url, body });
  const first = pageDates([page('a', '<p>one</p>'), page('b', '<p>two</p>')], null, '2026-12-24');
  assert.deepStrictEqual([first.a[1], first.b[1]], [null, null]);
  const next = pageDates([page('a', '<div class="x">one</div>'), page('b', '<p>three</p>'), page('c', 'new')], first, '2026-12-25');
  assert.deepStrictEqual([next.a[1], next.b[1], next.c[1]], [null, '2026-12-25', '2026-12-25']);
  const later = pageDates([page('b', '<p>three</p>'), page('c', 'new <img class="q" src="data/img/1.png">')], next, '2026-12-26');
  assert.deepStrictEqual([later.b[1], later.c[1]], ['2026-12-25', '2026-12-26']);
});
