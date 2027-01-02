// Play in a real browser: reading, buzzing, grading and the override, the
// history cards (k, t, quick double clicks), t on the question on screen,
// settings not kept across visits (but the reading speed), Space buzzing without opening a
// focused card, Clear all filters, Clear stats, and a dialog that leaves the
// Buzz button where it was.
const test = require('node:test');
const assert = require('node:assert');
const { chromium, startServer, newContext, openPage } = require('./helpers');

let server; let browser;
test.before(async () => { server = await startServer(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function freshPlay() {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  return { ctx, page };
}

test('a question can be buzzed, graded and overridden', async () => {
  const { ctx, page } = await freshPlay();
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  assert.match(await page.locator('#qDisplay').innerText(), /TOSS-UP|BONUS/);
  await page.keyboard.press(' ');
  assert.ok(await page.locator('#answerRow').isVisible(), 'the answer box opens on Space');
  await page.keyboard.type('definitely not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  assert.match(await page.locator('#revealBox').innerText(), /ANSWER:/);
  assert.doesNotMatch(await page.locator('#revealBox').innerText(), /Correct|Incorrect/, 'the grade is in the history, not under the answer');
  // The answer is kept in the history: "Incorrect definitely not the answer", with the override at its right.
  const line = page.locator('#questionLog > li.answer-line').first();
  assert.match(await line.innerText(), /^Incorrect definitely not the answer\s*Toggle Correct$/);
  await page.locator('#overrideBtn').click();
  assert.match(await line.innerText(), /^Correct definitely not the answer\s*Toggle Correct$/);
  assert.ok(await line.locator('.badge.bg-success').count() === 1, 'green once overridden');
  // The next question cards this one above its answer line, which stays.
  await page.keyboard.press('n');
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator('#questionLog > *').first().evaluate((x) => x.classList.contains('history-card')), true);
  // Toggle Correct is only on the current question: the past line has none.
  const past = page.locator('#questionLog > li.answer-line').first();
  assert.match(await past.innerText(), /^Correct definitely not the answer$/);
  assert.strictEqual(await page.locator('#questionLog .badge:text-is("Toggle Correct")').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('history cards: k opens the latest, two quick clicks leave it closed, t stars it', async () => {
  const { ctx, page } = await freshPlay();
  for (const k of ['n', 's', 'n']) { await page.keyboard.press(k); await page.waitForTimeout(400); }
  const card = page.locator('#questionLog .history-card').first();
  const open = () => card.locator('.card-container').evaluate((x) => x.classList.contains('show'));
  await page.keyboard.press('k'); await page.waitForTimeout(500);
  assert.strictEqual(await open(), true);
  await page.keyboard.press('k'); await page.waitForTimeout(500);
  const header = card.locator('.card-header-clickable');
  await header.click({ delay: 5 }); await header.click({ delay: 5 }); await page.waitForTimeout(600);
  assert.strictEqual(await open(), false, 'two quick clicks open then close it');
  await page.keyboard.press('t');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('sb_bookmarks_v1') || '[]').length), 1);
  await ctx.close();
});

test('the question on screen has no star; t stars the newest card', async () => {
  const { ctx, page } = await freshPlay();
  for (const k of ['n', 's', 'n', 's']) { await page.keyboard.press(k); await page.waitForTimeout(400); }
  const stars = () => page.evaluate(() => JSON.parse(localStorage.getItem('sb_bookmarks_v1') || '[]'));
  assert.strictEqual(await page.locator('#qDisplay .star-question').count(), 0, 'no star on the question over but not yet in the history');
  const card = await page.locator('#questionLog .history-card .star-question').first().getAttribute('data-qid');
  await page.keyboard.press('t');
  assert.deepStrictEqual(await stars(), [Number(card)]);
  await page.keyboard.press('t');
  assert.deepStrictEqual(await stars(), []);
  await ctx.close();
});

test('Play opens on the default settings every time, keeping only your reading speed', async () => {
  const { ctx, page } = await freshPlay();
  const all = await page.locator('#matchCount').innerText();
  await page.locator('#subjectButtons .btn-subject[data-subject="bio"]').click();
  await page.locator('#toggleRebuzz').click({ force: true });
  await page.locator('#rateSlider').fill('80');
  await page.reload();
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  assert.strictEqual(await page.locator('#matchCount').innerText(), all);
  assert.strictEqual(await page.locator('#toggleRebuzz').isChecked(), false);
  assert.strictEqual(await page.locator('#rateSlider').inputValue(), '80', 'your reading speed is kept');
  assert.strictEqual(await page.locator('#subjectButtons .btn-subject.active').count(), await page.locator('#subjectButtons .btn-subject').count());
  await ctx.close();
});

// Start works once the newest tournaments are in; the rest of the bank,
// held back here, is mixed in when it arrives.
test('Play starts on the newest tournaments while the rest of the bank downloads', async () => {
  const fs = require('fs');
  const path = require('path');
  const meta = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'meta.json'), 'utf8'));
  require('../../js/data.js');
  const first = new Set(globalThis.SBData.newestFirst(meta.tournaments).slice(0, globalThis.SBData.FIRST_FILES).map((t) => t.slug));
  const ctx = await newContext(browser);
  const held = [];
  let release = false;
  await ctx.route(/\/data\/bank\/[^/?]+\.json/, (route) => {
    const slug = new URL(route.request().url()).pathname.split('/').pop().replace(/\.json$/, '');
    if (release || first.has(slug)) route.continue(); else held.push(route);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.dismiss());
  await page.goto(server.url + 'play');
  // (the count shows with the first file, Start after the first few)
  await page.waitForFunction(() => /match your settings so far/.test(document.getElementById('matchCount').textContent) && !document.getElementById('nextBtn').disabled, null, { timeout: 60000 });
  assert.ok(held.length > 0, 'the older tournaments are still on their way');
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  assert.match(await page.locator('#qDisplay').innerText(), /TOSS-UP|BONUS/);
  release = true;
  held.splice(0).forEach((r) => r.continue());
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  const all = await page.evaluate(() => SBData.questions.length);
  assert.ok(all > 10000, 'the whole bank arrived');
  // The next question comes from the rebuilt queue, and play carries on.
  await page.keyboard.press('s');
  await page.waitForTimeout(400);
  await page.keyboard.press('n');
  await page.waitForTimeout(600);
  assert.match(await page.locator('#qDisplay').innerText(), /TOSS-UP|BONUS/);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('Space buzzes without toggling a card that was clicked earlier', async () => {
  const { ctx, page } = await freshPlay();
  for (const k of ['n', 's', 'n']) { await page.keyboard.press(k); await page.waitForTimeout(400); }
  const card = page.locator('#questionLog .history-card').first();
  await card.locator('.card-header-clickable').click(); await page.waitForTimeout(500);
  await card.locator('.star-question').click();
  await page.keyboard.press(' '); await page.waitForTimeout(400);
  assert.ok(await page.locator('#answerRow').isVisible(), 'Space buzzed');
  assert.ok(await card.locator('.card-container').evaluate((x) => x.classList.contains('show')), 'the card stayed open');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('sb_bookmarks_v1') || '[]').length), 1, 'the star stayed on');
  await ctx.close();
});

