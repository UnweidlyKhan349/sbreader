// One small set of actions over three kinds of browser, so the same checks
// run in each:
//   iphone    Mobile Safari in Xcode's iOS Simulator, touched and typed on
//             by Appium's app (a Mac with Xcode, npm's appium and its
//             xcuitest driver; SB_UDID, SB_DEVICE and SB_IOS choose)
//   bridge    the iphone's way of working, with Playwright's touches
//   safari    Safari on the Mac itself, through safaridriver
//   android   Chrome on an Android emulator or a phone on USB, through adb
//   chromium, webkit   Playwright's browsers with a phone's screen and touch
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const { BRIDGE_PORT } = require('./site');
const playwright = require('playwright');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// One server's JSON calls. (Not fetch, which gives up after five minutes:
// Appium first builds its own app for the phone.)
const caller = (port) => (method, path, body) => new Promise((resolve, reject) => {
  const data = body ? JSON.stringify(body) : '';
  const req = http.request({ host: 'localhost', port, method, path, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, timeout: 1200000 }, (res) => {
    let text = '';
    res.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => {
      try {
        const out = JSON.parse(text), { value } = out;
        if (value && value.error) reject(new Error(`${path.split('/').slice(3).join('/')}: ${value.error}: ${value.message}`)); else resolve(value && typeof value === 'object' ? Object.assign(value, { sid: out.sessionId }) : value);
      } catch (e) { reject(e); }
    });
  });
  req.on('timeout', () => req.destroy(new Error(`${path}: no answer`))).on('error', reject).end(data);
});
// (a driver takes a while to answer the first time)
const answers = async (call) => { for (let i = 0; ; i++) { try { return await call('GET', '/status'); } catch (e) { if (i > 90) throw e; await wait(1000); } } };

// ---- Safari on the Mac, through safaridriver ----
async function safari() {
  const proc = spawn('safaridriver', ['-p', '4723'], { stdio: 'inherit' });
  const call = caller(4723);
  await answers(call);
  const made = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari' } } });
  const s = `/session/${made.sessionId}`;
  await call('POST', `${s}/timeouts`, { script: 60000, pageLoad: 120000 });
  const find = async (css) => Object.values(await call('POST', `${s}/element`, { using: 'css selector', value: css }))[0];
  return {
    kind: 'safari', version: `${made.capabilities.browserVersion} on macOS`,
    goto: (url) => call('POST', `${s}/url`, { url }),
    eval: (fn, ...args) => call('POST', `${s}/execute/sync`, { script: `return (${fn}).apply(null, arguments)`, args }),
    tap: async (css) => call('POST', `${s}/element/${await find(css)}/click`, {}),
    type: async (css, text) => call('POST', `${s}/element/${await find(css)}/value`, { text }),
    shot: async (file) => fs.writeFileSync(file, Buffer.from(await call('GET', `${s}/screenshot`), 'base64')),
    screen: async () => {},
    away: async () => false,
    close: async () => { try { await call('DELETE', s); } finally { proc.kill(); } },
  };
}

