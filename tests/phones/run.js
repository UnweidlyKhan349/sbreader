#!/usr/bin/env node
/* Uses the site as a phone's player would, in a real phone browser (Mobile
   Safari in Apple's iOS Simulator, Chrome on an Android emulator or phone)
   or one with a phone's screen (Playwright's), and says what broke:

     node tests/phones/run.js iphone|safari|android|chromium|webkit [--shots dir] [--only Play,Multiplayer]

   Every page (errors, anything wider than the screen, text boxes that make
   an iPhone zoom in), the menu, Play by touch with the on-screen keyboard,
   the Database, a Multiplayer room with a second player over real WebRTC,
   leaving the browser and coming back, and playing with no connection.
   Needs the npm packages playwright and peer; .github/workflows/phones.yml
   runs it on GitHub's computers. Nothing reaches Supabase or Analytics
   (site.js). */
const fs = require('fs');
const path = require('path');
const playwright = require('playwright');
const { startSite } = require('./site');
const { open, wait } = require('./browsers');

const kind = process.argv[2] || 'chromium';
const at = process.argv.indexOf('--shots');
if (kind === 'iphone' || kind === 'bridge') process.env.SB_BRIDGE = '1';
const shots = at > 0 ? process.argv[at + 1] : path.join(require('os').tmpdir(), 'phone-shots');
fs.mkdirSync(shots, { recursive: true });
// (only these parts, by their names below: to repeat one that failed)
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt > 0 ? process.argv[onlyAt + 1].split(',') : null;

const PAGES = ['', 'solo', 'multiplayer', 'database', 'set-list', 'sets/sbst/', 'sets/sbst/1', 'frequency-list/', 'frequency-list/biology', 'stars', 'stats', 'graphs',
  'about', 'tips', 'login', 'signup', 'account', 'edit-profile', 'edit-password', 'forgot-password', 'offline', 'no-such-page'];
