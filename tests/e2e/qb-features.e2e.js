// Features from QB Reader (November 2026): the Database's Ignore word order,
// its cards (title linking the source, Stats | Report on the
// answer line, no footer), community question stats (the Supabase functions
// answered here), Play's answers always typed, no year slider in Play or
// Multiplayer, the set and packet pages' source links, and the plainer
// frequency lists.
const test = require('node:test');
const assert = require('node:assert');
const { chromium, startServer, newContext, openPage, joinRoom } = require('./helpers');

let server; let browser;
test.before(async () => { server = await startServer(); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); await server.close(); });

// A context whose Supabase answers only the question stats functions: plays
// are kept in `plays`, and question_stats answers with `stats`.
async function statsContext(stats) {
  const ctx = await newContext(browser, { liveSupabase: true });
  const plays = [];
  const changes = [];
  await ctx.route(/supabase\.co/, (route) => {
    const url = route.request().url();
    if (/\/rpc\/question_play$/.test(url)) { plays.push(route.request().postDataJSON()); return route.fulfill({ status: 204, body: '' }); }
    if (/\/rpc\/question_play_change$/.test(url)) { changes.push(route.request().postDataJSON()); return route.fulfill({ status: 200, contentType: 'application/json', body: 'true' }); }
    if (/\/rpc\/question_stats$/.test(url)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([stats]) });
    return route.abort();
  });
  return { ctx, plays, changes };
}
const results = (page) => page.locator('#resultCount').innerText().then((t) => parseInt(t.replace(/^Showing \d+ of /, ''), 10));

test('Database: ignore word order (on by default); all text / question only / answer only as radio buttons', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /Showing/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  assert.strictEqual(await page.locator('#ignoreWordOrder').isChecked(), true);
  assert.strictEqual(await page.locator('select#searchType, #minYear, #maxYear').count(), 0, 'no dropdown or year boxes');
  // The tournament picker says how many there are, with none or all picked.
  const tLabel = () => page.locator('#tournamentFilterCell .dropdown-checklist-label').innerText();
  const total = await page.evaluate(() => document.getElementById('tournamentSelect').options.length);
  assert.strictEqual(await tLabel(), `All tournaments (${total})`);
  await page.evaluate(() => { const sel = document.getElementById('tournamentSelect'); sel.setMultiValues([...sel.options].map((o) => o.value)); });
  assert.strictEqual(await tLabel(), `All tournaments (${total})`);
  await page.evaluate(() => document.getElementById('tournamentSelect').setMultiValues([]));
  await page.fill('#searchBox', 'CHLORIDE sodium');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  const anyOrder = await results(page);
  await page.locator('#ignoreWordOrder').uncheck();
  await page.waitForTimeout(400);
  assert.strictEqual(await results(page), 0, 'as a phrase, "chloride sodium" is nowhere');
  await page.fill('#searchBox', 'Sodium CHLORIDE');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  const phrase = await results(page);
  assert.ok(phrase > 0 && phrase <= anyOrder, `${phrase} as a phrase, ${anyOrder} in any order`);
  // The phrase is marked as a whole.
  assert.match(await page.locator('#results mark').first().innerText(), /^sodium chloride$/i);
  // All text / Question only / Answer only, as radio buttons under the filters.
  assert.deepStrictEqual(await page.locator('#searchType input[type=radio]').evaluateAll((xs) => xs.map((x) => [x.value, x.checked])),
    [['all', true], ['question', false], ['answer', false]]);
  const allText = await results(page);
  await page.locator('#searchTypeAnswer').check();
  await page.waitForTimeout(400);
  const inAnswers = await results(page);
  assert.ok(inAnswers > 0 && inAnswers < allText, `${inAnswers} in answers, ${allText} in all text`);
  assert.strictEqual(await page.locator('#results .q-text mark').count(), 0, 'only answer lines are marked');
  assert.ok(await page.locator('#results .a-text mark').count() > 0);
  await page.locator('#searchTypeQuestion').check();
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator('#results .a-text mark').count(), 0, 'only questions are marked');
  await page.locator('#clearFilters').click();
  assert.strictEqual(await page.locator('#ignoreWordOrder').isChecked(), true);
  assert.strictEqual(await page.locator('#searchTypeAll').isChecked(), true);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Database: a year slider, before the rounds, narrows the results', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /Showing/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  const all = await results(page);
  const box = async (sel) => page.locator(sel).boundingBox();
  const [rounds, years] = [await box('#roundSlider'), await box('#yearSlider')];
  assert.ok(rounds.x > years.x + years.width - 1 && Math.abs(years.y - rounds.y) < 5, 'beside the round slider, on its left');
  assert.match(await page.locator('#yearRangeLabel').innerText(), /^Years \d{4}-\d{4}$/);
  // The numbers changing doesn't move or resize a track, down to both handles
  // on one value ("Rounds 1-1").
  const tracks = await page.evaluate(() => ['round', 'year'].map((k) => {
    const [mn, mx] = document.querySelectorAll(`#${k}Slider input`);
    const [lo, hi] = [+mn.min, +mn.max];
    const label = document.getElementById(k + 'RangeLabel');
    const seen = [[lo, lo], [lo, lo + 1], [lo + 9, lo + 10], [hi, hi], [lo, hi]].map(([a, z]) => {
      mn.value = lo; mx.value = z; mx.dispatchEvent(new Event('input'));
      mn.value = a; mn.dispatchEvent(new Event('input'));
      const r = document.getElementById(k + 'Slider').getBoundingClientRect();
      return [label.textContent, r.left + ' ' + r.width];
    });
    return { first: seen[0][0], sizes: new Set(seen.map((x) => x[1])).size };
  }));
  assert.match(tracks[0].first, /^Rounds 1-1$/);
  assert.match(tracks[1].first, /^Years (\d{4})-\1$/);
  assert.deepStrictEqual(tracks.map((t) => t.sizes), [1, 1]);
  await page.evaluate(() => { const el = document.getElementById('yearMin'); el.value = 2025; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(300);
  const some = await results(page);
  assert.ok(some > 0 && some < all);
  await page.locator('#clearFilters').click();
  assert.strictEqual(await results(page), all);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the Database\'s page numbers: « and » go to the ends, ‹ and › one page', async () => {
  const ctx = await newContext(browser);
  const loaded = (p) => p.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  const page = await openPage(ctx, server.url + 'database');
  await loaded(page);
  await page.fill('#searchBox', 'acid');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /query=acid/.test(location.search));
  await page.waitForTimeout(300);
  const arrow = (name) => page.locator(`#pagination [aria-label="${name}"]`);
  const at = async () => +(await page.locator('#pagination .active .page-link').innerText());
  const go = async (name) => { await arrow(name).click(); await page.waitForTimeout(200); return at(); };
  assert.strictEqual(await page.locator('#pagination input').count(), 0, 'no box to type a page number in');
  const words = (await page.locator('#pagination .page-link').allInnerTexts());
  assert.deepStrictEqual([...words.slice(0, 2), ...words.slice(-2)], ['«', '‹', '›', '»']);
  assert.ok(await arrow('First page').isDisabled() && await arrow('Previous page').isDisabled(), 'nothing before page 1');
  assert.strictEqual(await go('Next page'), 2);
  assert.strictEqual(await go('Next page'), 3);
  assert.strictEqual(await go('Previous page'), 2);
  const last = await go('Last page');
  assert.ok(last > 5);
  assert.ok(await arrow('Next page').isDisabled() && await arrow('Last page').isDisabled(), 'nothing after the last');
  assert.strictEqual(await go('Previous page'), last - 1);
  // on a phone they stay on one line, in the middle of the list too
  await page.goto(server.url + 'database?page=1234');
  await loaded(page);
  for (const width of [320, 390, 767]) {
    await page.setViewportSize({ width, height: 800 });
    const tops = await page.locator('#pagination .page-item').evaluateAll((l) => [...new Set(l.filter((x) => x.offsetParent).map((x) => Math.round(x.getBoundingClientRect().top)))]);
    assert.strictEqual(tops.length, 1, `one line at ${width}px`);
  }
  await ctx.close();
});

