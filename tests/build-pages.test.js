// tools/build-pages.js: a real HTML page for every set and packet (built at
// deploy), each with its content in the HTML and its canonical address, and
// a sitemap listing them all.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { build } = require('../tools/build-pages.js');

// The pages are built one tournament after another; each set's packets must
// also be numbered as the live set page numbers them (a sort order cached
// from the first tournament once put later sets' packets out of order).
test('every set and packet gets a page, listed in the sitemap, its packets numbered as the live pages do', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sbreader-pages-'));
  try {
    fs.copyFileSync(path.join(__dirname, '..', 'sitemap.xml'), path.join(out, 'sitemap.xml'));
    fs.copyFileSync(path.join(__dirname, '..', 'set-list.html'), path.join(out, 'set-list.html'));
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
    // The Set List in the deployed copy links these pages (its canonical
    // addresses), not set?set=<slug>.
    assert.match(fs.readFileSync(path.join(out, 'set-list.html'), 'utf8'), /id="set-metadata-list" data-set-pages="static"/);
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
    assert.strictEqual((sitemap.match(/<loc>[^<]*\/sets\//g) || []).length, r.urls);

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
