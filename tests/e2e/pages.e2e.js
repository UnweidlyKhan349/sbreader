// Every page loads without errors or failed requests, and doesn't scroll
// sideways on a phone.
const test = require('node:test');
const assert = require('node:assert');
const { chromium, startServer, newContext, openPage } = require('./helpers');

const PAGES = ['', 'about', 'tips', 'solo', 'multiplayer', 'database', 'database?answer=mitochondria', 'set-list', 'sets/lost-3-hs/', 'sets/lost-3-ms/10', 'frequency-list', 'frequency-list/biology', 'login', 'signup', 'forgot-password', 'account', 'stats', 'graphs', 'stars', 'edit-profile', 'edit-password', 'offline'];

let server; let browser;
test.before(async () => { server = await startServer(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); await server.close(); });

// Both widths, every page, four pages at a time.
for (const width of [1300, 390]) {
  test(`every page loads cleanly at ${width} px`, async () => {
    const ctx = await newContext(browser, { viewport: { width, height: 800 } });
    const check = async (path) => {
      const page = await ctx.newPage();
      const problems = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('response', (r) => { if (r.status() >= 400 && !/supabase/.test(r.url())) problems.push(`${r.status()} ${r.url()}`); });
      page.on('dialog', (d) => d.dismiss());
      const res = await page.goto(server.url + path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      assert.strictEqual(res.status(), 200, path);
      assert.deepStrictEqual(problems, [], path);
      assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${path} scrolls sideways`);
      await page.close();
    };
    const queue = PAGES.slice();
    await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await check(queue.shift()); }));
    await ctx.close();
  });
}

test('an unknown address gets the 404 page', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const res = await page.goto(server.url + 'no-such-page');
  assert.strictEqual(res.status(), 404);
  assert.match(await page.title(), /Page Not Found/);
  await ctx.close();
});

test('a page older than the deployed version shows no alert and is not reloaded; a refresh gets the new one', async () => {
  // As a deploy leaves it: the page says it's "old" (tools/stamp-version.js)
  // while version.json already says "new".
  const ctx = await newContext(browser);
  let served = 'old';
  await ctx.route(/\/about$/, async (r) => {
    const res = await r.fetch();
    const body = (await res.text()).replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n<meta name="sb-version" content="${served}" />`);
    await r.fulfill({ response: res, body });
  });
  let checks = 0;
  await ctx.route(/\/version\.json/, (r) => { checks++; r.fulfill({ contentType: 'application/json', body: '{"version":"new"}' }); });
  const page = await ctx.newPage();
  let loads = 0;
  const dialogs = [];
  page.on('load', () => { loads++; });
  page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); d.accept(); });
  await page.goto(server.url + 'about', { waitUntil: 'networkidle' });
  await page.waitForTimeout(4000);
  assert.ok(checks >= 1, 'the page asked which version is deployed');
  assert.strictEqual(loads, 1, 'not reloaded');
  assert.deepStrictEqual(dialogs, []);
  // Refreshing is what brings the new version.
  served = 'new';
  await page.reload({ waitUntil: 'networkidle' });
  assert.strictEqual(await page.getAttribute('meta[name="sb-version"]', 'content'), 'new');
  assert.deepStrictEqual(dialogs, []);
  await ctx.close();
});

test('the Database filters work from the keyboard and say whether they are on', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(server.url + 'database', { waitUntil: 'load' });
  await page.waitForSelector('#subjectChips button.chip', { timeout: 60000 });
  const chip = page.locator('#subjectChips button.chip').first();
  assert.strictEqual(await chip.getAttribute('aria-pressed'), 'false');
  await chip.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('#subjectChips button.chip').getAttribute('aria-pressed') === 'true');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('#subjectChips button.chip').getAttribute('aria-pressed') === 'false');
  await ctx.close();
});

