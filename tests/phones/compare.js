#!/usr/bin/env node
/* Temporary (January 1, 2027): two versions of the site in turn in one tab
   of the same phone, many times over: a double tap on Play's Next (does the
   page zoom in?) and a room with a second player (does it open?).
     node tests/phones/compare.js iphone|bridge <minutes> name=folder ... */
process.env.SB_BRIDGE = '1';
const playwright = require('playwright');
const { startSite, copySite } = require('./site');
const { open, wait } = require('./browsers');
const { startServer } = require('../e2e/helpers');
const [kind, minutes, ...dirs] = process.argv.slice(2);
(async () => {
  const site = await startSite();
  const arms = [];
  for (const d of dirs) { const [name, root] = d.split('='); arms.push({ name, url: (await startServer(copySite(root))).url, zoomed: 0, still: 0, missed: 0, opened: 0, failed: 0, times: [] }); }
  const b = await open(kind, arms.map((a) => Number(new URL(a.url).port)).concat(site.port, site.peerPort));
  console.log(`# ${b.version}`);
  const until = async (fn, ms) => { for (const end = Date.now() + ms; ;) { try { if (await b.eval(fn)) return true; } catch (e) { if (Date.now() > end) throw e; } if (Date.now() > end) return false; await wait(200); } };
  await b.goto(site.url + 'tap-test'); await b.aim();
  const other = await playwright.chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const ctx = await other.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.addInitScript(() => { window.__noBridge = true; });
  const roomUp = () => !!document.querySelector('.mp-player-row.user-score') && /joined the game/.test(document.getElementById('mpHistory').textContent);
  const zoom = async (a, i) => {
    await b.goto(a.url + 'solo');
    if (!(await until(() => /\d/.test(document.getElementById('matchCount').textContent), 60000))) throw new Error('no bank');
    if (i % 2) await wait(3000); // (half the time the page has long settled)
    const hit = await b.twice('#nextBtn'), z = await b.eval(() => visualViewport.scale);
    const on = hit.length > 0 && hit.every((h) => /#nextBtn/.test(h));
    a[!on ? 'missed' : z > 1.02 ? 'zoomed' : 'still']++;
    console.log(`${a.name} zoom ${z.toFixed(2)}${i % 2 ? ' settled' : ''}${on ? '' : ' MISSED'} (${hit.map((h) => h.split(' ')[0]).join(' ')})`);
  };
  const room = async (a) => {
    const name = `phones-${Date.now().toString(36)}`, from = site.peerLog.length, p2 = await ctx.newPage();
    try {
      await p2.goto(`${a.url}multiplayer?room=${name}`);
      await p2.waitForFunction(roomUp, null, { timeout: 60000 });
      const t0 = Date.now();
      await b.goto(`${a.url}multiplayer?room=${name}`);
      const ok = await until(roomUp, 60000), secs = (Date.now() - t0) / 1000;
      a[ok ? 'opened' : 'failed']++; if (ok) a.times.push(secs);
      console.log(`${a.name} room ${ok ? 'opened' : 'DID NOT OPEN'} ${secs.toFixed(1)} s`);
      if (!ok || secs > 20) console.log(`  says: ${await b.eval(() => document.body.innerText.replace(/\s+/g, ' ').match(/Couldn't open.{0,160}|(Still c|C)onnecting to.{0,60}|$/)[0])}\n${site.peerLog.slice(from < 340 ? from : -50).slice(0, 60).join('\n')}`);
    } finally { await p2.close(); }
  };
  const end = Date.now() + minutes * 60000;
  for (let i = 0; Date.now() < end; i++) {
    const order = arms.map((a) => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    for (const [what, fn] of [['zoom', zoom], ['room', room]]) for (const a of order) {
      if (what === 'room' ? /^z/.test(a.name) : a.name === 'new') continue; // (z…: tries at the zoom; new: at the room)
      await fn(a, i).catch((e) => console.log(`${a.name} ${what} broke: ${e.message.slice(0, 160)}`));
    }
  }
  for (const a of arms) { a.times.sort((x, y) => x - y); console.log(`TOTAL ${a.name}: zoomed ${a.zoomed}, not ${a.still}, missed ${a.missed}; room opened ${a.opened}, not ${a.failed}, median ${a.times[a.times.length >> 1]} s, slowest ${a.times[a.times.length - 1]} s`); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
