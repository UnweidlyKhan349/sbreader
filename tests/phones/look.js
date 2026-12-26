#!/usr/bin/env node
/* Opens the site's main pages in the running iOS simulator without a driver:
   each page reports by itself what happened (site.js, SB_REPORT), and the
   whole screen is photographed. For old iPhones, whose Safari safaridriver
   may not reach. SB_ROOT serves another copy, such as the live site's.

     SB_REPORT=1 node tests/phones/look.js [--shots dir]

   SB_LOOK_WITH=chromium opens them in Playwright's browser instead, to try
   this script without a Mac. */
process.env.SB_REPORT = '1';
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { startSite, REPORT_PORT } = require('./site');

const at = process.argv.indexOf('--shots');
const shots = at > 0 ? process.argv[at + 1] : path.join(require('os').tmpdir(), 'phone-look');
fs.mkdirSync(shots, { recursive: true });
const sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { timeout: 180000, stdio: 'ignore' });

(async () => {
  const site = await startSite();
  const got = new Map();
  http.createServer((req, res) => {
    let s = '';
    req.on('data', (d) => { s += d; }).on('end', () => { try { const r = JSON.parse(s); got.set(r.path, r); } catch (e) { /* not a report */ } res.setHeader('access-control-allow-origin', '*'); res.end(); });
  }).listen(REPORT_PORT, '127.0.0.1');
  let page = null;
  if (process.env.SB_LOOK_WITH) page = await (await require('playwright')[process.env.SB_LOOK_WITH].launch()).newPage();
  let bad = 0;
  for (const p of ['about', 'solo', 'database', 'multiplayer', 'set-list', 'sets/sbst/1']) {
    // (the first page waits for the phone's first Safari; a lost one is asked
    // for again, but not too soon: that drops the page still loading, and a
    // page's report can itself take 40 seconds after it has loaded)
    for (let i = 0; i < 5 && !got.has('/' + p); i++) {
      if (page) await page.goto(site.url + p); else try { sim('openurl', 'booted', site.url + p); } catch (e) { console.log(`note ${p}: ${String(e.message).split('\n')[0]}`); }
      for (const end = Date.now() + 120000; Date.now() < end && !got.has('/' + p);) await new Promise((r) => setTimeout(r, 500));
    }
    const r = got.get('/' + p);
    if (r && p === 'about') console.log('#', r.agent);
    const why = !r ? 'no report' : [...r.errors, r.wide > r.width + 1 ? `${r.wide} px wide on ${r.width}` : '', p === 'solo' && !r.question ? 'no question shown' : '', p === 'database' && !r.found ? 'no results' : ''].filter(Boolean).join(' | ');
    if (why) bad++;
    console.log(`${why ? 'FAIL' : 'ok  '} /${p}: ${why || r.question || r.found || `${r.width} px`}`);
    const f = path.join(shots, `look-${p.replace(/\W+/g, '-')}.png`);
    try { if (page) await page.screenshot({ path: f }); else sim('io', 'booted', 'screenshot', f); } catch (e) { console.log(`note no picture of ${p}`); }
  }
  console.log(bad ? `${bad} failed` : 'all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
