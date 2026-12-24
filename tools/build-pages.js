#!/usr/bin/env node
/* Builds a real HTML page for every set and packet, so search engines can
   find each tournament and its questions, plus a sitemap that lists them.

     node tools/build-pages.js <siteDir> [<the live site's page-dates.json>]

   writes into <siteDir> (the deploy copy of the site; see
   .github/workflows/deploy.yml):
     sets/<slug>/index.html  the set's packets      -> /sets/<slug>/
     sets/<slug>/<n>.html    every question in a packet, with answers -> /sets/<slug>/<n>
     set-list.html           the Set List with every set's row and link in it
     page-dates.json         each page's words (a hash) and the day they last
                             changed, for the next deploy (see pageDates)
     sitemap.xml             the main pages, then every set and packet
                             (but a packet that is another set's packet asked
                             again: see duplicateCanonicals)

   Each page is set.html / packet.html (which have <base href="/">: the site
   is served from the domain root) with the content already in the HTML and
   data-set / data-packet on #setPage, so js/set-pages.js redraws it with the
   interactive parts (downloads, Report links, enlarging figures). */
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://sbreader.org/';
globalThis.window = globalThis;
require(path.join(ROOT, 'js', 'data.js'));
const SBData = globalThis.SBData;
require(path.join(ROOT, 'js', 'play-common.js'));
const SBPlay = globalThis.SBPlay;
const { escapeHtml } = SBData;

function heading(html) {
  return `<div class="float-row mb-3"><span class="float-start">${html}</span><a class="float-end" href="set-list">Back to all sets</a></div>`;
}

// (As js/set-pages.js draws them: every question the packets have, played
// or not, counted alike.)
function setBody(t, packets) {
  const rows = packets.map((p, i) => {
    const tu = p.questions.filter((q) => q.qtype === 'tossup').length;
    const b = p.questions.length - tu;
    return `<tr><td>${i + 1}</td><td><a href="sets/${encodeURIComponent(t.slug)}/${i + 1}">${escapeHtml(p.label)}</a></td><td>${tu}</td><td>${b}</td></tr>`;
  }).join('');
  return heading(`View ${escapeHtml(t.name)} here:`)
    + SBData.tournamentSourceHTML(t, packets)
    + '<div class="table-responsive"><table class="table table-hover"><thead><tr><th scope="col">#</th><th scope="col">Packet Name</th><th scope="col"><span class="d-none d-sm-inline"># of Toss-ups</span><span class="d-sm-none">TUs</span></th><th scope="col"><span class="d-none d-sm-inline"># of Bonuses</span><span class="d-sm-none">Bonuses</span></th>'
    + `</tr></thead><tbody class="table-group-divider">${rows}</tbody></table></div>`;
}

function figures(q) {
  const ims = q.images || [];
  return '<div class="q-figures">' + ims.map((im, k) => `<img class="q-figure" src="${escapeHtml(im.src)}"${im.w && im.h ? ` width="${im.w}" height="${im.h}"` : ''} alt="${ims.length > 1 ? `Figure ${k + 1} for this question` : 'Figure for this question'}" loading="lazy" decoding="async">`).join('') + '</div>';
}

function packetBody(t, p, n) {
  let html = heading(`Packet ${n} (${escapeHtml(p.label)}) of <a href="sets/${encodeURIComponent(t.slug)}/">${escapeHtml(t.name)}</a>:`)
    + SBData.packetSourceHTML(p);
  html += p.questions.map((q, i) => {
    return '<div class="packet-question">'
      + `<div class="q-text">${escapeHtml(String(q.num || i + 1))}. ${SBData.packetReadoutHTML(q)}</div>`
      + (q.visual ? figures(q) : '')
      + (q.choices ? `<div>${SBData.packetChoicesHTML(q)}</div>` : '')
      + `<div>${SBData.packetAnswerHTML(q)}</div>`
      + '</div>';
  }).join('<hr>');
  return html;
}

// set.html / packet.html with this page's title, main heading (not shown),
// description, address and content filled in.
function fillTemplate(template, { title, heading, description, urlPath, data, body }) {
  if (!template.includes('<base href="/" />')) throw new Error('<base href="/" /> not found in the template');
  let out = template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>\n<link rel="canonical" href="${SITE}${urlPath}" />`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeHtml(description)}" />`);
  const h1 = /<h1 class="visually-hidden" id="pageHeading">[^<]*<\/h1>/;
  if (!h1.test(out)) throw new Error('#pageHeading not found in the template');
  out = out.replace(h1, () => `<h1 class="visually-hidden" id="pageHeading">${escapeHtml(heading)}</h1>`);
  const open = out.match(/<div class="container-xl mt-3 mb-5 pb-5" id="setPage">[\s\S]*?<\/div>\n<\/div>/);
  if (!open) throw new Error('#setPage not found in the template');
  const attrs = Object.entries(data).map(([k, v]) => ` data-${k}="${escapeHtml(String(v))}"`).join('');
  out = out.replace(open[0], `<div class="container-xl mt-3 mb-5 pb-5" id="setPage"${attrs}>\n${body}\n</div>`);
  return out;
}