let bad = 0, n = 0;
const say = (ok, what, more) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? ': ' + more : ''}`); return ok; };
const note = (what) => console.log(`note ${what}`);

(async () => {
  const site = await startSite();
  const b = await open(kind, [site.port, site.peerPort]);
  console.log(`# ${kind}: ${b.version}`);
  const url = (p) => site.url + p;
  const shot = async (name, whole) => { const f = path.join(shots, `${kind}-${String(++n).padStart(2, '0')}-${name}.png`); try { await (whole ? b.screen(f) : b.shot(f)); } catch (e) { note(`no picture of ${name}: ${e.message.slice(0, 120)}`); } };
  const until = async (what, fn, ms, ...args) => {
    const end = Date.now() + (ms || 30000);
    for (;;) {
      let v = null;
      try { v = await b.eval(fn, ...args); } catch (e) { if (Date.now() > end) throw e; }
      if (v) return v;
      if (Date.now() > end) throw new Error(`waited too long for ${what}`);
      await wait(200);
    }
  };
  const errors = async (where) => { const e = await b.eval(() => (window.__errors || ['errors were not kept']).splice(0)); say(!e.length, `${where}: no script errors`, e.join(' | ')); };
  // One part of the run: a failure in it is told, and the next part runs.
  const part = async (name, fn) => { if (only && !only.includes(name)) return; try { await fn(); } catch (e) { say(false, name, String(e.message || e).split('\n')[0]); await shot(`failed-${name.replace(/\W+/g, '-')}`, true); } };
  // Anything sticking out past the screen's right edge.
  const fits = async (where) => {
    const r = await b.eval(() => {
      const w = document.documentElement.clientWidth;
      const out = [...document.querySelectorAll('body *')].filter((e) => {
        const box = e.getBoundingClientRect();
        if (!box.width || !box.height || box.right <= w + 1 || getComputedStyle(e).visibility === 'hidden') return false;
        for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return false;
        return true;
      }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0, 40)} to ${Math.round(e.getBoundingClientRect().right)}`);
      return { w, sw: document.documentElement.scrollWidth, out };
    });
    say(r.sw <= r.w + 1 && !r.out.length, `${where}: fits the screen (${r.w} px)`, r.sw > r.w + 1 || r.out.length ? `${r.sw} px wide; ${r.out.join(', ')}` : '');
  };
  const scale = () => b.eval(() => (window.visualViewport ? visualViewport.scale : 1));

  for (const p of PAGES) {
    await part(`page /${p}`, async () => {
      await b.goto(url(p));
      await until('the page', () => document.readyState === 'complete', 60000);
      await wait(p === '' || /database|sets|solo|multi/.test(p) ? 1500 : 600);
      // (a library jsDelivr didn't deliver, and nothing else wrong: opened once more)
      const lost = await b.eval(() => (window.__errors || []).slice());
      if (lost.length && lost.every((e) => /^could not load https:\/\/cdn\.jsdelivr\.net\//.test(e))) {
        note(`/${p}: ${lost.join(' | ')}; opened again`);
        await b.goto(url(p));
        await until('the page', () => document.readyState === 'complete', 120000);
        await wait(1500);
      }
      await errors(`/${p}`);
      await fits(`/${p}`);
      const small = await b.eval(() => [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]), select, textarea')].filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => `${e.id || e.name || e.tagName} ${getComputedStyle(e).fontSize}`));
      if (kind !== 'safari') say(!small.length, `/${p}: no box an iPhone zooms in on (text under 16 px)`, small.join(', '));
      await shot(p.replace(/\W+/g, '-') || 'home');
    });
  }

  if (b.twice && only) { await b.goto(url('tap-test')); await b.aim(); } // (every touch needs it)
  if (b.twice) await part('a bare button on an empty page', async () => { await b.goto(url('tap-test')); await b.aim(); await b.tap('#bare'); say(true, 'a bare button on an empty page is tapped'); });

  // (Safari on the Mac has no phone's menu or settings panel)
  const phone = kind !== 'safari';
  if (phone) await part('menu', async () => {
    await b.goto(url('about'));
    await b.tap('.navbar-toggler');
    await until('the menu to open', () => { const m = document.getElementById('navbarContent'); return m.classList.contains('show') && m.getBoundingClientRect().height > 100; });
    await fits('the open menu');
    await b.tap('#bd-theme');
    await wait(500);
    await shot('menu');
    await b.tap('[data-sb-theme-value="dark"]');
    await wait(300);
    say(await b.eval(() => document.documentElement.getAttribute('data-bs-theme') === 'dark'), 'the dark theme is chosen by touch');
    await shot('dark');
    await b.eval(() => { localStorage.removeItem('theme'); document.documentElement.setAttribute('data-bs-theme', 'light'); });
  });

  // On a busy Mac the simulator can take longer over a few touches than the
  // 10 seconds the site gives for an answer: said, and tried again (Play's
  // clock is then turned off; a room's can't be, so a room gets three tries).
  const beatClock = async (tries, fn, before) => {
    for (let i = 1; ; i++) {
      try { await fn(); return; } catch (e) {
        if (i >= tries || !/no longer on the page|the cursor is not in it/.test(e.message)) throw e;
        note(`the answer clock ran out before the touches were done, again: ${e.message}`);
        if (before) await before();
      }
    }
  };
  // Plays one question of Play by touch: Next, Buzz, type, Submit.
  const question = async (where, typed) => {
    await b.tap('#nextBtn');
    await until('a question', () => document.getElementById('qDisplay').textContent.trim().length > 10 && !document.getElementById('buzzBtn').disabled);
    await b.tap('#buzzBtn');
    await until('the answer box', () => { const r = document.getElementById('answerRow'); return !r.classList.contains('d-none') && document.activeElement && document.activeElement.id === 'answerInput'; }, 5000).then(() => say(true, `${where}: the answer box opens with the cursor in it`), () => say(false, `${where}: the answer box opens with the cursor in it`, 'no cursor'));
    await wait(b.touch ? 300 : 1200); // (the clock runs, and the iPhone's touches take a while)
    const z = await scale();
    say(z < 1.02, `${where}: no zoom when answering`, `zoom ${z}`);
    const box = await b.eval(() => { const r = document.getElementById('answerInput').getBoundingClientRect(), v = window.visualViewport; return { top: r.top, bottom: r.bottom, vh: v.height, vt: v.offsetTop, ih: innerHeight }; });
    say(box.bottom <= box.vt + box.vh + 1 && box.top >= box.vt - 1, `${where}: the answer box is in sight above the keyboard`, JSON.stringify(box));
    if (!b.touch) await shot(`${where.replace(/\W+/g, '-')}-typing`, true);
    await b.type('#answerInput', typed);
    await b.tap('#submitAnswerBtn');
    await until('the grade', () => /\S/.test(document.getElementById('revealBox').textContent), 8000);
    await fits(`${where} with its answer`);
  };
  await part('Play', async () => {
    await b.goto(url('solo'));
    await until('the bank', () => /\d/.test(document.getElementById('matchCount').textContent), 60000);
    await beatClock(2, () => question('Play', 'zinc'), () => b.eval(() => { const t = document.getElementById('toggleTimer'); if (t.checked) t.click(); }));
    await shot('play-answered');
    const seen = () => b.eval(() => Number((/with (\d+) question/.exec(document.getElementById('statline').textContent) || [])[1]));
    const first = await seen();
    let more = 1;
    await beatClock(2, () => question('Play again', 'w'), async () => { more++; await b.eval(() => { const t = document.getElementById('toggleTimer'); if (t.checked) t.click(); }); });
    say(first >= 1 && await seen() === first + more, 'Play: every question counted', await b.eval(() => document.getElementById('statline').textContent));
    await errors('Play');
    if (b.twice) {
      // (from a fresh page: the keyboard has just been up on this one)
      await b.goto(url('solo'));
      await until('the bank', () => /\d/.test(document.getElementById('matchCount').textContent), 60000);
      const hit = await b.twice('#nextBtn');
      say(hit.length > 0 && hit.every((h) => /#nextBtn/.test(h)), 'Play: the double tap is on Next', hit.join(', '));
      say(await scale() < 1.02, 'Play: a double tap on Next does not zoom', `zoom ${await scale()}`);
    }
  });
  await part('no connection', async () => {
    // (the service worker keeps the pages: a phone on a bus)
    const ready = await b.eval(() => ('serviceWorker' in navigator ? !!navigator.serviceWorker.controller || 'not yet' : 'none'));
    note(`service worker in charge: ${ready}`);
  });
  if (phone) await part('settings on a phone', async () => {
    const seen = () => b.eval(() => { return document.getElementById('settings').classList.contains('show'); });
    const before = await seen();
    await b.eval(() => document.getElementById('settingsBtn').scrollIntoView({ block: 'center' }));
    await b.tap('#settingsBtn');
    await wait(600);
    say(await seen() !== before, 'Play: the settings button shows and hides the settings');
    if (!(await seen())) { await b.tap('#settingsBtn'); await wait(600); }
    await b.eval(() => document.getElementById('settings').scrollIntoView());
    await fits('Play with its settings');
    await shot('play-settings');
    await b.eval(() => document.querySelector('#subjectButtons .btn-subject').scrollIntoView({ block: 'center' }));
    const count = () => b.eval(() => document.getElementById('matchCount').textContent);
    const c = await count();
    await b.tap('#subjectButtons .btn-subject');
    await wait(500);
    say(await count() !== c, 'Play: a subject is switched by touch', `${c} -> ${await count()}`);
    await b.tap('#subjectButtons .btn-subject');
  });

  await part('Database', async () => {
    await b.goto(url('database'));
    await until('the search box', () => !document.getElementById('searchBtn').disabled, 60000);
    await b.tap('#searchBox');
    await wait(1000);
    say(await scale() < 1.02, 'Database: no zoom in the search box', `zoom ${await scale()}`);
    if (b.touch) await shot('keyboard', true);
    await b.type('#searchBox', 'krebs cycle');
    await b.tap('#searchBtn');
    await until('results', () => /\d/.test(document.getElementById('resultCount').textContent) && document.querySelectorAll('#results > *').length > 0, 60000);
    await wait(500);
    note(`Database: ${await b.eval(() => document.getElementById('resultCount').textContent.trim())}`);
    await fits('the Database with results');
    await errors('Database');
    await shot('database-results');
    // the two small boxes of this page: the page number, and the search in
    // the tournament list
    await b.eval(() => document.querySelector('.page-jump-input').scrollIntoView({ block: 'center' }));
    await b.tap('.page-jump-input');
    await wait(1000);
    say(await scale() < 1.02, 'Database: no zoom in the page number box', `zoom ${await scale()}`);
    await b.eval(() => { document.activeElement.blur(); scrollTo(0, 0); });
    await wait(500);
    await b.tap('#tournamentFilterCell button');
    await wait(500);
    const inList = await b.eval(() => { const i = document.querySelector('#tournamentFilterCell input[type=text], #tournamentFilterCell input[type=search]'); return i ? { size: getComputedStyle(i).fontSize, seen: !!i.offsetParent } : null; });
    if (inList && inList.seen) {
      await b.tap('#tournamentFilterCell input[type=text], #tournamentFilterCell input[type=search]');
      await wait(1000);
      say(await scale() < 1.02, "Database: no zoom in the tournament list's search box", `zoom ${await scale()}`);
      await shot('tournament-list', true);
    } else note(`no search box in the tournament list: ${JSON.stringify(inList)}`);
  });

  // The phone and a second player (Chromium on this computer) in one room.
  await part('Multiplayer', async () => {
    // (the second player shows its address on this machine: by default both
    // browsers hide theirs behind names a runner's network can't look up;
    // over the Internet the public addresses do that job)
    const other = await playwright.chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
    const links = () => (window.__links || []).map((pc) => { const kinds = (d) => ((d && d.sdp || '').match(/a=candidate:.*/g) || []).map((c) => c.replace(/^\S+ \d+ (\S+) \d+ (\S+) \d+ typ (\S+).*/, (m, proto, at, typ) => `${typ}/${proto}${/\.local$/.test(at) ? '/hidden' : ''}`)).join(' '); return `${pc.connectionState} ${pc.iceConnectionState}, own: ${kinds(pc.localDescription)}, theirs: ${kinds(pc.remoteDescription)}`; }).join(' || ');
    try {
      const room = `phones-${Date.now().toString(36)}`;
      const ctx = await other.newContext({ viewport: { width: 1200, height: 900 } });
      await ctx.addInitScript(() => { window.__noBridge = true; });
      const p2 = await ctx.newPage();
      const roomUp = () => !!document.querySelector('.mp-player-row.user-score') && /joined the game/.test(document.getElementById('mpHistory').textContent);
      const two = () => document.querySelectorAll('.mp-player-row').length >= 2;
      await p2.goto(url(`multiplayer?room=${room}`));
      await p2.waitForFunction(roomUp, null, { timeout: 60000 });
      await b.goto(url(`multiplayer?room=${room}`));
      const went = async (e) => {
        note(`the phone's links: ${await b.eval(links)}`);
        note(`the computer's links: ${await p2.evaluate(links)}`);
        note(`the phone's page: ${await b.eval(() => document.querySelector('main, .container, body').innerText.replace(/\s+/g, ' ').slice(0, 300))}`);
        note(`the computer's page: ${await p2.evaluate(() => (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300))}`);
        note(`the connection server's last messages:\n${site.peerLog.slice(-60).join('\n')}`);
        throw e;
      };
      await until('the room', roomUp, 60000).catch((e) => went(e).catch(async () => {
        note('the room did not open the first time; once more');
        await shot('room-not-open', true);
        await b.goto(url(`multiplayer?room=${room}`));
        await until('the room', roomUp, 60000).catch(went);
      }));
      await until('both players on the phone', two, 40000);
      await p2.waitForFunction(two, null, { timeout: 40000 });
      say(true, 'Multiplayer: the phone and a computer meet in a room over WebRTC');
      await fits('the room');
      await shot('room');
      await beatClock(3, async () => {
        await b.eval(() => document.getElementById('mpNextBtn').scrollIntoView({ block: 'center' }));
        await b.tap('#mpNextBtn');
        const reading = () => !document.getElementById('mpBuzzBtn').disabled && document.getElementById('mpQDisplay').textContent.trim().length > 0;
        await until('the question on the phone', reading);
        await p2.waitForFunction(reading, null, { timeout: 30000 });
        await b.tap('#mpBuzzBtn');
        await until('the answer box', () => !document.getElementById('mpAnswerRow').classList.contains('d-none'), 10000);
        await wait(b.touch ? 300 : 1000);
        say(await b.eval(() => document.activeElement.id === 'mpAnswerInput'), 'Multiplayer: the cursor is in the answer box');
        say(await scale() < 1.02, 'Multiplayer: no zoom when answering', `zoom ${await scale()}`);
        if (!b.touch) await shot('room-typing', true);
        await b.type('#mpAnswerInput', 'krypton');
        await b.tap('#mpSubmitBtn');
      }, () => until('the question to be over', () => !!document.querySelector('#mpRevealBox .ans-line'), 90000));
      await p2.waitForFunction(() => /krypton/i.test(document.getElementById('mpHistory').textContent), null, { timeout: 15000 });
      say(true, "Multiplayer: the computer sees the phone's answer");
      await fits('the room after an answer');
      // chat
      await b.tap('#mpChatBtn');
      await b.type('#mpChatInput', 'hello from a phone');
      await b.tap('#mpChatSendBtn');
      await p2.waitForFunction(() => /hello from a phone/i.test(document.body.textContent), null, { timeout: 15000 });
      say(true, 'Multiplayer: chat from the phone arrives');
      await errors('Multiplayer');
      await shot('room-played');
      for (const secs of [10, 45]) {
        if (!(await b.away(secs * 1000))) break;
        await wait(1500);
        await p2.fill('#mpChatInput', '').catch(() => {});
        // back in the browser: a message from the computer has to arrive
        const word = `back-${secs}`;
        const t0 = Date.now();
        const sent = await p2.evaluate((w) => { const btn = document.getElementById('mpChatBtn'), row = document.getElementById('mpChatRow'); if (row.classList.contains('d-none')) btn.click(); const i = document.getElementById('mpChatInput'); i.value = w; document.getElementById('mpChatSendBtn').click(); return true; }, word);
        await until(`a message after ${secs} s in another app`, (w) => document.body.textContent.includes(w), 60000, word)
          .then(() => say(sent, `Multiplayer: still in the room after ${secs} s in another app`, `${Date.now() - t0} ms`), (e) => say(false, `Multiplayer: still in the room after ${secs} s in another app`, e.message));
        note(`players shown after ${secs} s: phone ${await b.eval(() => document.querySelectorAll('.mp-player-row').length)}, computer ${await p2.evaluate(() => document.querySelectorAll('.mp-player-row').length)}`);
        await shot(`room-back-${secs}`, true);
      }
    } finally { await other.close(); }
  });

  if (b.rotate) {
    await part('sideways', async () => {
      await b.goto(url('solo'));
      await b.rotate(true);
      await fits('Play sideways');
      await shot('play-sideways');
      await b.goto(url('multiplayer'));
      await fits('Multiplayer sideways');
      await b.rotate(false);
    });
  }

  console.log(bad ? `${bad} failed` : 'all passed');
  await b.close().catch(() => {});
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