test('copied math pastes as x^2, x_1 and CO2, not x2 and x1', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(server.url + 'tips', { waitUntil: 'networkidle' });
  await page.addScriptTag({ url: server.url + 'js/data.js' });
  const copy = (html, white) => page.evaluate(([h, w]) => {
    const p = document.createElement('p');
    p.innerHTML = h;
    if (w) p.style.whiteSpace = w;
    document.body.appendChild(p);
    const range = document.createRange();
    range.selectNodeContents(p);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    const data = new DataTransfer();
    document.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
    p.remove();
    return { text: data.getData('text/plain'), html: data.getData('text/html') };
  }, [html, white]);
  const render = (s) => page.evaluate((t) => SBData.renderMathHTML(t), s);
  for (const s of ['x^2 + y^2', 'x_1 + x_2', 'K_c', 'e^(i*pi)', 'S_(n-1)', 'x^3y', '2^(2^2)', 'H^+', 'Fe^(2+)', '10^-3', 'n^α', 'e^(2x)']) {
    assert.strictEqual((await copy(await render(s))).text, s, s);
  }
  assert.strictEqual((await copy(await render('2H2O and CO2'))).text, '2H2O and CO2');
  const out = await copy(await render('Name: 1) x^2; 2) y_1'), 'pre-line');
  assert.strictEqual(out.text, 'Name: 1) x^2; 2) y_1');
  assert.match(out.html, /<sup>2<\/sup>/);
  // A word exponent running into the next letter keeps its parentheses.
  assert.strictEqual((await copy('x<sup>ab</sup>c')).text, 'x^(ab)c');
  await ctx.close();
});