// ---- The iPhone: the page takes its orders from this machine (site.js, the
// bridge), so no driver is attached to Safari; `hands` do the rest: touches,
// typing on the phone's own keyboard and pictures of its screen.
// (Safari's own drivers were tried first: safaridriver lays a shield over
// the page and its touches turn into press-and-holds, and Appium's connection
// to the page never answered.)
async function bridged(kind, version, hands) {
  let page = null, orders = [], waiting = null, n = 0, given = null;
  const pending = new Map();
  const seen = new Set();
  const give = () => { if (waiting && orders.length) { const res = waiting; waiting = null; given = orders.shift(); res.end(JSON.stringify(given)); } };
  http.createServer((req, res) => {
    const q = new URL(req.url, 'http://x').searchParams, me = q.get('me');
    let text = '';
    req.on('data', (d) => { text += d; }).on('end', () => {
      res.setHeader('access-control-allow-origin', '*');
      if (!seen.has(me)) { // a page just opened: what the one before was asked is off
        seen.add(me);
        page = { me, url: q.get('url') };
        orders = [];
        given = null;
        pending.forEach((p) => p.reject(new Error('the page changed')));
        pending.clear();
      }
      if (text) { const r = JSON.parse(text), p = pending.get(r.id); if (p) { pending.delete(r.id); if (r.error) p.reject(new Error(r.error)); else p.resolve(r.value); } }
      // (an order still unanswered when the page asks for the next one never
      // reached it: the connection dropped on the way, so it's given again)
      if (me === page.me) { if (given && pending.has(given.id)) orders.unshift(given); given = null; }
      if (me !== page.me) { setTimeout(() => res.end('{}'), 20000); return; } // (a tab left behind)
      if (waiting) waiting.end('{}');
      waiting = res;
      setTimeout(() => { if (waiting === res) { waiting = null; res.end('{}'); } }, 15000);
      give();
    });
  }).listen(BRIDGE_PORT, '127.0.0.1');
  // (three minutes: on GitHub's slower Macs a simulator busy with a page's
  // first visit has needed more than one)
  const evaluate = (fn, ...args) => new Promise((resolve, reject) => {
    const id = ++n;
    const late = setTimeout(() => { pending.delete(id); orders = orders.filter((o) => o.id !== id); reject(new Error('the page did not answer in 3 minutes')); }, 180000);
    const end = (f) => (v) => { clearTimeout(late); f(v); };
    pending.set(id, { resolve: end(resolve), reject: end(reject) });
    orders.push({ id, fn: String(fn), args });
    give();
  });
  let below = hands.below;
  // (until it stands still: the site scrolls smoothly)
  const place = async (css) => {
    for (let last = null, i = 0; ; i++) {
      const at = await spot(css);
      if (last && Math.abs(last.x - at.x) < 1 && Math.abs(last.y - at.y) < 1 && Math.abs(last.top - at.top) < 1 || i > 20) return at;
      last = at;
      await wait(150);
    }
  };
  const spot = (css) => evaluate((q) => {
    const el = document.querySelector(q), v = window.visualViewport;
    let b = el.getBoundingClientRect();
    if (b.top < v.offsetTop || b.bottom > v.offsetTop + v.height) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); b = el.getBoundingClientRect(); }
    if (!window.__tap) for (const t of ['touchstart', 'touchend', 'touchcancel', 'click']) addEventListener(t, (ev) => {
      const e = ev.target, w = window.__tap;

      w.got.push(t + ' on ' + (e.tagName || '?').toLowerCase() + (e.id ? '#' + e.id : ''));
      if (t === 'click' && w.el.contains(e)) w.done = true;
    }, true);
    window.__tap = { el, got: [], done: false };
    if (!b.width) return { gone: true };
    return { x: b.left + b.width / 2 - v.offsetLeft, y: b.top + b.height / 2, top: v.offsetTop };
  }, css);
  return {
    kind, version, touch: true,
    goto: async (url) => {
      const before = page;
      // (on a slow phone the next page is there before the last one's answer)
      if (page) await evaluate((u) => { setTimeout(() => { location.href = u; }, 100); }, url).catch((e) => { if (page === before) throw e; }); else await hands.open(url);
      for (let i = 0; page === before; i++) { if (i && i % 300 === 0) await hands.open(url); if (i > 900) throw new Error(`${url} never opened`); await wait(100); }
      for (let i = 0; i < 600 && !(await evaluate(() => document.readyState === 'complete')); i++) await wait(100);
    },
    eval: evaluate,
    // How far down the screen the page starts: one touch on an empty page.
    aim: async () => {
      await evaluate(() => { for (const t of ['touchstart', 'click']) addEventListener(t, (e) => { window.__y = (e.touches ? e.touches[0] : e).clientY; }, true); });
      for (let i = 0; i < 5; i++) {
        await hands.tap(60, 400);
        await wait(1500);
        const y = await evaluate(() => window.__y);
        if (y) { below = Math.round(400 - y); break; }
      }
      console.log(`note the page starts ${below} points down the screen`);
    },
    tap: async (css) => {
      const tries = [];
      for (let i = 0; i < 4; i++) {
        const at = await place(css);
        if (at.gone) throw new Error(`${css}: no longer on the page${tries.length ? ` after ${tries.length} taps (${tries.join('; ')})` : ''}`);
        // (with the keyboard up or just gone, iOS doesn't always say truly how
        // far the page has moved: a tap that missed is made without it)
        await hands.tap(at.x, at.y - (i % 2 ? 0 : at.top) + below);
        let r;
        for (let k = 0; k < 20; k++) {
          try { r = await evaluate(() => (window.__tap ? { done: window.__tap.done, got: window.__tap.got } : { done: true })); } catch (e) { r = { done: true }; } // (the tap opened another page)
          if (r.done) break;
          await wait(200);
        }
        if (r.done) { if (tries.length) console.log(`note ${css}: tapped ${tries.length + 1} times (${tries.join('; ')})`); return; }
        tries.push(r.got.join(', ') || 'nothing');
      }
      throw new Error(`${css}: no click from 4 taps (${tries.join('; ')})`);
    },
    twice: async (css) => { const at = await place(css); await hands.twice(at.x, at.y - at.top + below); await wait(2000); return evaluate(() => window.__tap.got); },
    type: async (css, text) => {
      if (!(await evaluate((q) => document.activeElement === document.querySelector(q), css))) throw new Error(`${css}: the cursor is not in it`);
      await hands.type(text);
    },
    shot: hands.shot, screen: hands.shot, away: hands.away, close: hands.close,
  };
}
async function iphone() {
  const udid = process.env.SB_UDID || 'booted';
  const sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { timeout: 180000, stdio: ['ignore', 'pipe', 'ignore'] });
  const proc = spawn('appium', ['server', '-p', '4723', '--log', process.env.SB_APPIUM_LOG || 'appium.log', '--log-level', 'error:debug'], { stdio: ['ignore', 'ignore', 'inherit'] });
  const call = caller(4723), phone = caller(8100);
  await answers(call);
  // Appium only puts its app on the phone here; the touches go straight to it.
  let made;
  for (let i = 1; !made; i++) {
    try {
      made = await call('POST', '/session', { capabilities: { firstMatch: [{}], alwaysMatch: { platformName: 'iOS', 'appium:automationName': 'XCUITest', 'appium:deviceName': process.env.SB_DEVICE || 'iPhone', 'appium:udid': udid, ...(process.env.SB_IOS ? { 'appium:platformVersion': process.env.SB_IOS } : {}), 'appium:bundleId': 'com.apple.mobilesafari', 'appium:noReset': true, 'appium:forceAppLaunch': false, 'appium:shouldTerminateApp': false, 'appium:connectHardwareKeyboard': false, 'appium:waitForIdleTimeout': 0, 'appium:wdaLocalPort': 8100, 'appium:wdaLaunchTimeout': 900000, 'appium:wdaConnectionTimeout': 900000, 'appium:newCommandTimeout': 0 } } });
    } catch (e) { console.log(`note session ${i}: ${e.message.slice(0, 400)}`); if (i >= 3) { proc.kill(); throw e; } await wait(10000); }
  }
  await call('POST', `/session/${made.sessionId}/appium/settings`, { settings: { animationCoolOffTimeout: 0 } }).catch((e) => console.log(`note settings: ${e.message.slice(0, 120)}`));
  const s = `/session/${(await phone('GET', '/status')).sid}`;
  return bridged('iphone', `Mobile Safari on iOS ${process.env.SB_IOS || '?'}`, {
    below: 20,
    open: async (url) => { try { sim('openurl', udid, url); } catch (e) { console.log(`note openurl: ${String(e.message).split('\n')[0]}`); } },
    tap: (x, y) => phone('POST', `${s}/wda/tap`, { x, y }),
    twice: (x, y) => phone('POST', `${s}/wda/doubleTap`, { x, y }),
    type: (text) => phone('POST', `${s}/wda/keys`, { value: [...text] }),
    shot: async (file) => { sim('io', udid, 'screenshot', file); },
    away: async (ms) => { sim('launch', udid, 'com.apple.Preferences'); await wait(ms); sim('launch', udid, 'com.apple.mobilesafari'); return true; },
    close: async () => { try { await call('DELETE', `/session/${made.sessionId}`); } finally { proc.kill(); } },
  });
}
// The same path with Playwright's hands, to try it without a Mac.
async function bridge() {
  const browser = await playwright.chromium.launch();
  const page = await (await browser.newContext({ ...playwright.devices['Pixel 7'] })).newPage();
  const tap = (x, y) => page.touchscreen.tap(x, y - 20);
  return bridged('bridge', `${browser.version()} as Pixel 7`, {
    below: 0, open: (url) => page.goto(url), tap, twice: async (x, y) => { await tap(x, y); await tap(x, y); },
    type: (text) => page.keyboard.type(text), shot: (file) => page.screenshot({ path: file }), away: async () => false, close: () => browser.close(),
  });
}