// A packet that is mostly another set's packet asked again (the same round
// sent to two tournaments) shows the same questions as that packet's page.
// Google then keeps one of the two and reported the other as "Google chose
// different canonical than user" (seen December 14, 2026). So such a page
// names the packet where most of its questions are played as its canonical
// address, and only that one goes in the sitemap. "Most": at least half of
// the page's questions are copies played on that one other page.
// pages: [{ url, ids, removedIds }] -> Map(url -> canonical url of another page)
function duplicateCanonicals(pages, aliases) {
  const pageOf = new Map();
  for (const pg of pages) for (const id of pg.ids) pageOf.set(id, pg.url);
  const direct = new Map();
  for (const pg of pages) {
    const votes = new Map();
    for (const id of pg.removedIds) {
      const kept = aliases[id];
      const other = kept != null ? pageOf.get(kept) : null;
      if (other && other !== pg.url) votes.set(other, (votes.get(other) || 0) + 1);
    }
    const best = [...votes].sort((x, y) => y[1] - x[1])[0];
    if (best && best[1] * 2 >= pg.ids.length + pg.removedIds.length) direct.set(pg.url, best[0]);
  }
  // Follow a chain to the page that is its own canonical (no loops).
  const out = new Map();
  for (const url of direct.keys()) {
    let to = direct.get(url);
    const seen = new Set([url]);
    while (direct.has(to) && !seen.has(to)) { seen.add(to); to = direct.get(to); }
    if (to !== url && !direct.has(to)) out.set(url, to);
  }
  return out;
}

