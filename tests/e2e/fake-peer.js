// A stand-in for PeerJS in the browser tests: peers in tabs of one browser
// context, linked by a BroadcastChannel acting as both the broker and the
// data channel, so Multiplayer runs with no network.
//   window.__NO_DIRECT = true   direct links never open (players whose
//                               networks block them; the relay is needed)
//   window.__LAG_MS = 150       every message arrives this much later
//   window.__SLOW_MS = 3000     this tab is on a slow connection: links to
//                               and from it open, and messages to and from
//                               it arrive, this much later each way (set it
//                               in that tab only; its round trip is twice it)
//   window.__DELAY_IN = (data) => ms   holds back messages reaching this tab
//                               by that much more (a negative number drops
//                               them), to time a test
//   window.__sendAll(data)      sends a message over every open link from
//                               this tab, as a tampered client could
(function () {
  const bc = new BroadcastChannel('fakepeer');
  const local = new Map(); // id -> Peer in this tab
  class Emitter { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } emit(e, ...a) { (this.h[e] || []).slice().forEach((f) => { try { f(...a); } catch (err) { console.error(err); } }); } }
  const conns = new Map(); // cid -> Conn
  class Conn extends Emitter {
    constructor(cid, me, peer) { super(); this.cid = cid; this.me = me; this.peer = peer; this.open = false; conns.set(cid, this); }
    send(d) {
      if (!this.open) return;
      const m = { t: 'data', cid: this.cid, to: this.peer, d: JSON.parse(JSON.stringify(d)) };
      if (window.__SLOW_MS) setTimeout(() => bc.postMessage(m), window.__SLOW_MS); else bc.postMessage(m);
    }
    // (What the other end had already sent still arrives for a moment, as on
    // a real link.)
    close() { if (!this.open) return; this.open = false; this.closing = true; setTimeout(() => { this.closing = false; }, 300); bc.postMessage({ t: 'close', cid: this.cid, to: this.peer }); this.emit('close'); }
  }
  window.__sendAll = (d) => { for (const c of conns.values()) if (c.open) c.send(d); };
  const asks = new Map();
  // IDs this tab is still claiming: id -> { at, q }. As on the real broker,
  // only one of two claims on an ID can succeed, however close together:
  // the earlier claim (then the smaller q) answers the later one's question.
  const claiming = new Map();
  // The real broker knows which IDs are taken without asking their tabs. Here
  // each open peer holds a browser lock named after its ID (let go when it's
  // destroyed or its tab closes), so a tab too busy to answer in time still
  // counts as there. Without it, a second player joining on a slow CI machine
  // now and then started a copy of the room of their own (December 24, 2026).
  const LOCK = 'fakepeer:';
  const hold = (id) => new Promise((resolve) => { // -> a function letting go, or null: taken
    navigator.locks.request(LOCK + id, { ifAvailable: true }, (lock) => {
      if (!lock) { resolve(null); return undefined; }
      return new Promise((release) => resolve(release));
    });
  });
  const isHeld = (id) => navigator.locks.query().then((q) => q.held.some((l) => l.name === LOCK + id));
  const earlier = (a, b) => a.at < b.at || (a.at === b.at && a.q < b.q);
  bc.onmessage = ({ data: m }) => {
    if (m.t === 'whohas') {
      const mine = claiming.get(m.id);
      const held = (local.has(m.id) && !local.get(m.id).destroyed) || (mine && m.at != null && earlier(mine, m));
      if (held) bc.postMessage({ t: 'ihave', id: m.id, q: m.q });
      return;
    }
    if (window.__NO_DIRECT && m.t === 'connect') return; // NAT: direct links never open
    if (m.t === 'ihave') { const a = asks.get(m.q); if (a) a(); return; }
    if (m.t === 'connect') {
      const p = local.get(m.to); if (!p || p.destroyed) return;
      const accept = () => {
        if (p.destroyed) return;
        const c = new Conn(m.cid, m.to, m.from); c.open = true; c.metadata = m.meta; p.emit('connection', c);
        c.emit('open');
        bc.postMessage({ t: 'accept', cid: m.cid });
      };
      // (The broker still knows the ID at once: only the link is slow.)
      if (window.__SLOW_MS) { bc.postMessage({ t: 'slowaccept', cid: m.cid }); setTimeout(accept, window.__SLOW_MS); } else accept();
      return;
    }
    if (m.t === 'slowaccept') { const c = conns.get(m.cid); if (c) c.slow = true; return; }
    if (m.t === 'accept') { const c = conns.get(m.cid); if (c && !c.open) { c.accepted = true; c.open = true; c.emit('open'); } return; }
    if (m.t === 'data') {
      const c = conns.get(m.cid);
      if (c && c.me === m.to && (c.open || c.closing)) {
        const extra = typeof window.__DELAY_IN === 'function' ? Number(window.__DELAY_IN(m.d)) || 0 : 0;
        if (extra < 0) return; // dropped
        const wait = (window.__LAG_MS || 0) + (window.__SLOW_MS || 0) + extra;
        if (wait) setTimeout(() => c.emit('data', m.d), wait); else c.emit('data', m.d);
      }
      return;
    }
    if (m.t === 'close') { const c = conns.get(m.cid); if (c && c.me === m.to && c.open) { c.open = false; c.emit('close'); } }
  };
  window.Peer = class extends Emitter {
    constructor(id) {
      super(); this.destroyed = false; this.disconnected = false;
      const explicit = typeof id === 'string';
      this.id = explicit ? id : 'p' + Math.random().toString(36).slice(2, 10);
      const q = Math.random().toString(36).slice(2);
      // (Not Date.now(): a test can set one tab's clock wrong.)
      const at = performance.timeOrigin + performance.now();
      let taken = false; asks.set(q, () => { taken = true; });
      claiming.set(this.id, { at, q });
      this.claimQ = q;
      bc.postMessage({ t: 'whohas', id: this.id, q, at });
      setTimeout(async () => {
        const release = taken ? null : await hold(this.id);
        asks.delete(q);
        if (claiming.get(this.id) && claiming.get(this.id).q === q) claiming.delete(this.id);
        if (this.destroyed) { if (release) release(); return; }
        if (!release) { this.emit('error', { type: 'unavailable-id', message: 'ID "' + this.id + '" is taken' }); return; }
        this.release = release;
        local.set(this.id, this); this.open = true; this.emit('open', this.id);
      }, 150);
    }
    connect(to, opts) {
      const cid = Math.random().toString(36).slice(2);
      const c = new Conn(cid, this.id, to);
      if (window.__NO_DIRECT) {
        // The broker knows whether the ID exists; the direct link itself never opens.
        const q = Math.random().toString(36).slice(2); let exists = false;
        asks.set(q, () => { exists = true; });
        bc.postMessage({ t: 'whohas', id: to, q });
        setTimeout(async () => { asks.delete(q); if (!exists && !await isHeld(to)) this.emit('error', { type: 'peer-unavailable', message: 'Could not connect to peer ' + to }); }, 300);
        return c;
      }
      const msg = { t: 'connect', cid, from: this.id, to, meta: opts && opts.metadata };
      // A slow tab's own links are slow to open too.
      if (window.__SLOW_MS) { c.slow = true; setTimeout(() => bc.postMessage(msg), window.__SLOW_MS); } else bc.postMessage(msg);
      setTimeout(async () => { if (!c.accepted && !c.slow && !await isHeld(to) && !c.accepted) this.emit('error', { type: 'peer-unavailable', message: 'Could not connect to peer ' + to }); }, 400);
      return c;
    }
    // As PeerJS does, a peer that goes closes its links, one after another,
    // each telling its own page too.
    destroy() {
      this.destroyed = true;
      if (this.release) this.release();
      for (const c of [...conns.values()]) if (c.me === this.id) c.close();
      if (local.get(this.id) === this) local.delete(this.id);
      if (claiming.get(this.id) && claiming.get(this.id).q === this.claimQ) claiming.delete(this.id);
    }
    reconnect() {} disconnect() {}
  };
})();
