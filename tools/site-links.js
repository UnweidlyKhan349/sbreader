#!/usr/bin/env node
/* Checks every link and file on the finished site (December 22, 2026):

     node tools/site-links.js              the site's own links, no network
     node tools/site-links.js --external   also opens every address outside it
                                           (packet links are tools/link-check.js's)
     node tools/site-links.js --site <dir> a site already built there

   It builds the site the way the deploy does (.github/workflows/deploy.yml)
   and reads every page: each link, script, stylesheet and picture must be a
   file the deploy copies, a "#part" must be on the page it names, and
   the bank's pictures and the sitemap's pages must exist. The README's and
   docs' links between files and to their sections are checked too. `npm test`
   runs it without the network, and so does every deploy. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
// What the deploy leaves out, read from the workflow itself.
function excluded() {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
  return new Set([...yml.matchAll(/--exclude (\S+)/g)].map((m) => m[1]).concat(['.ingest', 'node_modules', '.claude']));
}
function buildSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbreader-site-'));
  const out = excluded();
  fs.cpSync(ROOT, dir, {
    recursive: true,
    filter: (src) => { const r = path.relative(ROOT, src); return !(out.has(r) || (!r.includes(path.sep) && out.has(path.basename(r)))); },
  });
  execFileSync('node', [path.join(ROOT, 'tools', 'build-pages.js'), dir], { stdio: 'ignore' });
  return dir;
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function files(dir, test) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...files(f, test)); else if (test(f)) out.push(f);
  }
  return out;
}

// -> { problems: [[page, link, why]], external: Map(address -> first page), links, pages }
function checkSite(dir) {
  const problems = [], external = new Map(), idsOf = new Map(), known = new Map();
  let links = 0;
  // The file GitHub Pages serves for a path: itself, .html added, or the
  // folder's index.
  const fileFor = (p) => {
    if (!known.has(p)) {
      const f = [p, p + '.html', path.posix.join(p, 'index.html')].map((x) => path.join(dir, x)).find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
      known.set(p, f || null);
    }
    return known.get(p);
  };
  const ids = (f) => {
    if (!idsOf.has(f)) idsOf.set(f, new Set([...fs.readFileSync(f, 'utf8').matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => decode(m[1]))));
    return idsOf.get(f);
  };
  const one = (page, base, raw) => {
    const href = decode(raw).trim();
    links++;
    if (/^(mailto|tel|data|blob):/i.test(href)) return;
    if (/^javascript:/i.test(href) || href === '') { problems.push([page, href, 'goes nowhere']); return; }
    let u;
    try { u = new URL(href, base); } catch (e) { problems.push([page, href, 'not an address']); return; }
    if (u.host !== 'sbreader.org') { if (!external.has(u.href)) external.set(u.href, page); return; }
    const p = decodeURIComponent(u.pathname).replace(/^\//, '');
    const f = fileFor(p);
    if (!f) { problems.push([page, href, 'no such file on the site']); return; }
    const part = decodeURIComponent(u.hash.slice(1));
    if (part && f.endsWith('.html') && !ids(f).has(part)) problems.push([page, href, `no #${part} on that page`]);
  };
  const pages = files(dir, (f) => f.endsWith('.html'));
  for (const f of pages) {
    const page = path.relative(dir, f);
    const html = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    let base = 'https://sbreader.org/' + page.replace(/index\.html$/, '').replace(/\.html$/, '');
    const b = html.match(/<base href="([^"]+)"/);
    if (b) base = new URL(decode(b[1]), base).href;
    for (const m of html.matchAll(/<(?!base\b)[a-z][^>]*?\s(?:href|src|action|poster)="([^"]*)"/gi)) {
      if (/^<button/i.test(m[0])) continue;
      // An empty href the page's script fills in is hidden until then.
      if (m[1] === '' && /\sid="/.test(m[0])) continue;
      one(page, base, m[1]);
    }
    for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) for (const s of m[1].split(',')) one(page, base, s.trim().split(/\s+/)[0]);
  }
  for (const f of files(dir, (x) => x.endsWith('.css'))) {
    const page = path.relative(dir, f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/url\((["']?)([^"')]+)\1\)/g)) if (!/^data:|^#/.test(m[2])) one(page, 'https://sbreader.org/' + page, m[2]);
  }
  for (const f of files(dir, (x) => x.endsWith('.webmanifest') || path.basename(x) === 'manifest.json')) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    const page = path.relative(dir, f);
    for (const i of [...(j.icons || []), ...(j.screenshots || [])]) one(page, 'https://sbreader.org/' + page, i.src);
    for (const s of [j.start_url, ...(j.shortcuts || []).map((x) => x.url)]) if (s) one(page, 'https://sbreader.org/' + page, s);
  }
  for (const m of fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) one('sitemap.xml', 'https://sbreader.org/', m[1]);
  // The bank's pictures.
  for (const d of ['bank', 'removed']) {
    for (const f of fs.readdirSync(path.join(dir, 'data', d))) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, 'data', d, f), 'utf8'));
      if (Array.isArray(j)) for (const p of j) for (const q of p.q || []) for (const im of q.im || []) one(`data/${d}/${f} question ${q.i}`, 'https://sbreader.org/', 'data/img/' + im.f);
    }
  }
  return { problems, external, links, pages: pages.length };
}

// The README and docs: links between the repo's files, and to their sections.
function checkDocs() {
  const problems = [], external = new Map();
  const list = ['README.md', 'CHANGELOG.md', 'CLAUDE.md', 'tools/ingest/README.md', ...files(path.join(ROOT, 'docs'), (f) => f.endsWith('.md')).map((f) => path.relative(ROOT, f))];
  const cache = new Map();
  const anchors = (f) => {
    if (cache.has(f)) return cache.get(f);
    const t = fs.readFileSync(f, 'utf8'), set = new Set([...t.matchAll(/<a id="([^"]+)"/g)].map((m) => m[1]));
    for (const m of t.replace(/```[\s\S]*?```/g, '').matchAll(/^#{1,6} +(.+)$/gm)) {
      const base = m[1].toLowerCase().replace(/<[^>]+>/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
      let a = base;
      for (let n = 1; set.has(a); n++) a = `${base}-${n}`;
      set.add(a);
    }
    cache.set(f, set);
    return set;
  };
  let links = 0;
  for (const name of list) {
    const t = fs.readFileSync(path.join(ROOT, name), 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, (s) => (/\]\(/.test(s) ? '' : s));
    for (const m of t.matchAll(/\]\(([^()\s]+(?:\([^()]*\)[^()\s]*)?)\)|<a href="([^"]+)"/g)) {
      const href = m[1] || m[2];
      if (!/[a-z]/i.test(href)) continue;   // math in a question's text: "[x](2)"
      links++;
      if (/^https?:/.test(href)) { if (!external.has(href)) external.set(href, name); continue; }
      if (/^mailto:/.test(href)) continue;
      const [p, part] = href.split('#');
      const f = p ? path.join(ROOT, path.dirname(name), decodeURIComponent(p)) : path.join(ROOT, name);
      if (!fs.existsSync(f)) { problems.push([name, href, 'no such file']); continue; }
      if (part && f.endsWith('.md') && !anchors(f).has(part)) problems.push([name, href, `no section #${part}`]);
    }
  }
  return { problems, external, links };
}

function open(u) {
  return new Promise((done) => {
    execFile('curl', ['-sSL', '-o', os.devNull, '--max-time', '40', '--retry', '2', '-A', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/126.0 Safari/537.36', '-w', '%{http_code}', u.split('#')[0]], (e, out) => done(e ? `did not answer (${String(e.message).split('\n').pop().slice(0, 80) || e.code})` : out));
  });
}

async function main() {
  const arg = process.argv.indexOf('--site');
  const dir = arg > 0 ? process.argv[arg + 1] : buildSite();
  const site = checkSite(dir), docs = checkDocs();
  if (arg < 0) fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${site.pages} pages, ${site.links} links and files on the site; ${docs.links} links in the docs.`);
  const bad = [...site.problems, ...docs.problems];
  if (process.argv.includes('--external')) {
    const { packets } = packetLinks();
    const all = new Map([...docs.external, ...site.external]);
    const todo = [...all].filter(([u]) => !packets.has(u.split('#')[0]) && !/^https:\/\/([\w-]+\.supabase\.co|0\.peerjs\.com)\/?$/.test(u));
    console.log(`${todo.length} addresses outside the site that aren't packets.`);
    const refused = [];   // GitHub from a cloud session: 403 for every repository but this one
    let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (i < todo.length) { const [u, w] = todo[i++]; const s = await open(u); if (/^(401|403|429)$/.test(s)) refused.push(`${u} (${w}): ${s}`); else if (!/^[23]\d\d$/.test(s)) bad.push([w, u, s]); }
    }));
    if (refused.length) console.log(`${refused.length} refused this program (open them in a browser):\n  ${refused.join('\n  ')}`);
  }
  for (const b of bad) console.log(b.join('  |  '));
  console.log(bad.length ? `${bad.length} broken.` : 'None broken.');
  process.exit(bad.length ? 1 : 0);
}
// Every packet address in the bank.
function packetLinks() {
  const packets = new Set();
  for (const d of ['bank', 'removed']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'data', d))) {
      const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', d, f), 'utf8'));
      if (Array.isArray(j)) for (const p of j) if (p.u) packets.add(p.u.split('#')[0]);
    }
  }
  return { packets };
}
if (require.main === module) main();
module.exports = { buildSite, checkSite, checkDocs };
