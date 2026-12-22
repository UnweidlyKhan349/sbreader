// Every page carries the same <head> essentials (analytics, icons, manifest,
// theme colours), and every indexable page its search and link-preview tags.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
// (Not Google's verification file, which isn't a page people browse.)
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f))
  // The frequency lists live in a folder of their own (frequency-list/biology, …).
  .concat(fs.readdirSync(path.join(ROOT, 'frequency-list')).filter((f) => f.endsWith('.html')).map((f) => 'frequency-list/' + f));
const head = (f) => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); return s.slice(0, s.indexOf('</head>')); };

const EVERY_PAGE = {
  'Google tag': /googletagmanager\.com\/gtm\.js\?id=GTM-MHDN9VXB/,
  charset: /<meta charset="UTF-8" \/>/,
  viewport: /<meta name="viewport" content="width=device-width, initial-scale=1\.0" \/>/,
  title: /<title>SBReader - [^<]+<\/title>/,
  Bootstrap: /href="\/?css\/bootstrap\.min\.css\?v=/,
  stylesheet: /href="\/?css\/style\.css\?v=/,
  'site.js': /src="\/?js\/site\.js\?v=/,
  'favicon.ico': /<link rel="icon" href="\/?favicon\.ico" sizes="32x32" \/>/,
  'favicon.svg': /<link rel="icon" href="\/?favicon\.svg" type="image\/svg\+xml" \/>/,
  'apple-touch-icon': /<link rel="apple-touch-icon" href="\/?apple-touch-icon\.png" \/>/,
  manifest: /<link rel="manifest" href="\/?site\.webmanifest" \/>/,
  'home-screen name': /<meta name="apple-mobile-web-app-title" content="SBReader" \/>/,
  'light theme colour': /<meta name="theme-color" content="#dfebfb" media="\(prefers-color-scheme: light\)" \/>/,
  'dark theme colour': /<meta name="theme-color" content="#333333" media="\(prefers-color-scheme: dark\)" \/>/,
};

test('every page has the shared head tags', () => {
  const missing = [];
  for (const f of pages) {
    const h = head(f);
    for (const [name, re] of Object.entries(EVERY_PAGE)) if (!re.test(h)) missing.push(`${f}: ${name}`);
  }
  assert.deepStrictEqual(missing, []);
});

// A screen reader can jump past the navbar to the page's own content
// (added December 22, 2026).
test('every page keeps its content, title included, in one <main> after the navbar', () => {
  const wrong = pages.filter((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const [nav, open, h1, close] = [s.indexOf('</nav>'), s.indexOf('<main>'), s.indexOf('<h1'), s.indexOf('</main>')];
    return s.split('<main>').length !== 2 || !(nav < open && open < close) || (h1 >= 0 && !(open < h1 && h1 < close));
  });
  assert.deepStrictEqual(wrong, []);
});

test('every indexable page has a description, a canonical address and link-preview tags', () => {
  const missing = [];
  // set.html and packet.html are templates: their canonical is the static page (js/set-pages.js).
  for (const f of pages.filter((p) => !/name="robots" content="noindex"/.test(head(p)) && p !== 'set.html' && p !== 'packet.html')) {
    const h = head(f);
    const address = 'https://sbreader.org/' + f.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    if (!/<meta name="description" content="[^"]{50,}" \/>/.test(h)) missing.push(`${f}: description`);
    if (!h.includes(`<link rel="canonical" href="${address}" />`)) missing.push(`${f}: canonical ${address}`);
    if (!h.includes(`<meta property="og:url" content="${address}" />`)) missing.push(`${f}: og:url`);
    for (const tag of ['og:type', 'og:site_name', 'og:title', 'og:description']) if (!h.includes(`property="${tag}"`)) missing.push(`${f}: ${tag}`);
    if (!h.includes('<meta name="twitter:card" content="summary" />')) missing.push(`${f}: twitter:card`);
  }
  assert.deepStrictEqual(missing, []);
});

test('every page in the sitemap exists and is indexable', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  for (const [, url] of sitemap.matchAll(/<loc>https:\/\/sbreader\.org\/([^<]*)<\/loc>/g)) {
    const f = url === '' || url.endsWith('/') ? url + 'index.html' : url + '.html';
    assert.ok(pages.includes(f), `${f} is in the sitemap but isn't a page`);
    assert.doesNotMatch(head(f), /noindex/, `${f} is in the sitemap but noindex`);
  }
});

test('every page has exactly one main heading (<h1>)', () => {
  // Screen readers and search engines use it as the page's title. Pages
  // with no visible title have one that isn't shown (class="visually-hidden").
  const wrong = [];
  for (const f of pages) {
    const n = (fs.readFileSync(path.join(ROOT, f), 'utf8').match(/<h1[\s>]/g) || []).length;
    if (n !== 1) wrong.push(`${f}: ${n}`);
  }
  assert.deepStrictEqual(wrong, []);
});
