#!/usr/bin/env node
/* Checks that every question's packet link opens the file, and the page or
   line, that holds the question (December 22, 2026).

     node tools/link-check.js                    what's wrong (a report)
     node tools/link-check.js --write            fix what has a sure answer
     node tools/link-check.js --only <slug>,...  only these tournaments
     node tools/link-check.js --urls             ask each site whether its link opens
     node tools/link-check.js --ocr              read the scanned PDFs first (tesseract; about a minute)

   It reads the downloaded packets in .ingest/ (tools/ingest/fetch.js, then
   extract.js). A question is looked for by its own words and by its
   packet's (data/packet-wording/), letters and digits only, in pieces of 12:
     - "not in its file": under 45% of the pieces are there. Short math
       questions whose formula the file garbles land here too, so --write
       moves one only to another file of the same round that does hold it;
     - "no page": the link opens the PDF (or text file) at its start, though
       the question's place in it is known;
     - "wrong page": another page of the PDF holds much more of it;
     - "wrong line": the line a GitHub link opens is not the question's;
     - "no link": the question has none; a file of the same round holds it;
     - "folder": the link opens a Drive folder, a search page or a
       repository's front page, and a file of the same round holds it.
   MOVED below lists the links that were moved by hand.
   After --write: tools/ingest/sources.js, build.js --write-corrections,
   tools/meta-counts.js and npm test. */
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { ROOT, RAW, TEXT, hash, sourceKind, pool } = require('./ingest/lib/common');
const { unpack, pack } = require('./bank.js');
const { writeRemoved } = require('./source-links.js');
const { skel } = require('./packet-find.js');

const ML = 'https://github.com/trehansiddharth/mlsciencebowl/blob/master/hs/';
// The question database of Mira Loma keeps the emails the packets came in,
// whose attachments GitHub shows as code; the same files are elsewhere in
// the repository. (Emails missing here hold a file found nowhere else.)
const MOVED = {
  [ML + 'archive/133.txt.mail']: ML + 'parsed/LightningPacket3.pdf',
  [ML + 'archive/164.txt.mail']: ML + 'parsed/ScienceXBowlXQuestionsXBiology.docx',
  [ML + 'archive/180.txt.mail']: ML + 'parsed/ScienceBowl4.odt',
  [ML + 'archive/192.txt.mail']: ML + 'parsed/TeamPacket2.doc',
  [ML + 'archive/283.txt.mail']: ML + 'unparsable/physicsXrelatedXquestions.rtf',
  [ML + 'archive/316.txt.mail']: ML + 'unparsed/bioqs2012.doc',
  [ML + 'archive/325.txt.mail']: ML + 'parsed/scienceXbowlXchemistryXquestions.docx',
  [ML + 'archive/395.txt.mail']: ML + 'unparsable/scienceXbowlXquestionsXearthXscience.wps',
  [ML + 'archive/411.txt.mail']: ML + 'unparsable/scienceXbowl.rtf',
  [ML + 'archive/425.txt.mail']: ML + 'unparsable/scienceXbowlXquestionsXchemistry.wps',
  [ML + 'archive/442.txt.mail']: ML + 'unparsable/scienceXbowlXquestionsX%231.wps',
  [ML + 'archive/451.txt.mail']: ML + 'unparsable/scienceXbowlXquestionsX%232.wps',
  [ML + 'archive/460.txt.mail']: ML + 'parsed/AssortedXQuestions.doc',
  [ML + 'archive/484.txt.mail']: ML + 'unparsed/ChemistryXQuestionsX2.doc',
  [ML + 'archive/49.txt.mail']: ML + 'parsed/TeamPacket9.doc',
};
// Wrong ScibowlDB numbers: question id → the entry that holds it.
const ENTRY = { 124937: 'tossup/5129', 123262: 'tossup/5156', 124915: 'tossup/5674' };

// Links nobody outside can open: two private sets of files and a listing
// that is gone.
const CLOSED = new Set([
  'https://drive.google.com/drive/folders/1-0onAT-8_PvyEnsqnd2SQglsGr2LHzhQ',
  'https://docs.google.com/document/d/1gD04IIEV8l7PQjPPf1sJhZr45eaMwH_PFpR-9EDQJQA/edit',
  'https://docs.google.com/document/d/1b0khlSBVIBz5IN1Sk0KqgbUpDmV6XCQofN8fpHp04Eg/edit',
  'https://docs.google.com/document/d/1CBVFy-8lcox5L0UntsK4C9tUJBplD5l26R64HBqzJW4/edit',
  'https://oly.mehvix.com/pdfs/scibowl/LOST/LOST%202/',
]);
// Read by hand and right as they are: the file asks nearly the same
// question in two years' lists.
const RIGHT = new Set([91113, 92386]);