test('Clear stats starts the counts again; overriding the answer already shown leaves them at zero', async () => {
  const { ctx, page } = await freshPlay();
  const stats = () => page.locator('#statline').innerText();
  // Clear stats is never faded or off, even with nothing to clear (the owner, December 27, 2026).
  const clearIsOff = () => page.locator('#clearStats').evaluate((a) => a.classList.contains('disabled') || a.getAttribute('aria-disabled') === 'true');
  assert.strictEqual(await clearIsOff(), false, 'live with nothing to clear');
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  await page.keyboard.press(' ');
  await page.keyboard.type('definitely not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  assert.match(await stats(), /^0\/1 with 1 question seen/);
  assert.strictEqual(await clearIsOff(), false);
  await page.locator('#clearStats').click();
  assert.strictEqual(await stats(), '0/0 with 0 questions seen (0 pts, celerity: 0.000)');
  assert.strictEqual(await clearIsOff(), false, 'still live once there is nothing to clear');
  await page.locator('#overrideBtn').click();
  assert.match(await page.locator('#questionLog > li.answer-line').first().innerText(), /^Correct/);
  assert.strictEqual(await stats(), '0/0 with 0 questions seen (0 pts, celerity: 0.000)');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Clear all filters puts tournaments and rounds back and deselects every subject', async () => {
  const { ctx, page } = await freshPlay();
  const all = await page.locator('#matchCount').innerText();
  await page.locator('#subjectButtons .btn-subject[data-subject="bio"]').click();
  await page.evaluate(() => { const el = document.getElementById('roundMax'); el.value = 2; el.dispatchEvent(new Event('input')); });
  assert.notStrictEqual(await page.locator('#matchCount').innerText(), all);
  await page.locator('#clearFilters').click();
  assert.strictEqual(await page.locator('#matchCount').innerText(), all, 'no subject picked plays every subject');
  assert.strictEqual(await page.locator('#subjectButtons .btn-subject.active').count(), 0);
  await ctx.close();
});

test('history cards: the footer reads "Set / RR 3 / Toss-up 6 / Subject", links "Source | Report", one choice or item per line', async () => {
  const { ctx, page } = await freshPlay();
  const r = await page.evaluate(async () => {
    await SBData.load();
    const mc = SBData.questions.find((q) => q.choices && q.choices.W && q.num && SBData.roundLabelFor(q) && /^https?:/.test(q.sourceUrl || ''));
    const list = SBData.questions.find((q) => /: 1\. \S.* 2\. \S/.test(q.question || ''));
    const card = SBPlay.historyCard(mc);
    const listCard = SBPlay.historyCard(list);
    return {
      left: card.querySelector('.card-footer .text-muted').textContent,
      right: card.querySelector('.card-footer .float-end').textContent,
      expected: `${mc.tournament} / ${SBData.roundLabelFor(mc)} / ${SBData.qtypeLabel(mc)} ${mc.num} / ${SBData.subjectLabel(mc.subject)}`,
      rr: (() => { const q = Object.assign({}, mc, { roundLabel: 'Round Robin 3', tournament: 'MIT 2020' }); return SBPlay.historyCard(q).querySelector('.card-footer .text-muted').textContent; })(),
      choiceBreaks: card.querySelectorAll('.card-body br').length,
      listText: listCard.querySelector('.q-text, .card-body').innerText,
    };
  });
  assert.strictEqual(r.left, r.expected);
  assert.match(r.rr, /^MIT 2020 \/ RR 3 \/ (Toss-up|Bonus|Visual Bonus) \d+ \/ [^/]+$/);
  assert.match(r.right, /^Source \| Report/);
  assert.ok(r.choiceBreaks >= 3, 'W, X, Y, Z on their own lines');
  assert.match(r.listText, /\n1\. .*\n2\. /);
  await ctx.close();
});

test('on a phone, a history card footer that wraps keeps "Source | Report" inside it, on the right', async () => {
  const ctx = await newContext(browser, { viewport: { width: 390, height: 800 } });
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    await SBData.load();
    // A footer too long for one line at this width, as in NSBA1's.
    const q = SBData.questions.find((x) => x.tournament === 'NSBA1' && x.qtype === 'bonus' && x.num >= 10 && /^https?:/.test(x.sourceUrl || ''));
    const card = SBPlay.historyCard(q);
    document.getElementById('questionLog').prepend(card);
    card.querySelector('.card-container').classList.add('show');
    const footer = card.querySelector('.card-footer').getBoundingClientRect();
    const where = card.querySelector('.card-footer .text-muted').getBoundingClientRect();
    const links = card.querySelector('.card-footer-links').getBoundingClientRect();
    return { footer: [footer.top, footer.bottom, footer.right], where: where.bottom, links: [links.top, links.bottom, links.right] };
  });
  assert.ok(r.links[0] >= r.where - 1, 'the links are on a line of their own');
  assert.ok(r.links[1] <= r.footer[1], `the links end inside the footer (${r.links[1]} > ${r.footer[1]})`);
  assert.ok(r.footer[2] - r.links[2] < 30, 'the links sit on the right');
  await ctx.close();
});

