// The site as the phone tests serve it: a copy in a temporary folder with
// no Analytics tag, no Supabase project (nothing is written to the real one)
// and PeerJS's own server on this machine instead of the public one. Each
// page also keeps its uncaught errors in window.__errors, which a phone's
// browser has no other way to hand over.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, ROOT: HERE } = require('../e2e/helpers');

// (SB_ROOT: another copy of the site to serve, such as an older version)
const ROOT = process.env.SB_ROOT || HERE;

const PEER_PORT = 9000;

function copySite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbreader-phones-'));
  for (const f of fs.readdirSync(ROOT)) {
    if (/^(?:\.|node_modules|docs|tests|tools|supabase)/.test(f)) continue;
    fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  }
  const change = (file, fn) => { const p = path.join(dir, file); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
  const pages = [...fs.readdirSync(dir), ...fs.readdirSync(path.join(dir, 'frequency-list')).map((f) => 'frequency-list/' + f)].filter((f) => f.endsWith('.html'));
  for (const f of pages) {
    change(f, (s) => s.replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>/, `<script>
window.__errors = [];
addEventListener('error', (e) => { __errors.push(e.message || 'could not load ' + ((e.target && (e.target.src || e.target.href)) || '?')); }, true);
addEventListener('unhandledrejection', (e) => __errors.push('promise: ' + (e.reason && e.reason.message || e.reason)));
</script>`));
  }
  change('js/config.js', (s) => s.replace(/supabaseUrl: '[^']*'/, "supabaseUrl: ''"));
  change('js/peer.js', (s) => s.replace(/\{ debug: 0, config: ICE_CONFIG \}/g, `{ debug: 0, config: ICE_CONFIG, host: '127.0.0.1', port: ${PEER_PORT}, path: '/', secure: false }`));
  if (/supabase\.co/.test(fs.readFileSync(path.join(dir, 'js/config.js'), 'utf8').replace(/^\s*\/\/.*$/gm, ''))) throw new Error('the copy still names the real Supabase project');
  return dir;
}

async function startSite() {
  const { PeerServer } = require('peer');
  await new Promise((resolve) => PeerServer({ host: '127.0.0.1', port: PEER_PORT, path: '/' }, resolve));
  const server = await startServer(copySite());
  return { url: server.url, port: Number(new URL(server.url).port), peerPort: PEER_PORT };
}

module.exports = { startSite, PEER_PORT };