const bare = (u) => String(u || '').split('#')[0];
const isPdf = (u) => /\.pdf$/i.test(bare(u).split('?')[0]) && !/^https:\/\/github\.com\//.test(u);
const isFile = (u) => ['file', 'drive-file', 'google-doc', 'github'].includes(sourceKind(bare(u)));
const isLine = (u) => /^https:\/\/github\.com\/.+(\.(txt|round|md)|\?plain=1)$/.test(bare(u));
const isMail = (u) => /\.mail$/.test(bare(u));
// A place to look for a packet rather than the packet.
const isLoose = (u) => CLOSED.has(bare(u)) || ['drive-folder', 'speriphery'].includes(sourceKind(bare(u))) || /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(bare(u));

// What tesseract reads in a scanned PDF. Only for finding a question's page:
// the words are too rough to show, so nothing else reads this folder.
const OCR = path.join(path.dirname(RAW), 'ocr');
const isScan = (u) => {
  const t = path.join(TEXT, hash(u) + '.txt');
  return isPdf(u) && fs.existsSync(path.join(RAW, hash(u) + '.bin')) && (!fs.existsSync(t) || skel(fs.readFileSync(t, 'utf8')).length < 200 || /\/CSBL\/Round_(7|8|9|10)%20/.test(u));
};
async function ocr(records) {
  const scans = [...new Set(records.map((r) => bare(r.u)))].filter((u) => isScan(u) && !fs.existsSync(path.join(OCR, hash(u) + '.txt')));
  fs.mkdirSync(OCR, { recursive: true });
  const run = (cmd, args) => new Promise((ok, no) => execFile(cmd, args, { maxBuffer: 1 << 28, env: { ...process.env, OMP_THREAD_LIMIT: '1' } }, (e, out) => (e ? no(e) : ok(out))));
  await pool(scans, 4, async (u) => {
    const dir = fs.mkdtempSync(path.join(OCR, 'pages-'));
    await run('pdftoppm', ['-r', '150', '-gray', '-png', path.join(RAW, hash(u) + '.bin'), path.join(dir, 'p')]);
    const pages = [];
    for (const p of fs.readdirSync(dir).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0])) pages.push(await run('tesseract', [path.join(dir, p), '-', '--psm', '4']));
    fs.writeFileSync(path.join(OCR, hash(u) + '.txt'), pages.map((p) => p.replace(/\f/g, '')).join('\f'));
    fs.rmSync(dir, { recursive: true });
  });
  console.log(`${scans.length} scanned PDFs read.`);
}

const cache = new Map();
function fileText(url) {
  const u = bare(url);
  if (!cache.has(u)) {
    const f = path.join(TEXT, hash(u) + '.txt');
    let text = isFile(u) && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const scan = path.join(OCR, hash(u) + '.txt');
    if (isScan(u) && fs.existsSync(scan)) text = fs.readFileSync(scan, 'utf8');
    // Microsoft Works files, which extract.js doesn't read, hold their text as is.
    const raw = path.join(RAW, hash(u) + '.bin');
    if (/\.wps$/.test(u) && fs.existsSync(raw)) text = fs.readFileSync(raw, 'latin1');
    const sk = skel(text);
    cache.set(u, sk.length > 200 ? { text, sk, pages: isPdf(u) ? text.split('\f').map(skel) : null } : null);
  }
  return cache.get(u);
}
// How much of a question is in a text, 0 to 1.
function share(s, text) {
  let n = 0; let hit = 0;
  for (let i = 0; i + 12 <= s.length; i += 6) { n++; if (text.includes(s.slice(i, i + 12))) hit++; }
  return n ? hit / n : text.includes(s) ? 1 : 0;
}
function best(skels, text) { return Math.max(...skels.map((s) => share(s, text))); }