test('phone layouts: the Set List fits, the frequency list heading and Play statline get the full width, the lobby checkbox stays on one line', async () => {
  const ctx = await newContext(browser, { viewport: { width: 360, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(server.url + 'set-list', { waitUntil: 'networkidle' });
  await page.waitForSelector('#set-metadata-list tr');
  assert.strictEqual(await page.evaluate(() => { const t = document.querySelector('.table-responsive'); return t.scrollWidth <= t.clientWidth; }), true, 'the Set List has no sideways scroll at 360 px');
  await page.goto(server.url + 'frequency-list/biology', { waitUntil: 'networkidle' });
  await page.waitForSelector('#frequency-list tr', { timeout: 30000 });
  assert.ok(await page.evaluate(() => document.getElementById('freqTitle').getBoundingClientRect().width > 0.8 * document.getElementById('freqPage').clientWidth), 'the heading is not squeezed beside the back link');
  await page.goto(server.url + 'multiplayer', { waitUntil: 'networkidle' });
  const label = await page.evaluate(() => { const l = document.querySelector('label[for="emptyRoomCheckbox"]'); return l.getBoundingClientRect().height / parseFloat(getComputedStyle(l).lineHeight); });
  assert.ok(label < 1.5, 'Show empty rooms is on one line');
  await page.goto(server.url + 'solo', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  await page.locator('#nextBtn').click();
  await page.waitForFunction(() => document.getElementById('questionInfo').textContent.trim());
  assert.ok(await page.evaluate(() => document.getElementById('questionMetadata').getBoundingClientRect().top >= document.getElementById('statline').getBoundingClientRect().bottom - 1), 'the source is under the statline');
  await ctx.close();
});

// Each set and packet has one address, sets/<slug>/ and sets/<slug>/<n>
// (since December 7, 2026): the Set List and the set pages link them, and
// the old set?set=<slug> and packet?set=<slug>&packet=<n> go on to them.
test('sets and packets have their own addresses, and the old set? and packet? addresses go on to them', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(server.url + 'set-list', { waitUntil: 'networkidle' });
  await page.waitForSelector('#set-metadata-list tr a');
  const hrefs = await page.$$eval('#set-metadata-list tr a', (as) => as.map((a) => a.getAttribute('href')));
  assert.ok(hrefs.length > 100 && hrefs.every((h) => /^sets\/[\w-]+\/$/.test(h)), hrefs.slice(0, 3).join(' '));
  await page.locator('#set-metadata-list tr a', { hasText: /^LOST 3 HS$/ }).click();
  await page.waitForURL(/\/sets\/lost-3-hs\/$/);
  await page.waitForSelector('#setPage tbody tr a');
  assert.strictEqual(await page.getAttribute('#setPage tbody tr a', 'href'), 'sets/lost-3-hs/1');
  await page.locator('#setPage tbody tr a').first().click();
  await page.waitForURL(/\/sets\/lost-3-hs\/1$/);
  await page.waitForSelector('.packet-question');
  assert.strictEqual(await page.locator('#setPage a', { hasText: 'LOST 3 HS' }).getAttribute('href'), 'sets/lost-3-hs/');
  assert.strictEqual(await page.title(), 'SBReader - LOST 3 HS ' + (await page.locator('#setPage .float-start').innerText()).match(/\((.*)\)/)[1]);
  for (const [from, to] of [['set?set=lost-3-hs', /\/sets\/lost-3-hs\/$/], ['packet?set=lost-3-ms&packet=10', /\/sets\/lost-3-ms\/10$/], ['set', /\/set-list$/]]) {
    await page.goto(server.url + from);
    await page.waitForURL(to);
  }
  await ctx.close();
});

// Analytics isn't loaded for the bot that claims to come from aocr.org
// (December 24, 2026); every other visit loads it.
test('the Google tag is left out only for visits from aocr.org', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  let tags = 0;
  page.on('request', (r) => { if (r.url().includes('googletagmanager.com/gtm.js?id=GTM-MHDN9VXB')) tags++; });
  for (const [referer, want] of [['https://www.aocr.org/', 0], ['https://aocr.org/', 0], [undefined, 1], ['https://www.google.com/', 1], ['https://notaocr.org/', 1]]) {
    tags = 0;
    await page.goto(server.url + 'about', { waitUntil: 'load', referer });
    assert.strictEqual(tags, want, String(referer));
  }
  await ctx.close();
});

// An old set? or packet? address goes on before anything is counted
// (December 24, 2026): the tag loads once, on the page's own address, which
// is told where the visitor came from; the aocr.org bot still isn't counted.
test('an old packet address counts as one visit, from where the visitor came', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const tags = [];
  page.on('request', (r) => { if (r.url().includes('googletagmanager.com/gtm.js')) tags.push(new URL(r.frame().url()).pathname); });
  for (const [from, referer, to, want] of [
    ['packet?set=lost-3-ms&packet=10', 'https://www.google.com/', '/sets/lost-3-ms/10', 1],
    ['set?set=lost-3-hs', 'https://www.google.com/', '/sets/lost-3-hs/', 1],
    ['packet?set=lost-3-ms&packet=10', undefined, '/sets/lost-3-ms/10', 1],
    ['packet?set=lost-3-ms&packet=10', 'https://www.aocr.org/', '/sets/lost-3-ms/10', 0],
  ]) {
    tags.length = 0;
    await page.goto(server.url + from, { referer }).catch(() => {});
    await page.waitForURL((u) => u.pathname === to);
    await page.waitForLoadState('load');
    assert.deepStrictEqual(tags, want ? [to] : [], `${from} from ${referer}`);
    assert.strictEqual(await page.evaluate(() => document.referrer), referer || '', `${from} from ${referer}`);
  }
  await ctx.close();
});

// A packet's page names each question's subject as the packet prints it,
// even where the bank files it under another (December 20, 2026): NSB
// Regionals set 1 round 1 prints toss-up 5 as Earth Science and toss-up 6 as
// General Science, which the bank files under Earth & Space and Chemistry.
// Exactly as printed, capitals included (December 22, 2026).
test('a packet page shows the subjects the packet prints', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(server.url + 'sets/nsb-regs/1', { waitUntil: 'networkidle' });
  await page.waitForSelector('.packet-question');
  const heads = await page.$$eval('.packet-question .q-text', (els) => els.map((e) => e.textContent.split('\n')[0]));
  assert.match(heads[8], /^5\. TOSS-UP EARTH SCIENCE (Short Answer|Multiple Choice)/, heads[8]);
  assert.match(heads[10], /^6\. TOSS-UP GENERAL SCIENCE /, heads[10]);
  assert.match(heads[0], /^1\. TOSS-UP BIOLOGY /, heads[0]);
  await ctx.close();
});

test('the navbar lights up only the current page: nothing on the home page, Frequency List on a subject list', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const active = () => page.$$eval('#navbar-navigation .active', (els) => els.map((e) => e.textContent.trim()));
  await page.goto(server.url, { waitUntil: 'load' });
  assert.deepStrictEqual(await active(), []);
  await page.goto(server.url + 'frequency-list/biology', { waitUntil: 'load' });
  assert.deepStrictEqual(await active(), ['Database', 'Frequency List']);
  await page.goto(server.url + 'solo', { waitUntil: 'load' });
  assert.deepStrictEqual(await active(), ['Play']);
  await ctx.close();
});