test('Database: the search is in the address, which brings it back; Back goes to the search before', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  const loaded = (p) => p.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  await loaded(page);
  assert.strictEqual(new URL(page.url()).search, '', 'a fresh page has nothing in its address');
  await page.fill('#searchBox', 'acid');
  await page.keyboard.press('Enter');
  await page.locator('#subjectChips [data-subject="chem"]').click();
  await page.locator('#searchTypeQuestion').check();
  await page.locator('#exactWords').check();
  await page.evaluate(() => { const el = document.getElementById('yearMin'); el.value = 2010; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(400);
  const onePage = await page.locator('#results .card, #results > *').count();
  assert.ok(await results(page) > onePage, 'more than one page of results');
  await page.locator('#pagination .page-link', { hasText: /^2$/ }).click();
  await page.waitForTimeout(300);
  const url = new URL(page.url());
  assert.strictEqual(url.search, '?query=acid&searchType=question&exactWords=true&subject=chem&minYear=2010&page=2');
  const firstCard = await page.locator('#results > *').first().innerText();
  const count = await results(page);

  // The same address, opened afresh, is the same search.
  const again = await openPage(ctx, url.href);
  await loaded(again);
  assert.strictEqual(await again.inputValue('#searchBox'), 'acid');
  assert.strictEqual(await again.locator('#searchTypeQuestion').isChecked(), true);
  assert.strictEqual(await again.locator('#exactWords').isChecked(), true);
  assert.strictEqual(await again.locator('#ignoreWordOrder').isChecked(), true);
  assert.strictEqual(await again.locator('#subjectChips [data-subject="chem"]').getAttribute('aria-pressed'), 'true');
  assert.match(await again.locator('#yearRangeLabel').innerText(), /^Years 2010-\d{4}$/);
  assert.strictEqual(await results(again), count);
  assert.strictEqual(await again.locator('#pagination .active .page-link').innerText(), '2');
  assert.strictEqual(await again.locator('#results > *').first().innerText(), firstCard);
  assert.strictEqual(again.url(), url.href, 'the address stays as it was');

  // Back: page 1 of the same search, then the search before it.
  await page.goBack();
  await page.waitForTimeout(300);
  assert.strictEqual(new URL(page.url()).searchParams.get('page'), null);
  assert.strictEqual(await page.locator('#pagination .active .page-link').innerText(), '1');
  assert.strictEqual(await page.locator('#subjectChips [data-subject="chem"]').getAttribute('aria-pressed'), 'true');
  await page.goBack();
  await page.waitForTimeout(300);
  assert.strictEqual(page.url(), server.url + 'database');
  assert.strictEqual(await page.inputValue('#searchBox'), '');
  assert.strictEqual(await page.locator('#subjectChips [data-subject="chem"]').getAttribute('aria-pressed'), 'false');
  await page.goForward();
  await page.waitForTimeout(300);
  assert.strictEqual(await page.inputValue('#searchBox'), 'acid');

  // A pause while typing, long enough for the results to follow, doesn't
  // write over the search before; the pager after it goes back to its page 1.
  await page.fill('#searchBox', 'quasar');
  await page.waitForFunction(() => /query=quasar/.test(location.search));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await page.fill('#searchBox', 'acid');
  await page.waitForFunction(() => /query=acid/.test(location.search));
  await page.locator('#pagination .page-link', { hasText: /^2$/ }).click();
  await page.waitForFunction(() => /page=2/.test(location.search));
  await page.goBack();
  await page.waitForFunction(() => location.search.includes('query=acid') && !/page=/.test(location.search));
  await page.fill('#searchBox', 'quasar');
  await page.waitForFunction(() => /query=quasar/.test(location.search));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await page.goBack();
  await page.waitForFunction(() => document.getElementById('searchBox').value === 'acid');

  // The frequency lists' links still open that answer's questions.
  const freq = await openPage(ctx, server.url + 'database?answer=mitochondria&subject=bio');
  await loaded(freq);
  assert.strictEqual(await freq.inputValue('#searchBox'), 'mitochondria');
  assert.ok(await results(freq) > 0);
  assert.strictEqual(new URL(freq.url()).search, '?answer=mitochondria&subject=bio');
  assert.deepStrictEqual([...page.errors, ...again.errors, ...freq.errors], []);
  await ctx.close();
});

// Set and packet pages show the packet's wording; the Database searches and
// shows the wording Play uses (the owner's rule, December 22, 2026).
test('Database: search finds and shows the edited question Play uses, not the packet page\'s wording', async () => {
  const ctx = await newContext(browser);
  const loaded = (p) => p.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  const find = async (query) => {
    const page = await openPage(ctx, server.url + 'database?ignoreWordOrder=false&query=' + encodeURIComponent(query));
    await loaded(page);
    const cards = await page.locator('#results .q-card').allInnerTexts();
    assert.deepStrictEqual(page.errors, []);
    await page.close();
    return cards;
  };
  const edited = await find('had not yet been detected in 2002 but was generally theorized');
  assert.strictEqual(edited.length, 1);
  assert.match(edited[0], /had not yet been detected in 2002 but was generally theorized/);
  assert.deepStrictEqual(await find('not yet been detected but is generally theorized'), []);
  await ctx.close();
});

test('Login: the eye shows the password and turns into a crossed-out eye, which hides it again', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'login');
  await page.fill('#loginPassword', 'secret123');
  const btn = page.locator('[data-toggle-password]');
  const icon = () => btn.innerHTML();
  const eye = await icon();
  await btn.click();
  assert.strictEqual(await page.locator('#loginPassword').getAttribute('type'), 'text');
  assert.strictEqual(await btn.getAttribute('aria-label'), 'Hide password');
  assert.notStrictEqual(await icon(), eye, 'the icon changes');
  // As on QB Reader, the button keeps its outline look (not filled gray) once the pointer leaves it.
  // (Bootstrap fades a button's background over 0.15 s, so this waits for
  // the fade to end rather than reading it halfway.)
  await page.mouse.move(0, 0);
  await btn.evaluate((b) => new Promise((done) => setTimeout(done, 400)));
  assert.strictEqual(await btn.evaluate((b) => getComputedStyle(b).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.strictEqual(await btn.getAttribute('aria-pressed'), 'true');
  await btn.click();
  assert.strictEqual(await page.locator('#loginPassword').getAttribute('type'), 'password');
  assert.strictEqual(await icon(), eye, 'and changes back');
  await ctx.close();
});

test('a second alert or question opened over one answers the first, and waits for its own button', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'about');
  const r = await page.evaluate(async () => {
    const log = [];
    SBSite.alert('one', () => log.push('one'));
    SBSite.alert('two', () => log.push('two'));
    const whileOpen = [...log];
    document.getElementById('alert-modal-close').click();
    const first = SBSite.confirm('a?');
    const second = SBSite.confirm('b?');
    const firstAnswer = await first;
    document.getElementById('confirm-modal-ok').click();
    const secondAnswer = await second;
    return { whileOpen, after: log, firstAnswer, secondAnswer, backdrops: document.querySelectorAll('.modal-backdrop').length, open: SBSite.modalOpen() };
  });
  assert.deepStrictEqual(r, { whileOpen: ['one'], after: ['one', 'two'], firstAnswer: false, secondAnswer: true, backdrops: 0, open: false });
  await ctx.close();
});