function pageOf(skels, file) {
  let at = 0; let top = 0;
  file.pages.forEach((p, i) => { const v = best(skels, p); if (v > top) { top = v; at = i + 1; } });
  return { page: at, share: top };
}
function lineOf(skels, file) {
  const lines = file.text.split('\n');
  for (const s of skels) {
    const start = s.slice(0, 24);
    for (let i = 0; i < lines.length; i++) {
      const w = skel(lines[i]);
      if (w && (w.includes(start) || (skel(lines.slice(i, i + 3).join(' ')).includes(start) && !skel(lines.slice(i + 1, i + 4).join(' ')).includes(start)))) return i + 1;
    }
  }
  return 0;
}
// A question's words, as the bank has them and as its packet does.
const skelsOf = (r, wording) => [...new Set([r.q, wording].filter(Boolean).flatMap((t) => [skel(t.replace(/\[[^\]]*\]/g, '')), skel(t)]))].filter(Boolean);
function placeIn(url, skels) {
  const f = fileText(url);
  if (!f) return undefined;
  if (f.pages && f.pages.length > 1) { const p = pageOf(skels, f); return p.share >= 0.3 ? p.page : undefined; }
  if (isLine(url)) return lineOf(skels, f) || undefined;
  return undefined;
}

function check(only) {
  const wording = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'packet-wording'))) {
    for (const [i, w] of Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'packet-wording', f), 'utf8')))) if (w.q) wording.set(+i, w.q);
  }
  const bank = unpack();
  const removed = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'removed'))) {
    const packets = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'removed', f), 'utf8'));
    if (!Array.isArray(packets)) continue;
    packets.forEach((p) => p.q.forEach((q) => removed.push({ ts: f.slice(0, -5), rl: p.rl, r: p.r, u: p.u, ...q, file: 'removed' })));
  }
  const all = [...bank, ...removed].filter((r) => !only || only.has(r.ts));
  // The files each round's questions link to, those opening at a page first.
  const rounds = new Map();
  const files = new Map();
  for (const r of all) {
    if (!isFile(r.u) || isMail(r.u) || isLoose(r.u)) continue;
    if (!files.has(r.ts)) files.set(r.ts, new Set());
    files.get(r.ts).add(bare(r.u));
    const k = r.ts + '|' + r.rl;
    if (!rounds.has(k)) rounds.set(k, new Map());
    const m = rounds.get(k);
    m.set(bare(r.u), (m.get(bare(r.u)) || 0) + 1);
  }
  const out = [];
  for (const r of all) {
    const skels = skelsOf(r, wording.get(r.i));
    const say = (what, u, pg) => out.push({ i: r.i, ts: r.ts, rl: r.rl, removed: r.file === 'removed', from: r.u, fromPg: r.pg, what, u, pg, q: r.q });
    if (ENTRY[r.i] && !String(r.u).endsWith('/' + ENTRY[r.i])) { say('wrong entry', 'https://scibowldb.com/' + ENTRY[r.i]); continue; }
    if (!r.u) {
      const near = [...(rounds.get(r.ts + '|' + r.rl) || new Map()).keys()]
        .map((u) => ({ u, s: fileText(u) ? best(skels, fileText(u).sk) : 0 })).sort((a, b) => b.s - a.s)[0];
      if (near && near.s >= 0.6) say('no link', near.u, placeIn(near.u, skels)); else say('no link');
      continue;
    }
    if (MOVED[bare(r.u)]) {
      const to = MOVED[bare(r.u)];
      const f = fileText(to);
      if (f && best(skels, f.sk) >= 0.6) say('email', to, placeIn(to, skels));
      else say('email, not in the readable file');
      continue;
    }
    if (isMail(r.u)) { say('email'); continue; }
    const loose = isLoose(r.u);
    const file = loose ? null : fileText(r.u);
    if (!loose && !file) continue;
    if (loose || best(skels, file.sk) < 0.45) {
      // Failing that, any file of the tournament that holds all of it.
      const elsewhere = () => [...(files.get(r.ts) || [])].find((u) => fileText(u) && best(skels, fileText(u).sk) >= 0.8);
      const near = [...(rounds.get(r.ts + '|' + r.rl) || new Map())].filter(([u]) => u !== bare(r.u))
        .map(([u, n]) => ({ u, n, s: fileText(u) ? best(skels, fileText(u).sk) : 0 }))
        .sort((a, b) => ((b.s >= 0.6) - (a.s >= 0.6)) || (isPdf(b.u) - isPdf(a.u)) || (b.s - a.s) || (b.n - a.n));
      // A round's own file is the right place for its question even where the
      // formula can't be matched, unless there are several and none matches.
      // (Only for a link to the tournament's own folder: a contributed
      // question is often not in the round it was filed under.)
      const folder = CLOSED.has(bare(r.u)) || sourceKind(bare(r.u)) === 'drive-folder';
      const sure = near[0] && (near[0].s >= 0.6 || (folder && (near[0].s >= 0.25 || near.length === 1)));
      if (sure) say(loose ? 'folder' : 'not in its file', near[0].u, placeIn(near[0].u, skels));
      else if (loose && elsewhere()) say('folder', elsewhere(), placeIn(elsewhere(), skels));
      else say(loose ? 'folder' : 'not in its file');
      continue;
    }
    if (RIGHT.has(r.i)) continue;
    if (!r.pg && ((file.pages && file.pages.length > 1) || isLine(r.u))) {
      const at = file.pages ? pageOf(skels, file) : { page: lineOf(skels, file), share: 1 };
      // Page 1 and line 1 are where the link opens anyway.
      if (at.page > 1 && at.share >= 0.6) say('no page', r.u, at.page);
      continue;
    }
    if (file.pages && r.pg && file.pages.length > 1) {
      const p = pageOf(skels, file);
      const here = best(skels, (file.pages[r.pg - 1] || '') + (file.pages[r.pg] || ''));
      if (p.share >= 0.6 && here + 0.3 < p.share) say('wrong page', r.u, p.page);
    } else if (isLine(r.u) && r.pg) {
      const here = skel(file.text.split('\n').slice(r.pg - 1, r.pg + 3).join(' '));
      if (!skels.some((s) => here.includes(s.slice(0, 24)))) {
        const l = lineOf(skels, file);
        if (l && Math.abs(l - r.pg) > 1) say('wrong line', r.u, l); else if (!l) say('line not found');
      }
    }
  }
  return { bank, removed, out };
}

