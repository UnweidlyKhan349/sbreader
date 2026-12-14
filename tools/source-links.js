#!/usr/bin/env node
/* Picks the best link to each question's source packet (December 14, 2026).

     node tools/source-links.js            what would change (a report)
     node tools/source-links.js --write    change data/bank/ and data/removed/

   then node tools/ingest/sources.js, fetch.js and extract.js, build.js
   --write-corrections, node tools/meta-counts.js and npm test.

   What a reader gets from each kind of link was looked at in a browser:
   a PDF file served as is (LeBot, oly.mehvix.com, OSTI, CSUN) opens right at
   the question's page (`pg`, added as #page=N); a file in Google Drive opens
   in Drive's viewer at page 1; a Google Doc opens at the top and can still be
   edited by its authors; a Drive folder leaves the reader to find the file.
   So, best first:
     1. the same round's PDF on LeBot or oly.mehvix.com, when that file holds
        the question (matched by its text: two of three 40-letter pieces,
        ignoring case, spacing and punctuation), and the file is the round's
        (its name has the round label, or most of the packet's questions are
        found in it), at the question's page;
     2. for a question linked to a Drive folder, the file inside the folder
        that holds it (named for the question's round first, then a PDF
        before a Google Doc, Word file or slides);
     3. otherwise the link it has.
   Questions already linked to a PDF, a GitHub file or a database stay.

   The PDFs LeBot serves are listed in scibowl.live's script and
   oly.mehvix.com's in its file_structure.js; both lists are fetched once
   into .ingest/mirrors.json. A Drive folder's files (Google Docs and Slides
   too) are listed once into .ingest/folders/. Files not already downloaded
   by the ingest steps are fetched into .ingest/raw/ (as fetch.js would) and
   read with extract.js. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, RAW, TEXT, WORK, hash } = require('./ingest/lib/common');
const { extract } = require('./ingest/extract');
const { unpack, pack } = require('./bank.js');

// Drive files that were replaced in their folder (the old id answers 404).
const REPLACED = {
  // LOST 3 HS RR 5: re-uploaded to the tournament's folder as "[HS] RR5.pdf".
  'https://drive.google.com/file/d/1A8cs0HrdDhoYBMmi7jFx0XC-gfcGRJB0/view': 'https://drive.google.com/file/d/1VqC_XZwvA2dtKzsZ0HaeJ9FT8_lmMYEt/view',
};

const isDrive = (u) => /^https:\/\/(drive|docs)\.google\.com\//.test(u || '');
const isFolder = (u) => /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(u || '');
const isMirror = (u) => /^https:\/\/(lebot\.djiang\.xyz|oly\.mehvix\.com)\//.test(u || '');
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const dirOf = (u) => u.split('/').slice(0, -1).join('/');
const nameOf = (u) => { try { return decodeURIComponent(u.split('/').pop()); } catch (e) { return u.split('/').pop(); } };

function curl(url) {
  return execFileSync('curl', ['-sL', '--max-time', '180', '-A', 'Mozilla/5.0', url], { maxBuffer: 1 << 28 });
}

// Every PDF LeBot (through scibowl.live) and oly.mehvix.com list.
function mirrorList() {
  const file = path.join(WORK, 'mirrors.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const page = curl('https://www.scibowl.live/packets').toString('utf8');
  const script = (page.match(/assets\/index-[\w-]+\.js/) || [])[0];
  if (!script) throw new Error("scibowl.live's script not found");
  const js = curl('https://www.scibowl.live/' + script).toString('utf8');
  const lebot = [...new Set(js.match(/https:\/\/lebot\.djiang\.xyz\/packets\/[^"'`\s]+\.pdf/g) || [])];
  const oly = [...new Set((curl('https://oly.mehvix.com/file_structure.js').toString('utf8').match(/path: '([^']+)'/g) || [])
    .map((m) => 'https://oly.mehvix.com/' + m.slice(7, -1).split('/').map(encodeURIComponent).join('/')))];
  const out = { lebot, oly };
  fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

// Where a link's bytes come from: a Google Doc or Slides as a Word or
// PowerPoint file, a Drive file past the virus-scan page, anything else as is.
function downloadUrl(url) {
  let m = url.match(/docs\.google\.com\/document\/d\/([\w-]+)/);
  if (m) return `https://docs.google.com/document/d/${m[1]}/export?format=docx`;
  m = url.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/);
  if (m) return `https://docs.google.com/presentation/d/${m[1]}/export/pptx`;
  m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (m) return `https://drive.usercontent.google.com/download?id=${m[1]}&export=download&confirm=t`;
  return url;
}

// A public Drive folder's files, subfolders included, as links:
// [{ url, name }] (Drive files, Google Docs and Slides). Cached in
// .ingest/folders/<hash>.json.
function folderFiles(folderUrl) {
  const dir = path.join(WORK, 'folders');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, hash(folderUrl) + '.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const out = [];
  const walk = (id, prefix, depth) => {
    const html = curl(`https://drive.google.com/embeddedfolderview?id=${id}`).toString('utf8');
    const re = /<a href="(https:\/\/(?:drive|docs)\.google\.com\/[^"]+)"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g;
    let m;
    while ((m = re.exec(html))) {
      const href = m[1].replace(/&amp;/g, '&');
      const name = prefix + m[2].replace(/&amp;/g, '&');
      const sub = href.match(/\/folders\/([\w-]+)/);
      if (sub) { if (depth < 3) walk(sub[1], name + '/', depth + 1); continue; }
      let f = href.match(/\/file\/d\/([\w-]+)/);
      if (f) { out.push({ url: `https://drive.google.com/file/d/${f[1]}/view`, name }); continue; }
      f = href.match(/\/(document|presentation)\/d\/([\w-]+)/);
      if (f) out.push({ url: `https://docs.google.com/${f[1]}/d/${f[2]}/edit`, name });
    }
  };
  walk(folderUrl.match(/\/folders\/([\w-]+)/)[1], '', 0);
  fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

// A file's text split into pages (form feeds), normalized; null if unreadable.
const textCache = new Map();
function pagesOf(url) {
  if (textCache.has(url)) return textCache.get(url);
  const txt = path.join(TEXT, hash(url) + '.txt');
  let text = null;
  if (fs.existsSync(txt)) text = fs.readFileSync(txt, 'utf8');
  else {
    const raw = path.join(RAW, hash(url) + '.bin');
    try {
      if (!fs.existsSync(raw)) fs.writeFileSync(raw, curl(downloadUrl(url)));
      const r = extract(raw);
      if (r.text) { text = r.text; fs.writeFileSync(txt, text); }
    } catch (e) { text = null; }
  }
  const out = text == null ? null : text.split('\f').map(norm);
  textCache.set(url, out);
  return out;
}

// The page (1-based) of `pages` that holds the question, or 0.
function findIn(pages, q) {
  const n = norm(q);
  if (n.length < 40) return 0;
  const mid = Math.floor(n.length / 2);
  const pieces = [n.slice(0, 40), n.slice(mid - 20, mid + 20), n.slice(-40)];
  const all = pages.join('');
  if (pieces.filter((p) => all.includes(p)).length < 2) return 0;
  const i = pages.findIndex((p) => p.includes(pieces[0]) || p.includes(pieces[1]) || p.includes(pieces[2]));
  return i + 1 || 1;
}

function records() {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
  const bank = unpack().map((r) => ({ ...r, file: 'bank' }));
  const removed = [];
  for (const t of meta.tournaments) {
    const f = path.join(ROOT, 'data', 'removed', t.slug + '.json');
    if (!fs.existsSync(f)) continue;
    for (const p of JSON.parse(fs.readFileSync(f, 'utf8'))) {
      for (const q of p.q) removed.push({ ...q, ts: t.slug, rl: p.rl, r: p.r, u: p.u, file: 'removed' });
    }
  }
  return { bank, removed };
}

function choose() {
  const { bank, removed } = records();
  const all = [...bank, ...removed];
  const mirrors = mirrorList();
  const mirrorUrls = [...mirrors.lebot, ...mirrors.oly];
  const changes = new Map(); // id -> { u, pg, why }

  // Replaced Drive files.
  for (const r of all) if (REPLACED[r.u]) changes.set(r.i, { u: REPLACED[r.u], pg: null, why: 'replaced in its folder' });

  // 1. The round's PDF on LeBot or oly.mehvix.com.
  const bySlug = new Map();
  for (const r of all) { if (!bySlug.has(r.ts)) bySlug.set(r.ts, []); bySlug.get(r.ts).push(r); }
  for (const [, recs] of bySlug) {
    const used = new Set(recs.filter((r) => isMirror(r.u)).map((r) => r.u.split('#')[0]));
    if (!used.size) continue;
    const dirs = new Set([...used].map(dirOf));
    const files = [...new Set([...used, ...mirrorUrls.filter((u) => dirs.has(dirOf(u)))])]
      .map((u) => ({ u, pages: pagesOf(u) })).filter((f) => f.pages);
    const found = [];
    for (const r of recs) {
      if (!isDrive(r.u) || changes.has(r.i)) continue;
      const hits = files.map((f) => ({ f, pg: findIn(f.pages, r.q) })).filter((h) => h.pg);
      if (hits.length) found.push({ r, hits });
    }
    // Most of a Drive packet's questions found in one file make it that packet's file.
    const packetVotes = new Map();
    const packetFound = new Map();
    for (const { r, hits } of found) {
      const k = r.u + '\t' + r.rl;
      if (!packetVotes.has(k)) packetVotes.set(k, new Map());
      packetFound.set(k, (packetFound.get(k) || 0) + 1);
      for (const h of hits) packetVotes.get(k).set(h.f.u, (packetVotes.get(k).get(h.f.u) || 0) + 1);
    }
    for (const { r, hits } of found) {
      const rl = norm(r.rl);
      const named = hits.filter((h) => { const n = norm(nameOf(h.f.u).replace(/\.pdf$/i, '')); return n === rl || n.includes(rl) || rl.includes(n); });
      const k = r.u + '\t' + r.rl;
      const top = [...packetVotes.get(k)].sort((a, b) => b[1] - a[1])[0];
      const pick = named[0] || hits.find((h) => h.f.u === top[0] && top[1] * 2 > packetFound.get(k));
      if (pick) changes.set(r.i, { u: pick.f.u, pg: pick.pg, why: 'same round on ' + new URL(pick.f.u).hostname });
    }
  }

  // 2. A Drive folder's file that holds the question.
  for (const r of all) {
    if (!isFolder(r.u) || changes.has(r.i)) continue;
    const rl = norm(r.rl);
    const hits = [];
    for (const f of folderFiles(r.u.split('#')[0])) {
      const pages = pagesOf(f.url);
      if (!pages) continue;
      const pg = findIn(pages, r.q);
      if (!pg) continue;
      const raw = path.join(RAW, hash(f.url) + '.bin');
      const pdf = fs.existsSync(raw) && fs.readFileSync(raw).subarray(0, 5).toString('latin1') === '%PDF-';
      const nm = norm(f.name.replace(/\.\w+$/, '').split('/').pop());
      hits.push({ f, pg, pdf, named: !!nm && (nm === rl || nm.endsWith(rl) || rl.endsWith(nm)) });
    }
    hits.sort((a, b) => (b.named - a.named) || (b.pdf - a.pdf));
    if (hits.length) {
      const h = hits[0];
      // Drive's viewer can't open at a page, so no `pg` (the site adds it
      // only to links that can use it).
      changes.set(r.i, { u: h.f.url, pg: null, why: `file "${h.f.name}" in its folder` });
    }
  }
  return { bank, removed, changes };
}

// data/removed/<slug>.json in tools/removed-restore.py's layout.
function writeRemoved(slug, packets) {
  const lines = ['['];
  packets.forEach((p, i) => {
    const head = {};
    ['rl', 'r', 'u'].forEach((k) => { if (k in p) head[k] = p[k]; });
    const h = JSON.stringify(head).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"/g, ', "').slice(0, -1);
    lines.push((Object.keys(head).length ? h + ',' : '{') + '"q":[');
    lines.push(p.q.map((q) => JSON.stringify(q)).join(',\n'));
    lines.push(']}' + (i < packets.length - 1 ? ',' : ''));
  });
  lines.push(']');
  fs.writeFileSync(path.join(ROOT, 'data', 'removed', slug + '.json'), lines.join('\n') + '\n');
}

function main() {
  const write = process.argv.includes('--write');
  const { bank, removed, changes } = choose();
  const why = {};
  for (const c of changes.values()) why[c.why.replace(/".*"/, '…')] = (why[c.why.replace(/".*"/, '…')] || 0) + 1;
  const real = [...bank, ...removed].filter((r) => changes.has(r.i) && changes.get(r.i).u !== r.u);
  console.log(`${real.length} questions get a better link:`, why);
  fs.writeFileSync(path.join(WORK, 'source-links.json'), JSON.stringify([...changes].map(([i, c]) => ({ i, ...c }))));
  if (!write) return;
  for (const r of bank) {
    const c = changes.get(r.i);
    if (!c) continue;
    r.u = c.u;
    if (c.pg) r.pg = c.pg; else delete r.pg;
  }
  pack(bank.map(({ file, ...r }) => r));
  // Removed questions: their packets, in order, regrouped by link.
  const bySlug = new Map();
  for (const r of removed) { if (!bySlug.has(r.ts)) bySlug.set(r.ts, []); bySlug.get(r.ts).push(r); }
  for (const [slug, recs] of bySlug) {
    if (!recs.some((r) => changes.has(r.i))) continue;
    const packets = [];
    for (const r of recs) {
      const c = changes.get(r.i);
      const { ts, rl, r: round, u, file, ...q } = r;
      const link = c ? c.u : u;
      if (c) { if (c.pg) q.pg = c.pg; else delete q.pg; }
      const last = packets[packets.length - 1];
      if (last && last.rl === rl && last.r === round && last.u === link) last.q.push(q);
      else packets.push({ rl, r: round, u: link, q: [q] });
    }
    writeRemoved(slug, packets);
  }
  console.log('Written.');
}

if (require.main === module) main();
module.exports = { choose, findIn, writeRemoved };
