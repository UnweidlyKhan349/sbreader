// Every page at phone, tablet and computer sizes, logged out and logged in
// (against tests/e2e/fake-supabase.js): nothing may be wider than the screen
// or cut off, and no table may need a sideways scroll. (The check of December
// 25, 2026; what it found is in docs/REFERENCE.md, Mobile.) The computer's own font
// decides how wide the text is: CI's, DejaVu Sans, is one of the widest.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { chromium, startServer, newContext, openPage, joinRoom, untilReading, unfocus, routeCdn } = require('./helpers');

let server; let browser;
test.before(async () => { server = await startServer(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); await server.close(); });

const SIZES = [[320, 568], [360, 640], [390, 844], [576, 800], [600, 800], [768, 1024], [844, 390], [992, 700], [1024, 768], [1200, 800], [1440, 900], [1920, 1080]];

// What's wrong with the page's layout as it stands: wider than the window,
// tables that scroll sideways, subject boxes on two lines.
const problems = (page) => page.evaluate(() => {
  const out = [];
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W) out.push(`the page is ${document.documentElement.scrollWidth - W} px too wide`);
  document.querySelectorAll('.table-responsive').forEach((t) => { if (t.clientWidth && t.scrollWidth > t.clientWidth) out.push(`a table is ${t.scrollWidth - t.clientWidth} px too wide`); });
  document.querySelectorAll('.btn-subject, #subjectChips .chip').forEach((b) => { if (b.clientHeight > 45) out.push(`"${b.textContent.trim()}" is on two lines`); });
  document.querySelectorAll('.q-card').forEach((c) => { if (c.scrollWidth > c.clientWidth) out.push(`the card of question ${c.dataset.qid} is ${c.scrollWidth - c.clientWidth} px too narrow`); });
  // A number in a table split over two lines, and the question's source
  // squeezed beside the score (both January 2, 2027).
  document.querySelectorAll('td, th[scope=row]').forEach((c) => { if (/^\d+$/.test(c.textContent.trim()) && c.getClientRects().length) { const r = document.createRange(); r.selectNodeContents(c); if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) out.push(`the number ${c.textContent.trim()} is on two lines`); } });
  const source = document.getElementById('questionMetadata');
  if (source && source.clientWidth && source.clientWidth < 200) out.push(`the question's source has only ${source.clientWidth} px`);
  return [...new Set(out)];
});
async function checkSizes(page, name) {
  const found = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(40);
    // The Graphs page's charts are redrawn a moment after the window changes
    // size. On a loaded machine that took longer than the wait above, and the
    // charts were measured at an earlier window's width (December 27, 2026).
    // One that never fits its box is still a fault.
    await page.waitForFunction(() => [...document.querySelectorAll('.chart-box > canvas')].every((c) => Math.abs(c.offsetWidth - c.parentElement.clientWidth) <= 1), null, { timeout: 5000, polling: 50 })
      .catch(() => found.push(`${name} at ${width} x ${height}: a chart doesn't fit its box`));
    (await problems(page)).forEach((x) => found.push(`${name} at ${width} x ${height}: ${x}`));
  }
  return found;
}

