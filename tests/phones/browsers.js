// One small set of actions over three kinds of browser, so the same checks
// run in each:
//   iphone    Mobile Safari in Xcode's iOS Simulator, through Apple's own
//             safaridriver (a Mac with Xcode; SB_DEVICE and SB_IOS choose)
//   safari    Safari on the Mac itself, through safaridriver
//   android   Chrome on an Android emulator or a phone on USB, through adb
//   chromium, webkit   Playwright's browsers with a phone's screen and touch
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const playwright = require('playwright');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- WebDriver (safaridriver) ----
async function webdriver(kind) {
  const port = 4723;
  const proc = spawn('safaridriver', ['-p', String(port)], { stdio: 'inherit' });
  const call = async (method, path, body) => {
    const res = await fetch(`http://localhost:${port}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(300000) });
    const out = await res.json();
    if (out.value && out.value.error) throw new Error(`${path.split('/').slice(3).join('/')}: ${out.value.error}: ${out.value.message}`);
    return out.value;
  };
  // (it takes a while to answer the first time)
  for (let i = 0; ; i++) { try { await call('GET', '/status'); break; } catch (e) { if (i > 90) throw e; await wait(1000); } }
  const caps = kind === 'iphone'
    ? { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone', ...(process.env.SB_DEVICE ? { 'safari:deviceName': process.env.SB_DEVICE } : {}), ...(process.env.SB_UDID ? { 'safari:deviceUDID': process.env.SB_UDID } : {}), ...(process.env.SB_IOS ? { 'safari:platformVersion': process.env.SB_IOS } : {}) }
    : { browserName: 'Safari' };
  // A phone that has only just started takes minutes over its first Safari,
  // longer than safaridriver waits: open it beforehand, and ask again.
  if (kind === 'iphone') { try { execFileSync('xcrun', ['simctl', 'launch', 'booted', 'com.apple.mobilesafari'], { timeout: 180000 }); await wait(15000); } catch (e) { console.log('note Safari did not open by itself:', String(e.message).split('\n')[0]); } }
  let made;
  for (let i = 1; !made; i++) {
    try { made = await call('POST', '/session', { capabilities: { alwaysMatch: caps } }); }
    catch (e) { console.log(`note session ${i}: ${e.message.slice(0, 200)}`); if (i >= 5) { proc.kill(); throw e; } await wait(10000); }
  }
  console.log('session', JSON.stringify(made.capabilities));
  const s = `/session/${made.sessionId}`;
  await call('POST', `${s}/timeouts`, { script: 60000, pageLoad: 120000 });
  let fingers = false, below = Number(process.env.SB_BELOW || 20);
  const find = async (css) => Object.values(await call('POST', `${s}/element`, { using: 'css selector', value: css }))[0];
  return {
    kind, version: `${made.capabilities.browserVersion} on ${made.capabilities['safari:platformVersion'] || made.capabilities.platformVersion || made.capabilities.platformName}`,
    goto: (url) => call('POST', `${s}/url`, { url }),
    eval: (fn, ...args) => call('POST', `${s}/execute/sync`, { script: `return (${fn}).apply(null, arguments)`, args }),
    // Safari's driver taps the screen where it thinks the element is. In an
    // old simulator the tap can land beside it, so what it hit is kept: a tap
    // that missed is told apart from a button that does nothing, and tried
    // again as a finger's touch, then as a click from the page itself.
    tap: async (css) => {
      const run = (fn, ...args) => call('POST', `${s}/execute/sync`, { script: `return (${fn}).apply(null, arguments)`, args });
      const watch = () => run((q) => {
        window.__tap = null;
        const name = (e) => (e && e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') : String(e));
        const el = document.querySelector(q);
        for (const t of ['touchstart', 'click']) addEventListener(t, (ev) => { if (!window.__tap || t === 'click') window.__tap = { type: t, hit: el.contains(ev.target), at: name(ev.target), x: Math.round(ev.clientX || (ev.touches && ev.touches[0].clientX)), y: Math.round(ev.clientY || (ev.touches && ev.touches[0].clientY)) }; }, { capture: true, once: true });
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) };
      }, css);
      let got = null;
      const landed = async () => { await wait(500); return run(() => window.__tap); };
      if (!fingers) {
        const box = await watch();
        await call('POST', `${s}/element/${await find(css)}/click`, {});
        got = await landed();
        if (kind !== 'iphone' || (got && got.type === 'click' && got.hit)) return;
        console.log(`note ${css}: the tap for ${box.x},${box.y} gave ${JSON.stringify(got)}`);
        const again = await watch();
        try {
          await call('POST', `${s}/actions`, { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: again.x, y: again.y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }] });
          got = await landed();
          if (got && got.type === 'click' && got.hit) { console.log(`note ${css}: a finger's touch worked`); return; }
          console.log(`note ${css}: a finger's touch gave ${JSON.stringify(got)}`);
        } catch (e) { console.log(`note ${css}: no finger: ${e.message.slice(0, 120)}`); }
      }
      // idb (Meta's tool) touches the simulator's own screen: the page starts
      // under the status bar, and a first miss says by how much.
      if (process.env.SB_IDB) for (let i = 0; i < 3; i++) {
        const at = await watch();
        try { execFileSync('idb', ['ui', 'tap', '--udid', process.env.SB_UDID, String(at.x), String(at.y + below)], { timeout: 60000, stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) { console.log(`note idb: ${String(e.stderr || e.message).trim().split('\n').pop().slice(0, 200)}`); break; }
        got = await landed();
        if (got && got.type === 'click' && got.hit) { if (!fingers) console.log(`note idb's touches land (the page starts ${below} points down)`); fingers = true; return; }
        console.log(`note ${css}: idb's touch for ${at.x},${at.y} gave ${JSON.stringify(got)}`);
        if (got && got.y) below += at.y - got.y;
      }
      await run((q) => document.querySelector(q).click(), css);
      console.log(`note ${css}: clicked by the page itself`);
    },
    type: async (css, text) => call('POST', `${s}/element/${await find(css)}/value`, { text }),
    // the page alone (the whole screen, keyboard and all, is screen())
    shot: async (file) => fs.writeFileSync(file, Buffer.from(await call('GET', `${s}/screenshot`), 'base64')),
    screen: async (file) => { if (kind === 'iphone') execFileSync('xcrun', ['simctl', 'io', 'booted', 'screenshot', file], { stdio: 'ignore' }); },
    // another app comes to the front for a while, then the browser again
    away: async (ms) => {
      if (kind !== 'iphone') return false;
      execFileSync('xcrun', ['simctl', 'launch', 'booted', 'com.apple.Preferences']);
      await wait(ms);
      execFileSync('xcrun', ['simctl', 'launch', 'booted', 'com.apple.mobilesafari']);
      return true;
    },
    close: async () => { try { await call('DELETE', s); } finally { proc.kill(); } },
  };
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
  if (kind === 'iphone' || kind === 'safari') return webdriver(kind);
  if (kind === 'android') return android(ports);
  return emulated(kind);
}

module.exports = { open, wait };
