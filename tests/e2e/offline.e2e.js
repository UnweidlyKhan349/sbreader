// Offline, with the service worker on (sw.js; every other browser test
// blocks it): one visit to the home page saves the whole site, and then,
// with the network cut, every page opens, Play plays from the whole bank,
// the Database searches, the Multiplayer lobby says it needs a connection,
// and an address never saved gets the offline page instead of the
// browser's error. A bank only partly saved still plays, and says what's
// missing.
const test = require('node:test');
const assert = require('node:assert');
const { chromium, startServer, routeCdn } = require('./helpers');

let server; let browser; let base;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });
// (A server for each test, as each one's network is cut for good.)
test.beforeEach(async () => {
  server = await startServer();
  // WebKit doesn't say how fast the connection is, and a busy Mac's first
  // figures can come in slowly enough to put the rest off for another day
  // (sw.js, saveFigures): said here, as Chromium says it.
  if (process.env.SB_E2E_BROWSER === 'webkit') server.swStart = "Object.defineProperty(self.navigator, 'connection', { value: { effectiveType: '4g', downlink: 10, saveData: false } });\n";
  // Service workers need a secure context; js/site.js registers on localhost.
  base = server.url.replace('127.0.0.1', 'localhost');
});
test.afterEach(async () => { if (server) await server.close(); });

// Cuts the network: the server is gone, and the browser says it's
// offline. WebKit can't be put offline once a service worker runs (every page
// ends in "WebKit encountered an internal error"), so there the pages are
// only told so.
async function cutNetwork(ctx) {
  await server.close();
  server = null;
  if (process.env.SB_E2E_BROWSER === 'webkit') await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'onLine', { get: () => false }));
  else await ctx.setOffline(true);
}

async function workerContext() {
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  await routeCdn(ctx);
  // Nothing reaches Supabase or the PeerJS broker.
  await ctx.route(/supabase\.co|peerjs\.com/, (r) => r.abort());
  return ctx;
}

// Waits until the worker has saved every page and the given share of the
// bank's files.
async function visitAndSave(ctx, bankShare) {
  const page = await ctx.newPage();
  page.errors = [];
  // (WebKit reports a request that failed as an error of the page's, though
  // the page dealt with it: those are the network being cut.)
  page.on('pageerror', (e) => { if (!/^(Fetch API cannot load|FetchEvent\.respondWith received an error)/.test(e.name)) page.errors.push(`${e.name}: ${e.message}`); });
  await page.goto(base, { waitUntil: 'load' });
  // (The home page loads no question data of its own, so the bank's
  // addresses are worked out from meta.json here, as SBData.bankUrls does.)
  const meta = await page.evaluate(() => fetch('data/meta.json').then((r) => r.json()));
  const saved = (share) => page.evaluate(async ([want, tournaments]) => {
    const c = await caches.open('sbreader-v1');
    const keys = new Set((await c.keys()).map((r) => r.url));
    const pages = ['', 'solo', 'database', 'multiplayer', 'offline'].map((p) => location.origin + '/' + p);
    const bank = tournaments.map((t) => new URL('data/bank/' + t.slug + '.json' + (t.v ? '?v=' + t.v : ''), location.href).href);
    return pages.every((p) => keys.has(p)) && bank.filter((u) => keys.has(u)).length >= Math.floor(bank.length * want);
  }, [share, meta.tournaments]);
  const until = Date.now() + 120000;
  while (!(await saved(bankShare))) {
    assert.ok(Date.now() < until, 'the site was saved for offline use');
    await page.waitForTimeout(500);
  }
  return page;
}

// Play has counted every question it could load; if not, says what it waits for.
async function allCounted(page) {
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 })
    .catch(async (err) => {
      const state = await page.evaluate(() => ({ says: document.getElementById('matchCount').textContent, loaded: SBData.parts.size, of: SBData.meta && SBData.meta.tournaments.length, online: navigator.onLine }));
      throw new Error(`${err.message} ${JSON.stringify(state)}`);
    });
}