test('logged out, every page fits every screen size', async () => {
  const ctx = await newContext(browser);
  const found = [];
  const pages = ['', 'about', 'tips', 'set-list', 'frequency-list/', 'frequency-list/chemistry', 'offline', 'no-such-page', 'login', 'signup', 'forgot-password', 'stats', 'graphs', 'stars',
    'play', 'multiplayer', 'database', 'sets/nsb-regs/', 'sets/mira-loma-question-database/', 'sets/lost-2/13'];
  const next = async () => {
    for (let p = pages.shift(); p !== undefined; p = pages.shift()) {
      const page = await openPage(ctx, server.url + p);
      if (p.startsWith('sets/')) await page.waitForSelector('#setPage td, #setPage .q-text', { timeout: 30000 });
      if (p === 'database') await page.waitForFunction(() => /seconds/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
      found.push(...await checkSizes(page, p || 'home'), ...page.errors);
      await page.close();
    }
  };
  await Promise.all([next(), next()]);
  assert.deepStrictEqual(found, []);
  await ctx.close();
});

test('logged in, the account, stats, graphs and starred pages fit every screen size', async () => {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await routeCdn(ctx);
  await ctx.addInitScript(() => {
    const T = ['MIT 2023', 'LOST 3 MS'];
    const S = ['chem', 'phys', 'bio', 'math', 'ess', 'energy'];
    window.__db = { user_settings: [], bookmarks: [], answers: [] };
    for (let i = 0; i < 240; i++) {
      window.__db.answers.push({ id: i + 1, user_id: 'user-1', question_id: [15671, 15673, 97040, 97050, 97060, 97051][i % 6] + (i % 7), result: ['correct', 'incorrect', 'correct', 'skipped'][i % 4],
        points: [4, -4, 4, 0][i % 4], celerity: [0.8, 0.5, 0.2, null][i % 4], subject: S[i % 6], qtype: i % 3 ? 'tossup' : 'bonus', format: i % 2 ? 'SA' : 'MC', tournament: T[i % 2], mode: i % 2 ? 'solo' : 'mp', created_at: new Date(2026, 10, 1 + (i % 28), 12).toISOString() });
    }
    // Questions with very long words among them.
    localStorage.setItem('sb_bookmarks_v1', JSON.stringify([69755, 23457, 99092, 12449, 115570, 115392]));
  });
  await ctx.addInitScript(fs.readFileSync(path.join(__dirname, 'fake-supabase.js'), 'utf8').replace("username: 'Tester'", `username: '${'W'.repeat(60)}'`));
  await ctx.route(/supabase-js@/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await ctx.route(/supabase\.co/, (r) => r.abort());
  const found = [];
  for (const p of ['account', 'edit-profile', 'edit-password', 'graphs', 'stars', 'stats']) {
    const page = await openPage(ctx, server.url + p);
    await page.waitForFunction(() => window.SBAccount && SBAccount.user());
    if (p === 'stars') await page.waitForFunction(() => document.querySelectorAll('.q-card').length === 6, null, { timeout: 60000 });
    if (p !== 'stats') found.push(...await checkSizes(page, p));
    else {
      await page.waitForSelector('#subject-stats tbody tr');
      for (const tab of await page.$$eval('#stats-tab .nav-link', (xs) => xs.map((x) => x.id))) {
        await page.click('#' + tab);
        found.push(...await checkSizes(page, tab));
      }
    }
    found.push(...page.errors);
    await page.close();
  }
  assert.deepStrictEqual(found, []);
  await ctx.close();
});

test('Play: a game fits a phone, however long the answer typed, and a window made narrow closes the settings', async () => {
  const ctx = await newContext(browser, { viewport: { width: 1100, height: 800 } });
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  const settings = () => page.locator('#generalSettings').isVisible();
  // Before the first question they stay open, above it.
  await page.setViewportSize({ width: 800, height: 1100 });
  assert.strictEqual(await settings(), true);
  await page.setViewportSize({ width: 1100, height: 800 });
  await unfocus(page);
  await page.keyboard.press('n');
  await page.waitForFunction(() => !document.getElementById('buzzBtn').disabled, null, { timeout: 20000 });
  assert.strictEqual(await settings(), true, 'beside the question on a wide screen');
  await page.setViewportSize({ width: 800, height: 1100 });
  // not above it on a narrow one
  await page.waitForSelector('#generalSettings', { state: 'hidden', timeout: 5000 });
  await page.keyboard.press(' ');
  await page.waitForSelector('#answerInput:visible');
  await page.keyboard.type('w'.repeat(150));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  assert.deepStrictEqual(await checkSizes(page, 'play'), []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Multiplayer: one very long word, typed as an answer or in the chat, doesn\'t widen anyone\'s page; a player\'s stats open on screen on a phone held sideways', async () => {
  const ctx = await newContext(browser);
  const room = 'layout' + Math.random().toString(36).slice(2, 8);
  const a = await joinRoom(ctx, server.url, room);
  const g = await joinRoom(ctx, server.url, room);
  await unfocus(a);
  await a.keyboard.press('n');
  await untilReading(a, g);
  await unfocus(g);
  await g.keyboard.press(' ');
  await g.waitForSelector('#mpAnswerInput:visible');
  await g.keyboard.type('w'.repeat(150));
  await a.waitForFunction(() => /w{150}/.test(document.getElementById('mpHistory').textContent));
  assert.deepStrictEqual([...await checkSizes(a, 'while it\'s typed'), ...await checkSizes(g, 'for the player')], []);
  await g.keyboard.press('Enter');
  await unfocus(a);
  await a.keyboard.press('Enter');
  await a.waitForSelector('#mpChatInput:visible');
  await a.keyboard.type('x'.repeat(200));
  await a.keyboard.press('Enter');
  await g.waitForFunction(() => /x{200}/.test(document.getElementById('mpHistory').textContent));
  assert.deepStrictEqual([...await checkSizes(a, 'after'), ...await checkSizes(g, 'for the others')], []);
  for (const [width, height] of [[320, 568], [667, 375], [844, 390], [1024, 768]]) {
    await a.setViewportSize({ width, height });
    if (width < 992 && !await a.locator('.mp-player-row.user-score').isVisible()) await a.click('#mpSettingsBtn');
    await a.locator('.mp-player-row.user-score').click({ position: { x: 20, y: 10 } });
    await a.waitForSelector('.custom-popover.show');
    const x = await a.evaluate(() => { const r = document.querySelector('.custom-popover').getBoundingClientRect(); return [r.left >= 0, r.right <= document.documentElement.clientWidth, r.top + window.scrollY >= 0]; });
    assert.deepStrictEqual(x, [true, true, true], `the stats at ${width} x ${height}`);
    await a.keyboard.press('Escape');
    await a.waitForSelector('.custom-popover', { state: 'hidden' });
  }
  assert.deepStrictEqual([...a.errors, ...g.errors], []);
  await ctx.close();
});

test('a visual bonus on a phone, in Play and Multiplayer: the figure fits, and a tap opens it larger, all of it within reach', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await routeCdn(ctx);
  await ctx.addInitScript(fs.readFileSync(path.join(__dirname, 'fake-peer.js'), 'utf8'));
  await ctx.route(/peerjs\.min/, (r) => r.abort());
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript(() => localStorage.setItem('sb_bookmarks_v1', JSON.stringify([71143, 123045])));
  const check = async (page, panel, input, buzz, name) => {
    const figure = page.locator(`${panel} .q-figure`).first();
    await figure.waitFor({ timeout: 60000 });
    await page.waitForFunction((sel) => { const f = document.querySelector(sel); return f.complete && f.naturalWidth > 0; }, `${panel} .q-figure`);
    await page.locator(buzz).click();
    await page.waitForSelector(`${input}:visible`);
    for (const [width, height] of [[320, 568], [390, 844], [667, 375]]) {
      await page.setViewportSize({ width, height });
      assert.deepStrictEqual(await problems(page), [], `${name} at ${width} x ${height}`);
      const before = await figure.boundingBox();
      assert.ok(before.x >= 0 && before.x + before.width <= width, `${name}: the figure fits at ${width} x ${height}`);
      await figure.tap();
      const open = page.locator('#sbLightbox img');
      await page.waitForFunction(() => { const i = document.querySelector('#sbLightbox img'); return i && i.complete && i.closest('.zoomed'); });
      const after = await open.boundingBox();
      assert.ok(after.width > before.width * 1.3, `${name} at ${width} x ${height}: opened ${after.width} px wide, from ${before.width}`);
      const reach = await page.evaluate(() => {
        const box = document.getElementById('sbLightbox'); const img = box.querySelector('img'); const x = box.querySelector('button');
        box.scrollTo(0, 0); const a = img.getBoundingClientRect();
        box.scrollTo(1e5, 1e5); const z = img.getBoundingClientRect(); const c = x.getBoundingClientRect();
        return [a.left >= 0, a.top >= 0, z.right <= window.innerWidth + 1, z.bottom <= window.innerHeight + 1, c.right <= window.innerWidth && c.top >= 0];
      });
      assert.deepStrictEqual(reach, [true, true, true, true, true], `${name} at ${width} x ${height}: each edge, and the ✕`);
      await page.locator('.lightbox-close').tap();
      await page.waitForSelector('#sbLightbox', { state: 'detached' });
    }
    assert.deepStrictEqual(page.errors, []);
  };
  // The same two questions in both: a few figures' files are too small to
  // open any larger.
  // (A link to the starred questions starts the first one by itself.)
  await check(await openPage(ctx, server.url + 'play?mode=starred'), '#questionPanel', '#answerInput', '#buzzBtn', 'Play');
  const room = await joinRoom(ctx, server.url, 'visual' + Math.random().toString(36).slice(2, 8));
  await room.evaluate(() => { const all = SBData.filterQuestions; SBData.filterQuestions = (o) => all(o).filter((q) => [71143, 123045].includes(q.id)); });
  await room.waitForFunction(() => SBData.filterQuestions({}).length === 2, null, { timeout: 60000 });
  await room.locator('#mpNextBtn').click();
  await check(room, '#mpQuestionPanel', '#mpAnswerInput', '#mpBuzzBtn', 'Multiplayer');
  await ctx.close();
});