test('q is listed among the shortcuts, and flips I was wrong / I was right in Play', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'play');
  assert.match(await page.locator('body').innerText(), /q = toggle correct/);
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  await page.keyboard.press('n');
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await page.waitForSelector('#answerInput:visible');
  await page.keyboard.type('zzzz not the answer');
  await page.keyboard.press('Enter');
  const stat = () => page.locator('#statline').innerText();
  await page.waitForFunction(() => /^0\/1 /.test(document.getElementById('statline').innerText));
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('q');
  await page.waitForFunction(() => /^1\/0 /.test(document.getElementById('statline').innerText));
  await page.keyboard.press('q');
  await page.waitForFunction(() => /^0\/1 /.test(document.getElementById('statline').innerText));
  assert.match(await stat(), /^0\/1 with 1 question seen/);
  await ctx.close();
});

test('n starts and goes on but never skips; s only skips', async () => {
  const { ctx, page } = await freshPlay();
  const mode = () => page.evaluate(() => document.getElementById('nextBtn').dataset.mode);
  const press = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(400); };
  await press('s');
  assert.strictEqual(await mode(), 'start', 's does not start a session');
  await press('n');
  assert.strictEqual(await mode(), 'skip', 'n starts');
  const first = await page.locator('#questionInfo').innerText();
  await press('n');
  assert.strictEqual(await mode(), 'skip', 'n does not skip a question being read');
  assert.strictEqual(await page.locator('#revealBox').isVisible(), false);
  await press('s');
  assert.strictEqual(await mode(), 'next', 's skips');
  assert.match(await page.locator('#revealBox').innerText(), /ANSWER:/);
  // A skip is a question seen, not an incorrect one.
  assert.match(await page.locator('#statline').innerText(), /^0\/0 with 1 question seen \(0 pts/);
  assert.strictEqual(await page.locator('#qDisplay .star-question').count(), 0, 'no star on the question on screen');
  await press('s');
  assert.strictEqual(await mode(), 'next', 's does not start the next question');
  assert.strictEqual(await page.locator('#questionInfo').innerText(), first);
  assert.strictEqual(await page.locator('#questionLog .history-card').count(), 0);
  await press('n');
  assert.strictEqual(await mode(), 'skip', 'n goes on once the question is over');
  assert.strictEqual(await page.locator('#questionLog .history-card').count(), 1);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('with rebuzzes on, the timer is back at 0 after a wrong interrupt', async () => {
  const { ctx, page } = await freshPlay();
  await page.locator('#toggleRebuzz').check({ force: true });
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(500);
  await page.keyboard.press(' ');
  await page.waitForSelector('#answerInput:visible');
  await page.waitForTimeout(700);
  const timer = () => page.evaluate(() => document.getElementById('timerFace').textContent + document.getElementById('timerFraction').textContent);
  assert.match(await timer(), /^[89]\.\d$/, 'the answer clock is running');
  await page.keyboard.type('zzzz not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.strictEqual(await page.evaluate(() => document.getElementById('nextBtn').dataset.mode), 'skip', 'the question reads on');
  assert.strictEqual(await timer(), '0.0');
  await ctx.close();
});

// A message on the page (not a browser alert, since January 2, 2027), closed with OK.
async function says(page, text) {
  await page.waitForSelector('#alert-modal.show');
  assert.strictEqual(await page.textContent('#alert-modal-text'), text);
  await page.click('#alert-modal-close');
  await page.waitForSelector('#alert-modal', { state: 'hidden' });
}

test('Starred Questions: a near miss just says Close; with every star gone, n says so and the question stays', async () => {
  const { ctx, page } = await freshPlay();
  // One starred question with a one-word key, so "key + more" is a near miss.
  const q = await page.evaluate(() => {
    const one = SBData.questions.find((x) => x.format === 'SA' && /^[A-Z]{6,12}$/.test(x.answer.text) && !x.answer.accept.length && !x.answer.reject.length && !x.visual);
    localStorage.setItem('sb_bookmarks_v1', JSON.stringify([one.id]));
    return { id: one.id, key: one.answer.text };
  });
  const alerts = [];
  page.on('dialog', (d) => alerts.push(d.message()));
  await page.goto(server.url + 'play?mode=starred', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.getElementById('nextBtn').dataset.mode === 'skip', null, { timeout: 60000 });
  await page.keyboard.press(' ');
  await page.waitForSelector('#answerInput:visible');
  await page.keyboard.type(q.key.toLowerCase() + ' zzzz');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  assert.strictEqual(await page.locator('#questionLog > li.answer-line .close-hint').innerText(), 'Close');
  // The last star goes (as from the card's star, or the Starred Questions page).
  await page.evaluate((id) => SBData.bookmarks.remove(id), q.id);
  const shown = await page.locator('#qDisplay').innerText();
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  assert.ok(await page.locator('#nextBtn').isEnabled(), 'Next stays on with no starred question left');
  assert.match(await page.locator('#starredInfo').innerText(), /^No starred questions\.$/);
  await page.keyboard.press('n');
  await says(page, 'No starred questions.');
  assert.ok(shown.length > 20 && await page.locator('#qDisplay').innerText() === shown, 'the question stays on screen');
  assert.match(await page.locator('#revealBox').innerText(), /ANSWER:/);
  // Starred again, n reads it once more.
  await page.evaluate((id) => SBData.bookmarks.add(id), q.id);
  await page.keyboard.press('n');
  await page.waitForTimeout(500);
  assert.strictEqual(await page.evaluate(() => document.getElementById('nextBtn').dataset.mode), 'skip');
  assert.deepStrictEqual(alerts, [], 'no browser alert');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('with nothing to play Next stays on, and it and n say why in a message on the page', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'play?mode=starred');
  const alerts = [];
  page.on('dialog', (d) => alerts.push(d.message()));
  const next = page.locator('#nextBtn');
  await page.waitForFunction(() => window.SBData && SBData.questions, null, { timeout: 60000 });
  await page.waitForSelector('#starredInfo:visible');
  await page.waitForTimeout(500);
  assert.ok(await next.isEnabled());
  assert.deepStrictEqual(alerts, [], 'none by itself');
  await next.click();
  await says(page, 'No starred questions.');
  await page.keyboard.press('n');
  await says(page, 'No starred questions.');
  assert.strictEqual(await page.locator('#qDisplay').innerText(), '');
  await page.locator('#setMode').selectOption('random');
  assert.ok(await next.isEnabled());
  // Random Questions with settings nothing matches: a tournament with no
  // round numbers, and only some of the rounds.
  await page.evaluate(() => {
    const t = SBData.meta.tournaments.find((x) => SBData.questions.every((q) => q.tSlug !== x.slug || q.round == null));
    const el = document.getElementById('tournamentSelect');
    el.setMultiValues([t.slug]);
    el.dispatchEvent(new Event('change'));
  });
  assert.doesNotMatch(await page.locator('#matchCount').innerText(), /^0 /, 'every round: its questions are in');
  await page.evaluate(() => { const el = document.getElementById('roundMax'); el.value = 2; el.dispatchEvent(new Event('input')); });
  assert.match(await page.locator('#matchCount').innerText(), /^0 questions match/);
  assert.ok(await next.isEnabled());
  await next.click();
  await says(page, 'No questions found');
  await page.keyboard.press('n');
  await says(page, 'No questions found');
  await page.locator('#setMode').selectOption('starred');
  assert.ok(await next.isEnabled());
  await page.evaluate(() => SBData.bookmarks.add(SBData.questions[0].id));
  await next.click();
  await page.waitForFunction(() => document.getElementById('nextBtn').dataset.mode === 'skip');
  assert.deepStrictEqual(alerts, [], 'no browser alert');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// The tournaments' list (UI audit of December 24, 2026): it keeps its width
// and place while it's searched, and stays inside the window, in front of the
// button bar (it stopped above the bar until December 27, 2026); its label and caret are both outlined while it's open.
for (const [name, width, height] of [['play', 320, 568], ['play', 992, 700], ['play', 1300, 520], ['database', 320, 568], ['database', 390, 844], ['database', 1300, 800]]) {
  test(`the tournaments' list on ${name} at ${width} x ${height} stays in the window, in front of the buttons, and doesn't move while it's searched`, async () => {
    const ctx = await newContext(browser, { viewport: { width, height } });
    const page = await openPage(ctx, server.url + name);
    await page.waitForFunction(() => /\(\d+\)/.test(document.querySelector('.dropdown-checklist-label').textContent), null, { timeout: 60000 });
    const at = () => page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
      return {
        menu: box(document.querySelector('.checkbox-menu')), search: box(document.querySelector('.checkbox-menu-tools input')),
        height: window.innerHeight,
        // Whatever is drawn at the list's bottom edge has to be the list.
        inFront: (() => { const el = document.querySelector('.checkbox-menu'); const r = el.getBoundingClientRect(); return [r.left + 20, r.right - 20].every((x) => el.contains(document.elementFromPoint(x, r.bottom - 4))); })(),
        page: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
        borders: [...document.querySelectorAll('.dropdown-checklist > button')].map((b) => [getComputedStyle(b).borderColor, getComputedStyle(b).color]),
      };
    });
    const inside = (m) => {
      assert.ok(m.menu.left >= 0 && m.menu.right <= m.page, JSON.stringify(m));
      assert.ok(m.scroll <= m.page, 'no sideways scrolling');
      assert.ok(m.menu.bottom <= m.height, 'inside the window');
      assert.ok(m.inFront, 'in front of the button bar');
    };
    for (const part of ['.dropdown-checklist-label', '.dropdown-checklist > .dropdown-toggle']) {
      await page.locator(part).click();
      await page.mouse.move(2, 2);
      await page.waitForTimeout(300);
      const open = await at();
      inside(open);
      open.borders.forEach(([border, text]) => assert.strictEqual(border, text, 'the label and the caret are outlined'));
      for (const typed of ['MIT 2026', 'zzzz']) {
        await page.keyboard.type(typed);
        const now = await at();
        assert.deepStrictEqual([now.menu.left, now.menu.right, now.search.left], [open.menu.left, open.menu.right, open.search.left]);
      }
      await page.locator(part).click();
      assert.ok(await page.locator('.checkbox-menu').isHidden());
    }
    await page.locator('.dropdown-checklist-label').click();
    await page.setViewportSize({ width: width === 320 ? 360 : width - 30, height });
    await page.waitForTimeout(100);
    inside(await at());
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('with the timer off, each question shows in full at once and waits for a buzz', async () => {
  const { ctx, page } = await freshPlay();
  await page.locator('#toggleTimer').uncheck({ force: true });
  await page.keyboard.press('n');
  await page.waitForTimeout(150);
  const full = await page.evaluate(() => document.getElementById('qDisplay').innerText.length);
  assert.ok(full > 40, 'the whole question is on screen');
  assert.strictEqual(await page.locator('#timer').isVisible(), false);
  await page.waitForTimeout(1500);
  assert.strictEqual(await page.locator('#revealBox').isVisible(), false, 'nothing ends it');
  await page.keyboard.press(' ');
  assert.ok(await page.locator('#answerRow').isVisible(), 'Space buzzes');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the Database\'s year slider: a press to the right of two handles sitting together moves the top of the range, to the left the bottom', async () => {
  // (Play's own year slider was removed on November 25, 2026; the two-handle
  // slider is the same code there, here and in the round sliders.)
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /seconds/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  const box = await page.locator('#yearSlider').boundingBox();
  const y = box.y + box.height / 2;
  const range = () => page.evaluate(() => [+document.getElementById('yearMin').value, +document.getElementById('yearMax').value]);
  const [first, last] = await range();
  // Drag the top handle all the way down onto the bottom one.
  await page.mouse.move(box.x + box.width - 8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 2, y, { steps: 8 });
  await page.mouse.up();
  assert.deepStrictEqual(await range(), [first, first]);
  // Click to the right of the pair: the top of the range comes there.
  await page.mouse.click(box.x + box.width / 2, y);
  const [lo, hi] = await range();
  assert.strictEqual(lo, first);
  assert.ok(hi > first + 5 && hi < last, `top moved (${hi})`);
  // The bottom handle dragged up onto the top one (it stops there): tied mid-way.
  await page.mouse.move(box.x + 8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 4, y, { steps: 8 });
  await page.mouse.up();
  const tied = await range();
  assert.deepStrictEqual(tied, [hi, hi], 'tied');
  await page.mouse.click(box.x + 10, y);
  const after = await range();
  assert.ok(after[0] < tied[0] && after[1] === tied[1], 'left of a tied pair moves the bottom');
  await ctx.close();
});

test('a past question\'s answer has no Toggle Correct, only the current one does', async () => {
  const { ctx, page } = await freshPlay();
  await page.keyboard.press('n'); await page.waitForTimeout(500);
  await page.keyboard.press(' ');
  await page.keyboard.type('zzzz not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator('#overrideBtn').isVisible(), true);
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('n'); await page.waitForTimeout(400);
  const line = page.locator('#questionLog > li.answer-line').first();
  assert.match(await line.innerText(), /^Incorrect zzzz not the answer$/);
  assert.strictEqual(await page.locator('#overrideBtn').isVisible(), false);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('with rebuzzes on, every wrong interrupt costs 4 (as in Multiplayer); a wrong answer after the reading costs nothing', async () => {
  const { ctx, page } = await freshPlay();
  await page.locator('#toggleRebuzz').check({ force: true });
  // slowest reading, so both buzzes come while it's still being read
  await page.evaluate(() => { const s = document.getElementById('rateSlider'); s.value = 0; s.dispatchEvent(new Event('input')); });
  await page.keyboard.press('n'); await page.waitForTimeout(300);
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press(' ');
    await page.waitForSelector('#answerInput:visible');
    await page.keyboard.type('zzzz not the answer');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    await page.locator('body').click({ position: { x: 5, y: 300 } });
  }
  assert.strictEqual(await page.evaluate(() => document.getElementById('nextBtn').dataset.mode), 'skip', 'still being read');
  await page.keyboard.press('s'); await page.waitForTimeout(300);
  assert.match(await page.locator('#statline').innerText(), /\(-8 pts/, 'two interrupts, -4 each');
  // I was right on the last answer: +4 for it, the earlier interrupt still -4.
  await page.locator('#overrideBtn').click();
  assert.match(await page.locator('#statline').innerText(), /\(0 pts/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone, Play opens with its settings showing and the first question folds them to the timer', async () => {
  const ctx = await newContext(browser, { viewport: { width: 390, height: 844 } });
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  assert.ok(await page.locator('#matchCount').isVisible(), 'the settings show before the first question');
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator('#matchCount').isVisible(), false, 'the first question folds them');
  assert.ok(await page.locator('#timer').isVisible(), 'the timer stays');
  await page.locator('#settingsBtn').click();
  assert.ok(await page.locator('#matchCount').isVisible(), 'the gear opens them again');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('"Report" comes after the answer: a selection from the question to the answer leaves it out, and lets go when the next question starts', async () => {
  const { ctx, page } = await freshPlay();
  await page.keyboard.press('n'); await page.waitForTimeout(500);
  await page.keyboard.press('s'); await page.waitForTimeout(500);
  const select = (end) => page.evaluate((endSel) => {
    const r = document.createRange();
    r.setStartBefore(document.getElementById('questionPanel'));
    r.setEndAfter(document.querySelector(endSel));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    return sel.toString();
  }, end);
  assert.ok(await page.locator('#revealBox .answer-report').count(), 'the answer line has its Report link');
  assert.doesNotMatch(await select('#revealBox .ans-text'), /Report/, 'the question and answer, without Report');
  assert.match(await select('#revealBox'), /ANSWER:[\s\S]*Report\s*$/, 'Report can be selected, after the answer');
  await page.keyboard.press('n'); await page.waitForTimeout(500);
  assert.strictEqual(await page.evaluate(() => getSelection().toString()), '', 'the selection is let go for the new question');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the page behind a dialog or a full-size figure does not scroll', async () => {
  const { ctx, page } = await freshPlay();
  await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '3000px'; document.body.appendChild(d); window.scrollTo(0, 100); });
  const y = () => page.evaluate(() => Math.round(window.scrollY));
  await page.evaluate(() => SBSite.alert('hi'));
  await page.mouse.move(300, 100); await page.mouse.wheel(0, 800); await page.waitForTimeout(400);
  assert.strictEqual(await y(), 100, 'not while the dialog is open');
  await page.locator('#alert-modal-close').click();
  await page.waitForFunction(() => document.body.style.overflow === '', null, { timeout: 2000 });
  await page.mouse.wheel(0, 300); await page.waitForTimeout(400);
  assert.ok(await y() > 100, 'and again once it closes');
  const before = await y();
  await page.evaluate(() => SBData.openLightbox('data:image/gif;base64,R0lGODlhAQABAAAAACw=', 'x'));
  await page.mouse.wheel(0, 500); await page.waitForTimeout(400);
  assert.strictEqual(await y(), before, 'not while a figure is open');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.evaluate(() => document.body.style.overflow), '');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('dialogs keep Tab inside and give focus back when they close; they open and close at once', async () => {
  const { ctx, page } = await freshPlay();
  const active = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.className) : ''; });
  const inModal = () => page.evaluate(() => !!(document.activeElement && document.activeElement.closest('#confirm-modal')));
  await page.locator('#nextBtn').focus();
  await page.evaluate(() => { SBSite.confirm('Sure?'); });
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    // (Not even the browser's own stop between the last control and the
    // first: from there Firefox went on to the page behind.)
    assert.strictEqual(await inModal(), true, 'Tab never leaves the dialog');
  }
  await page.keyboard.press('Shift+Tab');
  assert.strictEqual(await inModal(), true);
  await page.keyboard.press('Escape');
  assert.strictEqual(await active(), 'nextBtn', 'focus is back where it was');
  // No fade or slide either way, as on QB Reader: all there in the same
  // moment, and all gone.
  const moments = await page.evaluate(() => {
    const el = document.getElementById('confirm-modal');
    const look = () => {
      const bd = document.querySelector('.modal-backdrop');
      return [getComputedStyle(el).display, getComputedStyle(el).opacity, getComputedStyle(el.querySelector('.modal-dialog')).transform, bd && getComputedStyle(bd).opacity];
    };
    SBSite.confirm('Sure?');
    const open = look();
    SBSite.hideModal();
    return { open, closed: look() };
  });
  assert.deepStrictEqual(moments, { open: ['block', '1', 'none', '0.5'], closed: ['none', '1', 'none', null] });
  // A dialog shown again right away opens properly.
  await page.evaluate(() => { SBSite.alert('one'); SBSite.hideModal(); SBSite.alert('two'); });
  await page.waitForTimeout(500);
  assert.strictEqual(await page.evaluate(() => getComputedStyle(document.getElementById('alert-modal')).display), 'block');
  assert.strictEqual(await page.evaluate(() => document.querySelectorAll('.modal-backdrop').length), 1);
  await page.locator('#alert-modal-close').click();
  await page.waitForFunction(() => !document.querySelector('.modal-backdrop') && !document.body.classList.contains('modal-open') && document.body.style.overflow === '', null, { timeout: 2000 });
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('dropdowns from the keyboard: arrows step through the items, Esc gives focus back, Tab away closes them', async () => {
  const { ctx, page } = await freshPlay();
  const open = () => page.evaluate(() => !!document.querySelector('.navbar .dropdown-menu.show'));
  const active = () => page.evaluate(() => document.activeElement.textContent.trim());
  const toggle = page.locator('.navbar [data-sb-dropdown]').first(); // Database
  const items = await toggle.evaluate((t) => [...t.parentElement.querySelectorAll('.dropdown-item')].map((x) => x.textContent.trim()));
  const last = items[items.length - 1];
  assert.ok(items.length >= 2, String(items));
  await toggle.focus();
  await page.keyboard.press('ArrowDown');
  assert.strictEqual(await open(), true);
  assert.strictEqual(await active(), items[0]);
  await page.keyboard.press('ArrowDown');
  assert.strictEqual(await active(), items[1]);
  for (let i = 0; i < items.length; i++) await page.keyboard.press('ArrowDown');
  assert.strictEqual(await active(), last, 'stops at the last item');
  await page.keyboard.press('ArrowUp');
  assert.strictEqual(await active(), items[items.length - 2]);
  await page.keyboard.press('Escape');
  assert.strictEqual(await open(), false);
  assert.strictEqual(await active(), 'Database');
  await page.keyboard.press('ArrowUp');
  assert.strictEqual(await active(), last, 'from the toggle, ↑ goes to the last item');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  assert.strictEqual(await open(), false, 'closed once focus has left it');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the phone navbar slides open and shut', async () => {
  const ctx = await newContext(browser, { viewport: { width: 400, height: 800 } });
  const page = await openPage(ctx, server.url + 'about');
  const nav = () => page.evaluate(() => { const t = document.querySelector('.navbar-collapse'); return { cls: t.className, h: t.getBoundingClientRect().height }; });
  // Every frame of it, noted by the page itself: a slow machine is past the
  // slide by the time a test asks.
  await page.evaluate(() => {
    const t = document.querySelector('.navbar-collapse');
    window.__slide = [];
    const look = () => { if (t.classList.contains('collapsing')) window.__slide.push(t.getBoundingClientRect().height); requestAnimationFrame(look); };
    look();
  });
  await page.locator('[data-sb-collapse]').click();
  await page.waitForFunction(() => /\bcollapse show\b/.test(document.querySelector('.navbar-collapse').className));
  const full = await nav();
  const slide = await page.evaluate(() => window.__slide);
  assert.ok(slide.some((h) => h > 0 && h < full.h), 'on its way open');
  assert.match(full.cls, /\bcollapse show\b|\bshow\b/);
  assert.strictEqual(await page.locator('[data-sb-collapse]').getAttribute('aria-expanded'), 'true');
  await page.locator('[data-sb-collapse]').click();
  await page.waitForTimeout(500);
  assert.strictEqual((await nav()).h, 0);
  assert.strictEqual(await page.locator('[data-sb-collapse]').getAttribute('aria-expanded'), 'false');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a full-size figure keeps Tab on its ✕ and gives focus back to the figure when it closes; Enter opens one', async () => {
  const { ctx, page } = await freshPlay();
  // A figure as the question panel shows one.
  await page.evaluate(() => {
    const q = SBData.questions.find((x) => x.images && x.images.length);
    const strip = SBData.questionFigures(q);
    strip.id = 'testFigures';
    document.querySelector('main, body').prepend(strip);
  });
  const fig = page.locator('#testFigures img').first();
  assert.strictEqual(await fig.getAttribute('tabindex'), '0');
  await fig.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#sbLightbox');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  assert.strictEqual(await page.evaluate(() => document.activeElement.classList.contains('lightbox-close')), true, 'Tab stays on the ✕');
  await page.keyboard.press('Escape');
  assert.strictEqual(await page.locator('#sbLightbox').count(), 0);
  assert.strictEqual(await page.evaluate(() => document.activeElement === document.querySelector('#testFigures img')), true, 'focus is back on the figure');
  assert.strictEqual(await page.evaluate(() => document.body.style.overflow), '');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('an alert clicked outside or sent Esc stays open, without moving', async () => {
  const { ctx, page } = await freshPlay();
  await page.evaluate(() => SBSite.alert('hi'));
  const at = () => page.evaluate(() => JSON.stringify([SBSite.modalOpen(), document.querySelector('#alert-modal .modal-content').getBoundingClientRect()]));
  const before = await at();
  assert.match(before, /^\[true/);
  await page.mouse.click(10, 10);
  assert.strictEqual(await at(), before);
  await page.keyboard.press('Escape');
  assert.strictEqual(await at(), before);
  await page.locator('#alert-modal-close').click();
  assert.strictEqual(await page.evaluate(() => SBSite.modalOpen()), false);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// A dialog hides the page's scrollbar; the button bar fixed to the bottom of
// the screen is padded by the scrollbar's width like the page, so the Buzz
// button at its right end stays put (it moved sideways until December 17,
// 2026). Headless Chromium hides scrollbars unless told not to.
test('opening a dialog doesn\'t move the Buzz button', async () => {
  const shown = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const ctx = await newContext(shown);
    const page = await openPage(ctx, server.url + 'play');
    await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '3000px'; document.body.appendChild(d); });
    const x = () => page.evaluate(() => document.getElementById('buzzBtn').getBoundingClientRect().x);
    const bar = () => page.evaluate(() => window.innerWidth - document.documentElement.clientWidth);
    // WebKit without a screen lays its scrollbar over the page, whatever the
    // Mac's setting. There the room one takes is made by hand: 15 pixels off
    // the page's width, given back while the page can't scroll.
    if (!await bar()) {
      await page.evaluate(() => {
        const root = document.documentElement;
        const room = () => (getComputedStyle(document.body).overflowY === 'hidden' ? 0 : 15);
        Object.defineProperty(root, 'clientWidth', { get: () => window.innerWidth - room() });
        const fit = () => { root.style.width = (window.innerWidth - room()) + 'px'; };
        new MutationObserver(fit).observe(document.body, { attributes: true });
        fit();
        root.style.transform = 'translateX(0)'; // the button bar, fixed to the screen's edges, keeps to it too
      });
    }
    assert.ok(await bar() > 0, 'the page has a scrollbar');
    const before = await x();
    await page.evaluate(() => SBSite.alert('test'));
    await page.waitForSelector('.modal.show');
    assert.strictEqual(await x(), before);
    await ctx.close();
  } finally { await shown.close(); }
});

// Some old packets print three choices. None is made up (the owner, January 2, 2027).
test('a question with three choices shows no empty Z, and the next one shows its Z again', async () => {
  const fs = require('fs');
  const path = require('path');
  const bank = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'bank', 'science-bowl-subject-sets-1991-93.json'), 'utf8'));
  const all = bank.flatMap((p) => p.q);
  const three = all.find((q) => q.i === 126555);
  const four = all.find((q) => q.c && q.c.Z);
  const ctx = await newContext(browser);
  let served = false;
  await ctx.route(/\/data\/bank\/[^/?]+\.json/, (route) => {
    if (/aliases|index/.test(route.request().url())) return route.continue();
    const q = served ? [] : [three, four];
    served = true;
    return route.fulfill({ json: q.length ? [{ ...bank[0], q }] : [] });
  });
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  await page.locator('#nextBtn').click();
  const seen = {};
  for (let k = 0; k < 2; k++) {
    await page.waitForTimeout(500);
    await page.keyboard.press('s');
    await page.waitForTimeout(300);
    const isThree = /LEAST source of energy/.test(await page.locator('#qDisplay').innerText());
    seen[isThree ? 'three' : 'four'] = await page.locator('#choicesDisplay .choice-box:visible').count();
    if (k === 0) await page.keyboard.press('n');
  }
  assert.deepStrictEqual(seen, { three: 3, four: 4 });
  await ctx.close();
});

// Play moved from /solo to /play on January 2, 2027; the old address goes on to it.
test('/solo goes on to /play, keeping what follows the address', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'solo?mode=starred');
  await page.waitForURL(/\/play\?mode=starred$/);
  await page.waitForSelector('#starredInfo:visible');
  assert.strictEqual(await page.locator('a.nav-link.active').innerText(), 'Play');
  await ctx.close();
});

test('on a phone, a long packet name fills the line before going on to the next, and "Bonus 13" stays together', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'play');
  await page.setViewportSize({ width: 390, height: 700 });
  await page.waitForFunction(() => window.SBData && SBData.questions && window.SBPlay, null, { timeout: 60000 });
  const lines = await page.evaluate(() => {
    const el = document.getElementById('questionInfo');
    SBPlay.linkQuestionInfo(el, { tournament: 'Dasoni Standard1', roundLabel: 'Standard Finals 2', round: null, qtype: 'bonus', num: 13 }, null);
    const words = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      for (const m of t.data.matchAll(/\S+/g)) {
        const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
        words.push([m[0], Math.round(r.getBoundingClientRect().top)]);
      }
    }
    const out = {};
    for (const [w, y] of words) (out[y] = out[y] || []).push(w);
    return Object.values(out).map((l) => l.join(' '));
  });
  assert.deepStrictEqual(lines, ['Dasoni Standard1 - Standard Finals 2 -', 'Bonus 13']);
  await ctx.close();
});