test('after one visit, the whole site works offline', async () => {
  const ctx = await workerContext();
  const page = await visitAndSave(ctx, 1);
  // On a fast connection the figures follow: every one a question uses.
  const figures = await page.evaluate(async () => {
    const meta = await (await fetch('data/meta.json')).json();
    const want = new Set();
    for (const t of meta.tournaments) for (const p of await (await fetch('data/bank/' + t.slug + '.json?v=' + t.v)).json()) for (const q of p.q) for (const im of q.im || []) want.add(im.f);
    return want.size;
  });
  const savedFigures = () => page.evaluate(async () => (await (await caches.open('sbreader-v1')).keys()).filter((r) => r.url.includes('/data/img/')).length);
  const until = Date.now() + 120000;
  while ((await savedFigures()) < figures) {
    assert.ok(Date.now() < until, 'the figures were saved');
    await page.waitForTimeout(500);
  }
  await cutNetwork(ctx);

  // Every page opens.
  for (const p of ['', 'about', 'tips', 'set-list', 'frequency-list', 'stars', 'login', 'set']) {
    const res = await page.goto(base + p, { waitUntil: 'load' });
    assert.strictEqual(res.status(), 200, p);
    // (asked in the page, waiting: Playwright's own page.title() says "Loading
    // <address>" when WebKit is still between two pages)
    await page.waitForFunction(() => /^SBReader - /.test(document.title), null, { timeout: 15000 }).catch(async (err) => { throw new Error(`/${p}: ${err.message} title: ${await page.title()}`); });
  }

  // Play: the whole bank, a question read, buzzed and graded.
  await page.goto(base + 'solo', { waitUntil: 'load' });
  await allCounted(page);
  assert.doesNotMatch(await page.locator('#matchCount').innerText(), /saved/);
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  assert.match(await page.locator('#qDisplay').innerText(), /TOSS-UP|BONUS/);
  await page.keyboard.press(' ');
  await page.keyboard.type('not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  assert.match(await page.locator('#revealBox').innerText(), /ANSWER:/);

  // The Database searches.
  await page.goto(base + 'database?answer=mitochondria', { waitUntil: 'load' });
  await page.waitForFunction(() => /^Showing \d+ of \d+ results/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });

  // The Multiplayer lobby says it needs a connection.
  await page.goto(base + 'multiplayer', { waitUntil: 'load' });
  await page.waitForFunction(() => /offline/.test(document.getElementById('activeSummary').textContent), null, { timeout: 20000 });

  // A packet page never opened: the saved packet page, at its address.
  await page.goto(base + 'sets/lost-3-hs/2', { waitUntil: 'load' });
  assert.match(page.url(), /\/sets\/lost-3-hs\/2$/);
  await page.waitForSelector('.packet-question', { timeout: 30000 });
  assert.match(await page.locator('#setPage').innerText(), /Packet 2 \(/);

  // Any other address never saved.
  await page.goto(base + 'no-such-page', { waitUntil: 'load' });
  await page.waitForFunction(() => /Offline/.test(document.title), null, { timeout: 15000 });
  assert.match(await page.locator('h1').innerText(), /You're offline/);

  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('offline with part of the bank saved, Play plays what is saved and says what is missing', async () => {
  // The tournaments from a to m never arrive.
  server.down = /\/data\/bank\/[a-m][^/]*\.json/;
  const ctx = await workerContext();
  const page = await visitAndSave(ctx, 1 / 3);
  await cutNetwork(ctx);
  await page.goto(base + 'solo', { waitUntil: 'load' });
  await allCounted(page);
  assert.match(await page.locator('#matchCount').innerText(), /\d+ tournaments aren't saved on this device/);
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  assert.match(await page.locator('#qDisplay').innerText(), /TOSS-UP|BONUS/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