test('Database cards: the title (with round and question) links the source; Stats | Report beside the answer; no footer; stats from everyone', async () => {
  const { ctx } = await statsContext({ heard: 10, correct: 6, incorrect: 1, negs: 2, unanswered: 1, cel_sum: 3, cel_n: 6 });
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => document.querySelector('#results .q-card'), null, { timeout: 60000 });
  const card = page.locator('#results .q-card').first();
  const title = card.locator('.q-card-title a.q-card-title-text');
  // "Set | RR 2 | Toss-up 13 | Chemistry | Multiple Choice"
  assert.match(await title.innerText(), /^[^|]+ \| (?:[^|]+ \| )?(?:Toss-up|Bonus|Visual Bonus) \d+ \| [^|]+ \| [^|]+/);
  assert.doesNotMatch(await title.innerText(), /Question \d/);
  assert.doesNotMatch(await title.innerText(), /Packet/);
  assert.match(await title.getAttribute('href'), /^https?:\/\//);
  assert.strictEqual(await card.locator('.card-footer').count(), 0, 'no footer');
  assert.deepStrictEqual(await card.locator('.q-card-answer-row .q-card-links a').allInnerTexts(), ['Stats', 'Report']);
  await card.locator('.stats-link').click();
  await page.waitForFunction(() => document.querySelector('.q-stats-table'), null, { timeout: 10000 });
  const rows = await page.$$eval('.q-stats-table tr', (trs) => trs.map((tr) => [...tr.cells].map((c) => c.textContent)));
  const get = (k) => (rows.find((r) => r[0] === k) || [])[1];
  assert.ok(get('Toss-ups heard') === '10' || get('Bonuses heard') === '10');
  assert.strictEqual(get('Interrupts (−4)'), '2');
  assert.strictEqual(get('Average celerity'), '0.500');
  assert.strictEqual(get('Total points'), '16');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Play: answers are always typed (no Type to answer switch); an overridden answer is counted for the question\'s stats as it finally stood', async () => {
  const { ctx, plays } = await statsContext({ heard: 0 });
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  assert.strictEqual(await page.locator('#toggleTypeToAnswer').count(), 0, 'Type to answer is gone');
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(600);
  await page.locator('#buzzBtn').click();
  assert.strictEqual(await page.locator('#answerRow').isVisible(), true, 'the answer box opens');
  assert.strictEqual(await page.locator('#buzzBtn').innerText(), 'Buzz');
  await page.keyboard.type('zzzz not the answer');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.match(await page.locator('#statline').innerText(), /^0\/1/);
  await page.locator('#overrideBtn').click();
  assert.match(await page.locator('#statline').innerText(), /^1\/0/);
  await page.locator('#overrideBtn').click();
  assert.match(await page.locator('#statline').innerText(), /^0\/1/);
  // The next question sends this one's play, as it finally stood.
  await page.locator('#nextBtn').click();
  await page.waitForTimeout(800);
  assert.strictEqual(plays.length, 1);
  assert.ok(['incorrect', 'neg'].includes(plays[0].p_result), plays[0].p_result);
  assert.strictEqual(plays[0].p_mode, 'solo');
  assert.strictEqual(await page.locator('#toggleShowHistory').count(), 0, 'Show question history is gone');
  const switches = await page.$$eval('#generalSettings .form-switch input', (xs) => xs.map((x) => x.id));
  assert.deepStrictEqual(switches, ['toggleRebuzz', 'toggleTimer'], 'Allow rebuzzes, then Enable timer');
  assert.strictEqual(await page.locator('#toggleShowSetName').count(), 0, 'Show set name is gone');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Play and Multiplayer have no year slider (the Database keeps its own)', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'play');
  await page.waitForFunction(() => /match your settings(?! so far)/.test(document.getElementById('matchCount').textContent), null, { timeout: 60000 });
  assert.strictEqual(await page.locator('#yearSlider, #yearRangeLabel').count(), 0);
  const r = 'e2e' + Math.random().toString(36).slice(2, 8);
  const a = await joinRoom(ctx, server.url, r);
  assert.strictEqual(await a.locator('#mpSettingsYearSlider, #mpSettingsYearRangeLabel').count(), 0);
  assert.ok(await a.locator('#mpSettingsRoundSlider').count() === 1);
  assert.deepStrictEqual([...page.errors, ...a.errors], []);
  await ctx.close();
});

test('Set and packet pages link their sources; packet questions have no tag line; frequency lists are a plain table', async () => {
  const ctx = await newContext(browser);
  const set = await openPage(ctx, server.url + 'sets/ncb-fall-2026/');
  await set.waitForSelector('.set-source', { timeout: 30000 });
  assert.strictEqual(await set.locator('.set-source a').getAttribute('href'), 'https://isobowl.com/premier/tournaments/national-chemistry-bowl/packets');
  const packet = await openPage(ctx, server.url + 'sets/lost-3-hs/1');
  await packet.waitForSelector('.packet-question', { timeout: 30000 });
  assert.strictEqual(await packet.locator('.set-source a').innerText(), 'Source packet');
  assert.match(await packet.locator('.set-source a').getAttribute('href'), /^https:\/\/drive\.google\.com\//);
  const text = await packet.locator('#setPage').innerText();
  assert.doesNotMatch(text, /Download packet|<Physics|Report/);
  const bankFiles = [];
  ctx.on('request', (r) => { if (/\/data\/bank\//.test(r.url())) bankFiles.push(r.url()); });
  // The index links each subject's own page.
  const freq = await openPage(ctx, server.url + 'frequency-list');
  await freq.waitForSelector('#freqPage .list-group-item a', { timeout: 30000 });
  assert.strictEqual(await freq.locator('#freqPage a', { hasText: 'Biology' }).getAttribute('href'), 'frequency-list/biology');
  await freq.locator('#freqPage a', { hasText: 'Biology' }).click();
  await freq.waitForURL(/\/frequency-list\/biology$/);
  await freq.waitForSelector('#frequency-list tr', { timeout: 30000 });
  // The list is in the page, built ahead of time: no bank file is downloaded.
  assert.deepStrictEqual(bankFiles, [], 'the frequency list downloads no bank files');
  assert.strictEqual(await freq.title(), 'SBReader - Frequency List - Biology');
  // Just the top 50: no downloads, round, limit, type or year pickers.
  const page = await freq.locator('#freqPage').innerText();
  assert.doesNotMatch(page, /Download this page|Choose a round|Choose a limit|Choose a question type|Year range/);
  assert.strictEqual(await freq.locator('#freqPage input, #freqPage select').count(), 0);
  assert.strictEqual(await freq.locator('#frequency-list tr').count(), 50);
  assert.match(await freq.locator('#freqTitle').innerText(), /^The 50 most frequent answers in Biology questions:$/);
  // An old ?subject= link opens the subject's page; its filters are dropped.
  await freq.goto(server.url + 'frequency-list?subject=bio&limit=7&type=bonus');
  await freq.waitForURL(/\/frequency-list\/biology$/);
  await freq.waitForSelector('#frequency-list tr', { timeout: 30000 });
  assert.strictEqual(await freq.locator('#frequency-list tr').count(), 50);
  assert.deepStrictEqual([...set.errors, ...packet.errors, ...freq.errors], []);
  await ctx.close();
});

test('Database: Search for exact phrase finds whole words only, marks only them, and a wrong choice or an accepted answer is searched', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /Showing/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  assert.strictEqual(await page.locator('#exactWords').isChecked(), false);
  const search = async (text) => { await page.fill('#searchBox', text); await page.keyboard.press('Enter'); await page.waitForTimeout(500); return results(page); };
  const loose = await search('p waves');
  await page.locator('#exactWords').check();
  await page.waitForTimeout(500);
  const exact = await results(page);
  assert.ok(exact > 0 && exact < loose, `${exact} with exact words, ${loose} without`);
  // Every mark is the whole word "p" or "waves", never part of a longer
  // word (a subscript or exponent set beside it is its own piece of text).
  const marks = await page.locator('#results mark').evaluateAll((ms) => ms.map((m) => {
    const side = (n, last) => (n && n.nodeType === 3 ? (last ? n.nodeValue.slice(-1) : n.nodeValue[0] || '') : '');
    return [m.textContent.toLowerCase(), /[a-z0-9]/i.test(side(m.previousSibling, true)), /[a-z0-9]/i.test(side(m.nextSibling, false))];
  }));
  assert.ok(marks.length > 0);
  for (const [text, before, after] of marks) { assert.ok(text === 'p' || text === 'waves', text); assert.ok(!before && !after, 'a mark stands alone'); }
  await page.locator('#clearFilters').click();
  assert.strictEqual(await page.locator('#exactWords').isChecked(), false);
  // An accepted alternate, typed without its accent or curly quote, is found; so is a choice that isn't the answer.
  assert.ok(await search('quagmire') >= 1);
  assert.match(await page.locator('#results .a-text mark').first().innerText(), /quagmire/i);
  assert.ok(await search('schrodinger') > 20);
  await page.locator('#searchTypeQuestion').check();
  assert.ok(await search('hyperbolic') > 50);
  assert.ok(await page.locator('#results .choices mark').count() > 0, 'choices are marked');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// UI audit of December 24, 2026: the filters and the first result were drawn
// in place of a much shorter page once the bank had arrived.
for (const [width, height] of [[320, 568], [768, 700], [1300, 800]]) {
  test(`Database at ${width} px: nothing moves as the filters and the bank arrive, and a filter picked early counts`, async () => {
    const ctx = await newContext(browser, { viewport: { width, height } });
    const page = await ctx.newPage();
    const gate = () => { let open; const wait = new Promise((r) => { open = r; }); return { open, wait }; };
    const meta = gate(); const bank = gate();
    await page.route(/data\/meta\.json/, async (r) => { await meta.wait; await r.continue(); });
    await page.route(/data\/bank\//, async (r) => { await bank.wait; await r.continue(); });
    await page.goto(server.url + 'database', { waitUntil: 'commit' });
    await page.waitForSelector('.dropdown-checklist');
    const layout = () => page.evaluate(() => ['results', 'yearSlider', 'roundSlider', 'subjectChips', 'qtypeSelect', 'visualSelect'].map((id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return [id, r.left, r.top + window.scrollY, r.width].join(' ');
    }));
    const chips = () => page.locator('.filter-groups .chip').allInnerTexts();
    const before = await layout();
    const names = await chips();
    assert.doesNotMatch(await page.locator('#roundRangeLabel').innerText(), /\d/, 'no made-up range');
    meta.open();
    await page.waitForFunction(() => /\d/.test(document.getElementById('yearRangeLabel').textContent));
    assert.deepStrictEqual(await layout(), before);
    assert.deepStrictEqual(await chips(), names, 'database.html lists the boxes js/database.js makes');
    assert.deepStrictEqual(await page.evaluate(() => ['qtype', 'format', 'level'].map((k) => [...document.getElementById(k + 'Select').options].map((o) => o.value).filter(Boolean).sort().join())),
      await page.evaluate(() => ['qtypes', 'formats', 'levels'].map((k) => [...SBData.meta[k]].sort().join())), 'and every type, format and level');
    await page.locator('#subjectChips .chip[data-subject="phys"]').click();
    assert.strictEqual(await page.locator('#subjectChips .chip.active').innerText(), 'Physics');
    bank.open();
    await page.waitForFunction(() => /seconds/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
    assert.deepStrictEqual(await layout(), before);
    assert.match(await page.locator('.q-card-title-text').first().innerText(), /Physics/);
    assert.match(page.url(), /\?subject=phys$/);
    await ctx.close();
  });
}

test('Database: one menu each for type, format, difficulty and visual, in the address and cleared with the rest', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  const loaded = (p) => p.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  await loaded(page);
  const all = await results(page);
  const IDS = ['qtypeSelect', 'formatSelect', 'levelSelect', 'visualSelect'];
  const picked = (p) => p.evaluate((ids) => ids.map((id) => document.getElementById(id).selectedOptions[0].textContent), IDS);
  assert.deepStrictEqual(await picked(page), ['All questions', 'All formats', 'All difficulties', 'Visual and text']);
  for (const [id, value] of [['qtypeSelect', 'tossup'], ['formatSelect', 'MC'], ['levelSelect', 'ms']]) {
    const before = await results(page);
    await page.locator('#' + id).selectOption(value);
    assert.ok(await results(page) < before, id);
  }
  await page.locator('#visualSelect').selectOption('text');
  assert.strictEqual(new URL(page.url()).search, '?qtype=tossup&format=MC&level=ms&visual=text');
  const again = await openPage(ctx, page.url());
  await loaded(again);
  assert.deepStrictEqual(await picked(again), ['Toss-ups', 'Multiple Choice', 'Middle School', 'Text only']);
  assert.strictEqual(await results(again), await results(page));
  // A link from when both of a pair could be on, and the round switch off.
  const old = await openPage(ctx, server.url + 'database?qtype=tossup,bonus&level=hs&includeUnlabeled=false');
  await loaded(old);
  assert.deepStrictEqual(await picked(old), ['All questions', 'All formats', 'High School', 'Visual and text']);
  assert.strictEqual(new URL(old.url()).search, '?level=hs');
  // Part of the rounds leaves out questions with no round number.
  await page.locator('#clearFilters').click();
  assert.deepStrictEqual(await picked(page), ['All questions', 'All formats', 'All difficulties', 'Visual and text']);
  assert.strictEqual(await results(page), all);
  await page.evaluate(() => { const el = document.getElementById('roundMax'); el.value = 2; el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change')); });
  assert.strictEqual(await results(page), await page.evaluate(() => SBData.questions.filter((q) => q.round === 1 || q.round === 2).length));
  assert.deepStrictEqual([...page.errors, ...again.errors, ...old.errors], []);
  await ctx.close();
});

test('Database: the filters fit at every screen size, with no menu cut off', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  for (const width of [320, 349, 350, 360, 390, 399, 400, 430, 575, 576, 767, 768, 820, 991, 992, 1024, 1199, 1200, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const r = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const menus = [...document.querySelectorAll('.filter-selects select')];
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      document.body.appendChild(probe);
      const cut = menus.filter((m) => {
        const c = getComputedStyle(m);
        probe.style.font = c.font;
        const widest = Math.max(...[...m.options].map((o) => { probe.textContent = o.textContent; return box(probe).width; }));
        return widest > m.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 0.5;
      }).map((m) => m.id);
      probe.remove();
      const [s, f] = [box(document.getElementById('subjectChips')), box(document.querySelector('.filter-selects'))];
      return {
        cut, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        rows: new Set(menus.map((m) => Math.round(box(m).top))).size,
        beside: f.left > s.right - 1, level: Math.abs(f.top - s.top) < 1 && Math.abs(f.bottom - s.bottom) < 1, right: Math.abs(f.right - box(document.getElementById('randomBtn')).right) < 1,
      };
    });
    const at = `at ${width} px: ${JSON.stringify(r)}`;
    assert.deepStrictEqual(r.cut, [], at);
    assert.strictEqual(r.sideways, 0, at);
    assert.strictEqual(r.rows, width < 360 ? 4 : width >= 768 && width < 992 ? 1 : 2, at);
    assert.ok(r.right, at);
    assert.strictEqual(r.beside, width >= 992, at);
    if (width >= 992) assert.ok(r.level, at);
  }
  await ctx.close();
});

test('on a phone a long answer takes the card\'s width with its links under it, and a set\'s table has short headings', async () => {
  const ctx = await newContext(browser, { viewport: { width: 320, height: 568 } });
  const page = await openPage(ctx, server.url + 'database');
  await page.waitForFunction(() => /seconds/.test(document.getElementById('resultCount').textContent), null, { timeout: 60000 });
  const lines = await page.evaluate(() => [...document.querySelectorAll('.q-card .q-card-answer-row')].map((l) => {
    const [text, links, line] = [l.querySelector('.flex-grow-1'), l.querySelector('.q-card-links'), l].map((x) => x.getBoundingClientRect());
    return { under: links.top >= text.bottom - 4, full: text.width > line.width - 2, tall: text.height > 30, right: Math.abs(links.right - line.right) < 2 };
  }));
  assert.ok(lines.some((l) => l.under) && lines.some((l) => !l.under), 'both kinds are on the page');
  for (const l of lines) assert.ok(l.right && (l.tall ? l.under && l.full : true), JSON.stringify(l));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  const set = await openPage(ctx, server.url + 'sets/mit-2026/');
  await set.waitForSelector('#setPage table', { timeout: 30000 });
  assert.deepStrictEqual((await set.locator('#setPage thead th').allInnerTexts()).slice(2), ['Toss-ups', 'Bonuses']);
  assert.ok(await set.locator('#setPage thead tr').evaluate((r) => r.offsetHeight) < 75, 'two lines at most');
  await set.setViewportSize({ width: 800, height: 700 });
  assert.deepStrictEqual((await set.locator('#setPage thead th').allInnerTexts()).slice(2), ['Toss-ups', 'Bonuses']);
  await ctx.close();
});

test('Database: a search made while the page is still loading is done once the bank is in', async () => {
  const ctx = await newContext(browser);
  let open; const gate = new Promise((r) => { open = r; });
  await ctx.route(/\/data\/bank\/nsb-regionals[^/?]*\.json|\/data\/bank\/mira-loma[^/?]*\.json/, async (route) => { await gate; route.continue(); });
  const page = await ctx.newPage(); // (openPage waits for every file)
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url + 'database', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /loading the rest/.test(document.getElementById('resultCount').textContent));
  await page.fill('#searchBox', 'krebs cycle');
  await page.check('#searchTypeAnswer');
  await page.click('#searchBtn');
  assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#results > *').length), 0, 'the first page is not what was asked for');
  open();
  await page.waitForFunction(() => /results \(\d/.test(document.getElementById('resultCount').textContent));
  const early = await page.evaluate(() => [document.getElementById('resultCount').textContent.match(/of (\d+)/)[1], document.getElementById('searchBox').value, document.getElementById('searchTypeAnswer').checked, location.search]);
  assert.strictEqual(early[1], 'krebs cycle');
  assert.strictEqual(early[2], true);
  assert.match(early[3], /query=krebs/);
  // Typing that goes on while the bank comes in keeps every letter, and the
  // page never writes in the box (that loses letters on an iPhone).
  const p2 = await ctx.newPage();
  await ctx.route(/\/data\/bank\/nsb-regionals[^/?]*\.json/, async (route) => { await new Promise((r) => setTimeout(r, 1200)); route.continue(); });
  await p2.goto(server.url + 'database', { waitUntil: 'domcontentloaded' });
  await p2.evaluate(() => {
    const box = document.getElementById('searchBox'), d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    window.__written = 0;
    Object.defineProperty(box, 'value', { get() { return d.get.call(box); }, set(v) { window.__written++; d.set.call(box, v); } });
  });
  await p2.locator('#searchBox').pressSequentially('krebs cycle', { delay: 250 });
  await p2.waitForFunction(() => /results \(\d/.test(document.getElementById('resultCount').textContent) && /krebs(\+|%20)cycle/.test(location.search));
  assert.deepStrictEqual(await p2.evaluate(() => [document.getElementById('searchBox').value, window.__written]), ['krebs cycle', 0]);
  // the same count as the same search made afterwards
  await page.goto(server.url + 'database?query=krebs+cycle&searchType=answer');
  await page.waitForFunction(() => /results \(\d/.test(document.getElementById('resultCount').textContent));
  assert.strictEqual(await page.evaluate(() => document.getElementById('resultCount').textContent.match(/of (\d+)/)[1]), early[0]);
  assert.deepStrictEqual(errors, []);
  await ctx.close();
});

test('Database: a dragged slider keeps up, and the questions and the address follow when it rests', async () => {
  const ctx = await newContext(browser);
  const page = await openPage(ctx, server.url + 'database?query=energy');
  await page.waitForFunction(() => /seconds\)/.test(document.getElementById('resultCount').textContent), null, { timeout: 40000 });
  const total = () => page.evaluate(() => Number(document.getElementById('resultCount').textContent.match(/of (\d+)/)[1]));
  const all = await total();
  // Making the same search again shows the time it took, not 0.00 seconds.
  await page.press('#searchBox', 'Enter');
  assert.doesNotMatch(await page.textContent('#resultCount'), /\(0\.00 seconds/);
  await page.evaluate(() => { window.__drawn = 0; new MutationObserver(() => { window.__drawn++; }).observe(document.getElementById('results'), { childList: true }); });
  const box = await page.locator('#yearSlider').boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 8, y);
  await page.mouse.down();
  for (let i = 1; i <= 30; i++) await page.mouse.move(box.x + 8 + (box.width - 60) * i / 30, y);
  await page.waitForFunction((n) => Number(document.getElementById('resultCount').textContent.match(/of (\d+)/)[1]) < n, all);
  await page.mouse.up();
  const year = await page.evaluate(() => Number(document.getElementById('yearMin').value));
  assert.strictEqual(new URL(page.url()).search, `?query=energy&minYear=${year}`);
  assert.ok(await page.evaluate(() => window.__drawn) < 15, 'not drawn at every step');
  // The same as filtering the whole bank for it.
  const want = await page.evaluate((lo) => SBData.sortByPacketOrder(SBData.filterQuestions({ search: 'energy', yearRange: [lo, 9999] }), { recent: true }).map((q) => String(q.id)), year);
  assert.strictEqual(await total(), want.length);
  assert.deepStrictEqual(await page.$$eval('#results .q-card', (els) => els.map((e) => e.dataset.qid)), want.slice(0, 40));
  // A filter changed under the same search, and then the search itself.
  await page.click('#subjectChips .chip[data-subject="bio"]');
  assert.strictEqual(await total(), await page.evaluate((lo) => SBData.filterQuestions({ search: 'energy', yearRange: [lo, 9999], subjects: ['bio'] }).length, year));
  await page.click('#clearFilters');
  assert.strictEqual(await total(), await page.evaluate(() => SBData.questions.length));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Night: a subject that is on has white text, and one that is off is red', async () => {
  const ctx = await newContext(browser);
  await ctx.addInitScript(() => localStorage.setItem('sb_theme', 'dark'));
  const color = (page, sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).color);
  const play = await openPage(ctx, server.url + 'play');
  await play.click('#subjectButtons .btn-subject[data-subject="bio"]');
  await play.mouse.move(2, 2);
  await play.waitForTimeout(400);
  assert.strictEqual(await color(play, '#subjectButtons .btn-subject.active'), 'rgb(255, 255, 255)');
  assert.strictEqual(await color(play, '#subjectButtons .btn-subject[data-subject="bio"]'), 'rgb(231, 76, 60)');
  const db = await openPage(ctx, server.url + 'database');
  await db.click('#subjectChips .chip[data-subject="bio"]');
  await db.waitForTimeout(400);
  assert.strictEqual(await color(db, '#subjectChips .chip.active'), 'rgb(255, 255, 255)');
  await db.mouse.move(2, 2);
  await db.waitForTimeout(400);
  assert.strictEqual(await color(db, '#subjectChips .chip:not(.active)'), 'rgb(231, 76, 60)');
  await ctx.close();
});