// ---- Playwright (Chromium, WebKit, and Chrome on Android over adb) ----
function overPage(kind, page, extra) {
  return {
    kind, page,
    goto: (url) => page.goto(url, { waitUntil: 'load', timeout: 120000 }),
    eval: (fn, ...args) => page.evaluate(({ src, args: a }) => (0, eval)(`(${src})`)(...a), { src: String(fn), args }),
    tap: (css) => page.locator(css).first().tap({ timeout: 20000 }),
    type: async (css, text) => { await page.locator(css).first().focus(); await page.keyboard.type(text, { delay: 40 }); },
    shot: (file) => page.screenshot({ path: file }),
    screen: async () => {},
    away: async () => false,
    ...extra,
  };
}
async function emulated(kind) {
  const browser = await playwright[kind].launch();
  const name = process.env.SB_DEVICE || (kind === 'webkit' ? 'iPhone 15' : 'Pixel 7');
  const ctx = await browser.newContext({ ...playwright.devices[name] });
  return overPage(kind, await ctx.newPage(), { version: `${browser.version()} as ${name}`, close: () => browser.close() });
}
async function android(ports) {
  const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8' });
  // the phone's own 127.0.0.1 is this computer's for these ports
  for (const p of ports) adb('reverse', `tcp:${p}`, `tcp:${p}`);
  const [device] = await playwright._android.devices();
  if (!device) throw new Error('no Android device: adb devices lists none');
  await device.shell('am force-stop com.android.chrome');
  // (or Chrome lays its own "notifications" box over the page; Android 13 on)
  await device.shell('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS');
  const ctx = await device.launchBrowser({ hasTouch: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  const release = String(await device.shell('getprop ro.build.version.release')).trim();
  const grab = async (file) => fs.writeFileSync(file, await device.screenshot());
  return overPage('android', page, {
    version: `Chrome on Android ${release} (${device.model()}): ${await page.evaluate(() => navigator.userAgent)}`,
    shot: grab, screen: grab,
    away: async (ms) => { await device.shell('input keyevent KEYCODE_HOME'); await wait(ms); await device.shell('monkey -p com.android.chrome -c android.intent.category.LAUNCHER 1'); return true; },
    rotate: async (side) => { await device.shell('settings put system accelerometer_rotation 0'); await device.shell(`settings put system user_rotation ${side ? 1 : 0}`); await wait(3000); },
    close: async () => { await ctx.close(); await device.close(); },
  });
}

async function open(kind, ports) {
  if (kind === 'iphone') return iphone();
  if (kind === 'bridge') return bridge();
  if (kind === 'safari') return safari();
  if (kind === 'android') return android(ports);
  return emulated(kind);
}

module.exports = { open, wait };
