#!/usr/bin/env node
/* Each subject's frequency list is a page of its own (since December 1,
   2026), as QB Reader gives each category its own list page, under the
   index: frequency-list/biology.html, frequency-list/chemistry.html, …
   served as /frequency-list/biology and so on. They are built from
   frequency-list/index.html (its head, with its <base href="/">, navbar and
   scripts) and data/frequency.json, with the table
   written into the page, so a list shows without any download and search
   engines see it. node tools/meta-counts.js rebuilds them whenever the bank
   changes; a test fails if one is out of date.

     node tools/build-frequency-pages.js           write the pages
     node tools/build-frequency-pages.js --check   exit 1 if any is stale
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'js', 'data.js'));
const SBData = globalThis.SBData;

const LIMIT = 50;
const SITE = 'https://sbreader.org/';
// The address of each subject's page.
const SLUGS = { bio: 'biology', chem: 'chemistry', ess: 'earth-and-space', energy: 'energy', math: 'math', phys: 'physics' };

function pageName(key) { return 'frequency-list/' + (SLUGS[key] || key); }

function replaceOnce(html, from, to) {
  if (!html.includes(from)) throw new Error('frequency-list/index.html has no ' + JSON.stringify(from));
  return html.replace(from, () => to);
}

function listHtml(key, label, list) {
  const esc = SBData.escapeHtml;
  const rows = list.slice(0, LIMIT).map(({ answer, count }, i) => {
    const href = 'database?' + new URLSearchParams({ answer, subject: key }).toString();
    return `      <tr><td>${i + 1}</td><td><a class="text-body text-decoration-none" href="${esc(href)}">${SBData.renderMathHTML(answer)}</a></td><td>${count}</td></tr>`;
  }).join('\n');
  return `<div class="container-xl mt-3 mb-5 pb-5" id="freqPage" data-subject="${esc(key)}">
  <div class="d-flex flex-wrap justify-content-between align-items-start column-gap-3 mb-3 freq-head">
    <div class="lead" id="freqTitle">The ${LIMIT} most frequent answers in ${esc(label)} questions:</div>
    <div class="text-nowrap ms-auto"><a href="frequency-list/">Back to all frequency lists</a></div>
  </div>
  <p>Click on an answer to search for it in the database:</p>
  <table class="table table-hover">
    <thead><tr><th scope="col">#</th><th scope="col">Answer</th><th scope="col">Frequency</th></tr></thead>
    <tbody class="table-group-divider" id="frequency-list">
${rows}
    </tbody>
  </table>
</div>`;
}

// { 'frequency-list/biology.html': html, … }
function expectedPages() {
  const template = fs.readFileSync(path.join(ROOT, 'frequency-list', 'index.html'), 'utf8');
  const lists = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'frequency.json'), 'utf8'));
  const out = {};
  for (const key of Object.keys(lists)) {
    const label = SBData.subjectLabel(key);
    const name = pageName(key);
    const desc = `The ${LIMIT} most frequent answers in Science Bowl ${label} questions, from 100,000+ real toss-ups and bonuses.`;
    let html = template;
    html = replaceOnce(html, '<!DOCTYPE html>\n', `<!DOCTYPE html>\n<!-- Built by tools/build-frequency-pages.js from frequency-list/index.html and data/frequency.json (node tools/meta-counts.js); don't edit by hand. -->\n`);
    html = replaceOnce(html, '<title>SBReader - Frequency List</title>', `<title>SBReader - Frequency List - ${label}</title>`);
    html = html.replace(/<meta (name|property)="(description|og:description)" content="[^"]*" \/>/g, (m, a, b) => `<meta ${a}="${b}" content="${SBData.escapeHtml(desc)}" />`);
    html = replaceOnce(html, `<link rel="canonical" href="${SITE}frequency-list/" />`, `<link rel="canonical" href="${SITE}${name}" />`);
    html = replaceOnce(html, `<meta property="og:url" content="${SITE}frequency-list/" />`, `<meta property="og:url" content="${SITE}${name}" />`);
    html = replaceOnce(html, '<meta property="og:title" content="Frequency List – SBReader" />', `<meta property="og:title" content="${SBData.escapeHtml(label)} Frequency List – SBReader" />`);
    // This page needs neither meta.json nor the script that draws the index.
    html = html.replace(/<link rel="preload" href="data\/meta\.json"[^>]*>\n/, '');
    html = html.replace(/<script src="js\/frequency-list\.js[^"]*"><\/script>\n/, '');
    html = replaceOnce(html, '<h1 class="visually-hidden" id="pageHeading">Frequency List</h1>', `<h1 class="visually-hidden" id="pageHeading">Frequency List: ${SBData.escapeHtml(label)}</h1>`);
    html = html.replace(/<div class="container-xl mt-3 mb-5 pb-5" id="freqPage">[\s\S]*?\n<\/div>/, () => listHtml(key, label, lists[key] || []));
    out[name + '.html'] = html;
  }
  return out;
}

module.exports = { expectedPages, pageName, SLUGS };

if (require.main === module) {
  const pages = expectedPages();
  const stale = Object.entries(pages).filter(([f, html]) => {
    const p = path.join(ROOT, f);
    return !fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== html;
  }).map(([f]) => f);
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error('Out of date:', stale.join(', ')); process.exit(1); }
    console.log('The frequency-list pages are up to date.');
  } else {
    for (const f of stale) fs.writeFileSync(path.join(ROOT, f), pages[f]);
    console.log(`Wrote ${stale.length} frequency-list page(s)${stale.length ? ': ' + stale.join(', ') : ''}.`);
  }
}