test('the Multiplayer lobby shows the Disconnected dialog when the connection drops, and closes it when it is back', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(server.url + 'multiplayer', { waitUntil: 'load' });
  await page.waitForSelector('#permanentRoomList li');
  await ctx.setOffline(true);
  await page.waitForFunction(() => document.getElementById('alert-modal').classList.contains('show'));
  assert.strictEqual(await page.textContent('#alert-modal-text'), 'Disconnected from server');
  assert.match(await page.textContent('#activeSummary'), /^You're offline\. Multiplayer needs an internet connection\.$/);
  // Go while offline: the dialog again, still in the lobby.
  await page.evaluate(() => SBSite.hideModal(document.getElementById('alert-modal')));
  await page.waitForFunction(() => !document.getElementById('alert-modal').classList.contains('show'));
  await page.click('#roomForm button[type=submit]');
  await page.waitForFunction(() => document.getElementById('alert-modal').classList.contains('show'));
  assert.doesNotMatch(page.url(), /room=/);
  await ctx.setOffline(false);
  await page.waitForFunction(() => !document.getElementById('alert-modal').classList.contains('show'));
  await ctx.close();
});

test('the navbar\'s Database and theme buttons show in full black (full white in Night) while their menu is open, as on QB Reader', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [theme, full] of [['light', 'rgb(0, 0, 0)'], ['dark', 'rgb(255, 255, 255)']]) {
    await page.goto(server.url + 'about', { waitUntil: 'networkidle' });
    await page.evaluate((t) => window.SBSite.setTheme(t), theme);
    for (const sel of ['nav a.dropdown-toggle', '#bd-theme']) {
      const t = page.locator(sel).first();
      await page.mouse.move(1, 500); await page.waitForTimeout(200);
      const rest = await t.evaluate((e) => getComputedStyle(e).color);
      await t.click(); await page.mouse.move(1, 500); await page.waitForTimeout(300);
      const open = await t.evaluate((e) => ({ color: getComputedStyle(e).color, show: e.classList.contains('show'), menu: e.parentElement.querySelector('.dropdown-menu').classList.contains('show') }));
      assert.ok(open.menu, sel + ' menu opened');
      assert.ok(open.show, sel + ' marked open');
      assert.strictEqual(open.color, full, `${theme} ${sel}: ${rest} -> ${open.color}`);
      assert.notStrictEqual(rest, full, sel + ' is not full colour at rest');
      await page.keyboard.press('Escape');
    }
  }
  await ctx.close();
});

test('on a phone, one tap works on what is under the open Database menu', async () => {
  const ctx = await newContext(browser, { viewport: { width: 390, height: 780 } });
  const page = await openPage(ctx, server.url + 'about');
  const openMenus = () => page.evaluate(() => [...document.querySelectorAll('.navbar .dropdown-menu')].map((m) => m.classList.contains('show')));
  await page.click('.navbar-toggler');
  await page.waitForTimeout(500);
  await page.click('.navbar [data-sb-dropdown] >> nth=0');
  assert.deepStrictEqual(await openMenus(), [true, false]);
  await page.click('#bd-theme');
  assert.deepStrictEqual(await openMenus(), [false, true]);
  await page.click('.navbar [data-sb-dropdown] >> nth=0');
  await page.click('#login-link');
  await page.waitForURL(/\/login$/, { timeout: 5000 });
  // From the keyboard a menu still closes when Tab leaves it.
  await page.click('.navbar-toggler');
  await page.waitForTimeout(500);
  await page.focus('.navbar [data-sb-dropdown] >> nth=0');
  await page.keyboard.press('ArrowDown');
  assert.deepStrictEqual(await openMenus(), [true, false]);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  assert.deepStrictEqual(await openMenus(), [false, false]);
  await ctx.close();
});

test("on a phone, Play's statline keeps its height whatever the numbers", async () => {
  for (const width of [320, 390, 430]) {
    const ctx = await newContext(browser, { viewport: { width, height: 780 } });
    const page = await openPage(ctx, server.url + 'solo');
    const heights = await page.evaluate(() => {
      const el = document.getElementById('statline');
      return ['0/0 with 0 questions seen |(0 pts, celerity: 0.000)', '0/1 with 1 question seen |(-4 pts, celerity: 0.000)', '123/45 with 200 questions seen |(-120 pts, celerity: 0.512)'].map((t) => {
        const [a, b] = t.split('|');
        el.firstChild.textContent = a; el.lastChild.textContent = b;
        return el.offsetHeight;
      });
    });
    assert.strictEqual(new Set(heights).size, 1, width + ': ' + heights);
    await ctx.close();
  }
});
