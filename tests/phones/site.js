// The site as the phone tests serve it: a copy in a temporary folder with
// no Analytics tag, no Supabase project (nothing is written to the real one)
// and PeerJS's own server on this machine instead of the public one. Each
// page also keeps its uncaught errors in window.__errors, which a phone's
// browser has no other way to hand over.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, ROOT: HERE } = require('../e2e/helpers');
const GOOGLE_TAG = require('./tag');

// (SB_ROOT: another copy of the site to serve, such as an older version)
const ROOT = process.env.SB_ROOT || HERE;

const PEER_PORT = 9000;

// With SB_REPORT, every page also tells this machine by itself how it went
// (look.js), for a phone no driver can be attached to: its errors, its width,
// and whether Play shows a question and the Database finds one.
const REPORT_PORT = 9001;
const REPORT = process.env.SB_REPORT ? `
addEventListener('load', function () {
  var id = function (i) { return document.getElementById(i); }, play = /\\/play/.test(location.pathname), search = /database/.test(location.pathname);
  setTimeout(function () { try { if (play) id('nextBtn').click(); if (search) { id('searchBox').value = 'krebs cycle'; id('searchBtn').click(); } } catch (e) { __errors.push('click: ' + e.message); } }, 6000);
  setTimeout(function tell(late) {
    // (a slow phone gets 40 seconds to load every question)
    if (search && late !== true && !/Showing[^.]*results/.test(document.body.textContent)) { setTimeout(tell, 26000, true); return; }
    var r = { path: location.pathname, agent: navigator.userAgent, errors: __errors, width: document.documentElement.clientWidth, wide: document.documentElement.scrollWidth, data: typeof SBData !== 'undefined' };
    if (play) r.question = id('qDisplay').textContent.trim().slice(0, 80);
    if (search) r.found = (/Showing[^.]*results/.exec(document.body.textContent) || [''])[0];
    var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:${REPORT_PORT}/'); x.send(JSON.stringify(r));
  }, 14000);
});
` : '';

// With SB_BRIDGE, every page asks this machine what to do next, does it and
// says what came of it (browsers.js, bridged), so no driver has to be
// attached to the phone's browser.
const BRIDGE_PORT = 9002;
const BRIDGE = () => (process.env.SB_BRIDGE ? `
(function () {
  if (window.__noBridge) return; // (the second player's page)
  var me = Math.random().toString(36).slice(2) + Date.now();
  function ask(done) {
    // (this machine answers within 15 seconds: one that takes 45 is lost)
    var gone = new AbortController(), late = setTimeout(function () { gone.abort(); }, 45000);
    fetch('http://127.0.0.1:${BRIDGE_PORT}/?me=' + me + '&url=' + encodeURIComponent(location.href), { method: 'POST', body: done || '', signal: gone.signal }).then(function (r) { return r.json(); }).then(function (m) {
      clearTimeout(late);
      if (!m.id) { ask(); return; }
      Promise.resolve().then(function () { return (0, eval)('(' + m.fn + ')').apply(null, m.args); }).then(function (v) { ask(JSON.stringify({ id: m.id, value: v })); }, function (e) { ask(JSON.stringify({ id: m.id, error: String((e && e.message) || e) })); });
    }, function () { clearTimeout(late); setTimeout(function () { ask(done); }, 300); });
  }
  ask();
})();
` : '');

function copySite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbreader-phones-'));
  for (const f of fs.readdirSync(ROOT)) {
    if (/^(?:\.|node_modules|docs|tests|tools|supabase)/.test(f)) continue;
    fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  }
  const change = (file, fn) => { const p = path.join(dir, file); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
  const pages = [...fs.readdirSync(dir), ...fs.readdirSync(path.join(dir, 'frequency-list')).map((f) => 'frequency-list/' + f)].filter((f) => f.endsWith('.html'));
  for (const f of pages) {
    if (f === 'solo.html') continue; // Play's old address: it only goes on to play, and has no tag
    // Google Analytics out, the recorder in its place: the whole tag, from its
    // comment to the end of the script (tests/page-heads.test.js keeps it alike on every page)
    change(f, (s) => {
      const out = s.replace(GOOGLE_TAG, () => `<script>
window.__errors = [];
addEventListener('error', (e) => { __errors.push(e.message || 'could not load ' + ((e.target && (e.target.src || e.target.href)) || '?')); }, true);
addEventListener('unhandledrejection', (e) => __errors.push('promise: ' + (e.reason && e.reason.message || e.reason)));
// every direct link the page tries, so a room that doesn't open can say why
window.__links = [];
if (window.RTCPeerConnection) window.RTCPeerConnection = new Proxy(RTCPeerConnection, { construct(C, a) { const pc = new C(...a); __links.push(pc); return pc; } });
${REPORT}${BRIDGE()}</script>`);
      if (out === s || /googletagmanager/.test(out)) throw new Error(`${f}: the Google tag isn't where this test looks for it`);
      return out;
    });
  }
  // an empty page with one button: taps that fail here too are the test's fault
  fs.writeFileSync(path.join(dir, 'tap-test.html'), '<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><script>window.__errors = [];' + BRIDGE() + '</script><div id="field" onclick="" style="position:fixed;inset:0;background:#eee"></div><button id="bare" style="position:fixed;left:100px;top:150px;font-size:20px;padding:20px">Tap</button>');
  change('js/config.js', (s) => s.replace(/supabaseUrl: '[^']*'/, "supabaseUrl: ''"));
  change('js/peer.js', (s) => s.replace(/\{ debug: 0, config: ICE_CONFIG \}/g, `{ debug: 0, config: ICE_CONFIG, host: '127.0.0.1', port: ${PEER_PORT}, path: '/', secure: false }`));
  if (/supabase\.co/.test(fs.readFileSync(path.join(dir, 'js/config.js'), 'utf8').replace(/^\s*\/\/.*$/gm, ''))) throw new Error('the copy still names the real Supabase project');
  return dir;
}

async function startSite() {
  const { PeerServer } = require('peer');
  // (what it's told, kept so a room that doesn't open can say why: who came
  // and went, and which offers and answers it was given to pass on)
  const peerLog = [], t0 = Date.now();
  const log = (what) => { if (peerLog.push(`  ${((Date.now() - t0) / 1000).toFixed(1)} s ${what}`) > 400) peerLog.shift(); };
  const peers = await new Promise((resolve) => { const app = PeerServer({ host: '127.0.0.1', port: PEER_PORT, path: '/' }, () => resolve(app)); });
  peers.on('connection', (c) => log(`${c.getId()} came`));
  peers.on('disconnect', (c) => log(`${c.getId()} went`));
  peers.on('error', (e) => log(`error: ${e.message}`));
  peers.on('message', (c, m) => { if (!/HEARTBEAT|CANDIDATE/.test(m.type)) log(`${m.type} from ${c.getId()} to ${m.dst}`); });
  const server = await startServer(copySite());
  return { url: server.url, port: Number(new URL(server.url).port), peerPort: PEER_PORT, peerLog };
}

module.exports = { startSite, PEER_PORT, REPORT_PORT, BRIDGE_PORT };