function write(bank, removed, out) {
  const changes = new Map(out.filter((o) => o.u).map((o) => [o.i, o]));
  const move = (r) => { const c = changes.get(r.i); if (c) { r.u = c.u; if (c.pg) r.pg = c.pg; else delete r.pg; } };
  bank.forEach(move);
  pack(bank.map(({ file, ...r }) => r));
  const bySlug = new Map();
  for (const r of removed) { if (!bySlug.has(r.ts)) bySlug.set(r.ts, []); bySlug.get(r.ts).push(r); }
  for (const [slug, recs] of bySlug) {
    if (!recs.some((r) => changes.has(r.i))) continue;
    recs.forEach(move);
    const packets = [];
    for (const { ts, rl, r: round, u, file, ...q } of recs) {
      const last = packets[packets.length - 1];
      if (last && last.rl === rl && last.r === round && last.u === u) last.q.push(q);
      else packets.push({ rl, r: round, u, q: [q] });
    }
    writeRemoved(slug, packets);
  }
}

// Asks each site for its links, a dozen at a time.
async function urls(records) {
  const n = new Map();
  records.forEach((r) => { if (r.u && !/scibowldb\.com/.test(r.u)) n.set(bare(r.u), (n.get(bare(r.u)) || 0) + 1); });
  const bad = [];
  await pool([...n.keys()], 12, async (u) => {
    let s = '';
    for (let a = 0; a < 2 && s !== '200'; a++) {
      try {
        const res = await fetch(u, { method: isPdf(u) ? 'HEAD' : 'GET', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0' } });
        s = /accounts\.google/.test(res.url) ? 'asks to sign in' : String(res.status);
        if (res.body) await res.body.cancel().catch(() => {});
      } catch (e) { s = e.message; }
    }
    if (s !== '200') bad.push(`${s} (${n.get(u)} questions) ${u}`);
  });
  console.log(`${n.size} links asked for, ${bad.length} didn't open.\n${bad.join('\n')}`);
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
  if (args.includes('--ocr')) {
    const removed = fs.readdirSync(path.join(ROOT, 'data', 'removed')).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'removed', f), 'utf8'))).filter(Array.isArray).flat();
    await ocr([...unpack(), ...removed].filter((r) => r.u));
  }
  const { bank, removed, out } = check(only);
  const sum = {};
  out.forEach((o) => { const k = o.what + (o.u ? ', to move' : ''); sum[k] = (sum[k] || 0) + 1; });
  console.log(sum);
  fs.writeFileSync(path.join(path.dirname(RAW), 'link-check.json'), JSON.stringify(out, null, 1));
  console.log('Each one is in .ingest/link-check.json.');
  if (args.includes('--urls')) await urls([...bank, ...removed].filter((r) => !only || only.has(r.ts)));
  if (args.includes('--write')) { write(bank, removed, out); console.log('Written.'); }
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { check, MOVED, placeIn, skelsOf };
