// Every link the pages' scripts write while they run (the finished files'
// own links are tests/links.test.js's): on each kind of page, on every
// set's page and on the database's question cards. A link inside the site
// must open a page the deploy makes; one
// outside must be a packet's address from the bank, or one a page or
// meta.json holds. (December 22, 2026.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { chromium, startServer, newContext } = require('./helpers');
const { buildSite } = require('../../tools/site-links.js');

const PAGES = ['', 'about', 'tips', 'solo', 'multiplayer', 'set-list', 'frequency-list', 'frequency-list/biology', 'login', 'signup', 'forgot-password', 'account', 'stats', 'graphs', 'stars', 'offline', 'no-such-page', 'sets/lost-3-ms/10', 'sets/mira-loma-question-database/1', 'sets/nsb-regs/3', 'database?answer=mitochondria', 'database?tournament=icsbt-2'];
let dir; let server; let browser; let known; let slugs;
test.before(async () => {
  dir = buildSite();
  server = await startServer(dir);
  browser = await chromium.launch();
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'meta.json'), 'utf8'));
  slugs = meta.tournaments.map((t) => t.slug);
  known = new Set(meta.tournaments.map((t) => t.source).filter(Boolean));
  for (const d of ['bank', 'removed']) for (const f of fs.readdirSync(path.join(dir, 'data', d))) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'data', d, f), 'utf8'));
    if (Array.isArray(j)) for (const p of j) if (p.u) known.add(p.u);
  }
});
test.after(async () => { await browser.close(); await server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const isFile = (p) => [p, p + '.html', path.join(p, 'index.html')].some((x) => { const f = path.join(dir, x); return fs.existsSync(f) && fs.statSync(f).isFile(); });
const outside = new Map();
async function check(page, name) {
  // "javascript:", an empty href and "#" go nowhere unless a script catches them.
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => a.hasAttribute('href') && a.offsetParent !== null).map((a) => [a.getAttribute('href'), a.href, a.textContent.trim().slice(0, 40), a.getAttribute('role') || '']));
  const bad = [];
  for (const [raw, href, text, role] of hrefs) {
    if (role === 'button' || /^mailto:/.test(raw)) continue;
    if (raw === '#' && (text === 'Stats' || text === 'Report')) continue;   // a question card's buttons, tested in pages.e2e.js
    if (!raw || raw === '#' || /^javascript:|undefined|null|\[object/.test(raw)) { bad.push([name, raw, text]); continue; }
    const u = new URL(href);
    if (u.origin === new URL(server.url).origin) {
      if (!isFile(decodeURIComponent(u.pathname))) bad.push([name, raw, text]);
    } else if (!outside.has(href)) outside.set(href, name);
  }
  return bad;
}
// Set pages link the whole tournament: a folder, a listing or a site made
// from the packets' addresses.
const place = (u) => known.has(u) || known.has(u.replace(/#.*$/, '')) || [...known].some((k) => k.startsWith(u) || (k.split('/')[2] === u.split('/')[2]));

test('every link on every page, as its script writes it, opens something', async () => {
  const ctx = await newContext(browser);
  const queue = [...PAGES, ...slugs.map((s) => `sets/${s}/`)];
  const bad = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.dismiss());
    while (queue.length) {
      const p = queue.shift();
      await page.goto(server.url + p, { waitUntil: 'load' });
      if (/^sets\/[^/]+\/$/.test(p)) await page.waitForSelector('.set-source a, table a');
      else await page.waitForTimeout(1500);
      bad.push(...await check(page, p || 'home'));
    }
  }));
  await ctx.close();
  assert.deepStrictEqual(bad, []);
  if (process.env.SB_LINKS_OUT) fs.writeFileSync(process.env.SB_LINKS_OUT, [...outside].map((x) => x.join('\t')).join('\n') + '\n');
});

test('links out of the site from a set, a packet or a question are the packets\' own', () => {
  const bad = [...outside].filter(([u, name]) => /^(sets\/|database\?)/.test(name) && !/scibowl\.live\/packets\/|github\.com\/|\/\/(www\.)?(sbreader|qbreader|isobowl)/.test(u) && !place(u));
  assert.deepStrictEqual(bad, []);
});