// The day each page last changed, for the sitemap's <lastmod>. Until
// December 24, 2026 every deploy gave every page that day's date, and search
// engines learn to ignore dates like that. Now each deploy publishes
// page-dates.json (address -> [hash of the page's words, date]), and the next
// one compares: the same words keep their date, other words or a new page get
// today's. A page not known to have changed (the first time, or when the live
// file couldn't be read: previous is null) has no date, and its <lastmod> is
// left out. Only the words and pictures count, not the markup.
function pageDates(pages, previous, today) {
  const out = {};
  for (const { url, title, body } of pages) {
    const words = (title + ' ' + body.replace(/<img[^>]*? src="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    const hash = crypto.createHash('sha256').update(words).digest('hex').slice(0, 12);
    const was = previous && previous[url];
    out[url] = [hash, was && was[0] === hash ? was[1] : previous ? today : null];
  }
  return out;
}

// The Set List with its rows in the HTML, in the order the page first shows
// them (newest first, then by name). Without them the only links to the set
// pages were ones a script adds (until December 24, 2026).
function setListPage(template, tournaments) {
  const rows = tournaments.slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || a.name.localeCompare(b.name))
    .map((t) => SBData.setListRowHTML(t, 'en-US')).join('\n');
  const empty = '<tbody class="table-group-divider" id="set-metadata-list"></tbody>';
  const spinner = 'spinner-border" id="spinner"';
  if (!template.includes(empty) || !template.includes(spinner)) throw new Error('#set-metadata-list or #spinner not found in set-list.html');
  return template.replace(empty, () => empty.replace('></', `>\n${rows}\n</`)).replace(spinner, 'spinner-border d-none" id="spinner"');
}

function build(outDir, { previous = null, today = new Date().toISOString().slice(0, 10) } = {}) {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
  const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'bank', 'aliases.json'), 'utf8'));
  SBData.meta = SBData.normalizeMeta(meta);
  const setTpl = fs.readFileSync(path.join(ROOT, 'set.html'), 'utf8');
  const packetTpl = fs.readFileSync(path.join(ROOT, 'packet.html'), 'utf8');
  const urls = [];
  const dated = [];
  const packetPages = [];
  let pages = 0;
  for (const t of meta.tournaments) {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'bank', t.slug + '.json'), 'utf8'));
    SBData.questions = SBData.expandQuestions({ tournaments: [t] }, [{ slug: t.slug, packets: raw }]);
    SBData.byId = new Map(SBData.questions.map((q) => [q.id, q]));
    const removedFile = path.join(ROOT, 'data', 'removed', t.slug + '.json');
    const removed = fs.existsSync(removedFile) ? SBData.expandRemoved(t, JSON.parse(fs.readFileSync(removedFile, 'utf8'))) : [];
    const packets = SBPlay.packetsOf(t.slug, removed);
    // The subjects the packets print (as js/set-pages.js shows them).
    const printedFile = path.join(ROOT, 'data', 'packet-subjects', t.slug + '.json');
    const printed = fs.existsSync(printedFile) ? JSON.parse(fs.readFileSync(printedFile, 'utf8')) : {};
    packets.forEach((p) => SBData.applyPacketSubjects(p.questions, printed));
    // And the packets' wording.
    const wordingFile = path.join(ROOT, 'data', 'packet-wording', t.slug + '.json');
    if (fs.existsSync(wordingFile)) packets.forEach((p) => SBData.applyPacketWording(p.questions, JSON.parse(fs.readFileSync(wordingFile, 'utf8'))));
    const dir = path.join(outDir, 'sets', t.slug);
    fs.mkdirSync(dir, { recursive: true });
    const level = t.level === 'ms' ? 'middle school' : 'high school';
    const page = {
      title: `SBReader - ${t.name}`,
      heading: t.name,
      description: `${t.name}: ${packets.reduce((n, p) => n + p.questions.length, 0).toLocaleString('en-US')} ${level} Science Bowl questions in ${packets.length} packets, with answers.`,
      urlPath: `sets/${t.slug}/`,
      data: { set: t.slug },
      body: setBody(t, packets),
    };
    fs.writeFileSync(path.join(dir, 'index.html'), fillTemplate(setTpl, page));
    urls.push(`sets/${t.slug}/`);
    dated.push({ url: `sets/${t.slug}/`, title: page.title, body: page.body });
    pages++;
    packets.forEach((p, i) => {
      const n = i + 1;
      packetPages.push({
        url: `sets/${t.slug}/${n}`,
        file: path.join(dir, n + '.html'),
        ids: p.questions.filter((q) => !q.removed).map((q) => q.id),
        removedIds: p.questions.filter((q) => q.removed).map((q) => q.id),
        page: {
          title: `SBReader - ${t.name} ${p.label}`,
          heading: `${t.name} ${p.label}`,
          description: `${t.name} ${p.label}: ${p.questions.length} Science Bowl toss-ups and bonuses, with answers.`,
          data: { set: t.slug, packet: n },
          body: packetBody(t, p, n),
        },
      });
    });
  }
  const canonicals = duplicateCanonicals(packetPages, aliases);
  for (const pg of packetPages) {
    const canonical = canonicals.get(pg.url);
    fs.writeFileSync(pg.file, fillTemplate(packetTpl, { ...pg.page, urlPath: canonical || pg.url }));
    if (!canonical) {
      urls.push(pg.url);
      dated.push({ url: pg.url, title: pg.page.title, body: pg.page.body });
    }
    pages++;
  }
  // The sitemap: the main pages (from the repo's sitemap.xml), then these.
  const base = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const dates = pageDates(dated, previous, today);
  fs.writeFileSync(path.join(outDir, 'page-dates.json'), JSON.stringify(dates) + '\n');
  const extra = urls.map((u) => `  <url><loc>${SITE}${u}</loc>${dates[u][1] ? `<lastmod>${dates[u][1]}</lastmod>` : ''}<priority>${u.endsWith('/') ? '0.5' : '0.4'}</priority></url>`).join('\n');
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), base.replace('</urlset>', extra + '\n</urlset>'));
  fs.writeFileSync(path.join(outDir, 'set-list.html'), setListPage(fs.readFileSync(path.join(ROOT, 'set-list.html'), 'utf8'), meta.tournaments));
  return { pages, urls: urls.length, copies: canonicals.size, changed: Object.values(dates).filter((d) => d[1] === today).length };
}

module.exports = { build, fillTemplate, duplicateCanonicals, pageDates };

if (require.main === module) {
  const outDir = process.argv[2];
  if (!outDir) { console.error('Usage: node tools/build-pages.js <siteDir> [<previous page-dates.json>]'); process.exit(1); }
  let previous = null;
  try { if (process.argv[3]) previous = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')); } catch (err) { console.log(`No earlier page dates (${err.message}); pages get no date this time.`); }
  const r = build(path.resolve(outDir), { previous });
  console.log(`Built ${r.pages} set and packet pages; the sitemap lists ${r.urls} of them (${r.copies} packets asked again in another set point to that set's packet). Dated today, as new or changed: ${r.changed}.`);
}
