// One small set of actions over three kinds of browser, so the same checks
// run in each:
//   iphone    Mobile Safari in Xcode's iOS Simulator, through Appium (a Mac
//             with Xcode, npm's appium and its xcuitest driver; SB_UDID,
//             SB_DEVICE and SB_IOS choose)
//   safari    Safari on the Mac itself, through safaridriver
//   android   Chrome on an Android emulator or a phone on USB, through adb
//   chromium, webkit   Playwright's browsers with a phone's screen and touch
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const playwright = require('playwright');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- WebDriver: Appium for the iPhone, safaridriver for the Mac's Safari ----
// (safaridriver can drive the simulator too, but lays a shield over the page
// and its touches often never become clicks; Appium's touch the screen itself)
async function webdriver(kind) {
  const port = 4723, phone = kind === 'iphone';
  const proc = phone
    ? spawn('appium', ['server', '-p', String(port), '--log', process.env.SB_APPIUM_LOG || 'appium.log', '--log-level', 'error:debug'], { stdio: ['ignore', 'ignore', 'inherit'] })
    : spawn('safaridriver', ['-p', String(port)], { stdio: 'inherit' });
  // (not fetch, which gives up after five minutes: Appium first builds its
  // own app for the phone)
  const call = (method, path, body) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const req = http.request({ host: 'localhost', port, method, path, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, timeout: 1200000 }, (res) => {
      let text = '';
      res.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => {
        try {
          const { value } = JSON.parse(text);
          if (value && value.error) reject(new Error(`${path.split('/').slice(3).join('/')}: ${value.error}: ${value.message}`)); else resolve(value);
        } catch (e) { reject(e); }
      });
    });
    req.on('timeout', () => req.destroy(new Error(`${path}: no answer`))).on('error', reject).end(data);
  });
  // (it takes a while to answer the first time)
  for (let i = 0; ; i++) { try { await call('GET', '/status'); break; } catch (e) { if (i > 90) throw e; await wait(1000); } }
  const caps = phone
    ? { platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:deviceName': process.env.SB_DEVICE || 'iPhone', ...(process.env.SB_UDID ? { 'appium:udid': process.env.SB_UDID } : {}), ...(process.env.SB_IOS ? { 'appium:platformVersion': process.env.SB_IOS } : {}), 'appium:nativeWebTap': true, 'appium:nativeWebTapStrict': true, 'appium:noReset': true, 'appium:connectHardwareKeyboard': false, 'appium:wdaLaunchTimeout': 900000, 'appium:wdaConnectionTimeout': 900000, 'appium:webviewConnectTimeout': 120000, 'appium:newCommandTimeout': 600 }
    : { browserName: 'Safari' };
  let made;
  for (let i = 1; !made; i++) {
    try { made = await call('POST', '/session', { capabilities: { alwaysMatch: caps, firstMatch: [{}] } }); }
    catch (e) { console.log(`note session ${i}: ${e.message.slice(0, 400)}`); if (i >= 3) { proc.kill(); throw e; } await wait(10000); }
  }
  console.log('session', JSON.stringify(made.capabilities));
  const s = `/session/${made.sessionId}`;
  await call('POST', `${s}/timeouts`, { script: 60000, pageLoad: 120000 });
  const find = async (css) => Object.values(await call('POST', `${s}/element`, { using: 'css selector', value: css }))[0];
  return {
    kind, version: `${made.capabilities.browserVersion} on ${made.capabilities['safari:platformVersion'] || made.capabilities['appium:platformVersion'] || made.capabilities.platformVersion || made.capabilities.platformName}`,
    goto: (url) => call('POST', `${s}/url`, { url }),
    eval: (fn, ...args) => call('POST', `${s}/execute/sync`, { script: `return (${fn}).apply(null, arguments)`, args }),
    // A tap, then a wait for its click (seconds, in a simulator on a busy
    // Mac); what the page heard is kept, for a tap that does nothing.
    tap: async (css) => {
      const el = await find(css);
      if (!phone) { await call('POST', `${s}/element/${el}/click`, {}); return; }
      const run = (script, ...args) => call('POST', `${s}/execute/sync`, { script, args });
      await run(`
        var el = document.querySelector(arguments[0]), b = el.getBoundingClientRect(), v = window.visualViewport;
        if (b.top < 0 || b.bottom > (v ? v.height : innerHeight)) el.scrollIntoView({ block: 'center' });
        if (!window.__tap) ['touchstart', 'touchend', 'touchcancel', 'click'].forEach(function (t) {
          addEventListener(t, function (ev) { var e = ev.target; window.__tap.got.push(t + ' on ' + (e.tagName || '?').toLowerCase() + (e.id ? '#' + e.id : '')); if (t === 'click' && window.__tap.el.contains(e)) window.__tap.done = true; }, true);
        });
        window.__tap = { el: el, got: [], done: false };`, css);
      const tries = [];
      while (tries.length < 3) {
        await call('POST', `${s}/element/${el}/click`, {});
        let r;
        for (let i = 0; i < 20; i++) { r = await run('return window.__tap ? { done: window.__tap.done, got: window.__tap.got.splice(0) } : { done: true, got: [] }'); if (r.done) break; await wait(250); }
        if (r.done) { if (tries.length) console.log(`note ${css}: tapped ${tries.length + 1} times (${tries.join('; ')})`); return; }
        tries.push(r.got.join(', ') || 'nothing');
      }
      throw new Error(`${css}: no click from 3 taps (${tries.join('; ')})`);
    },
    // a double tap, which zooms a page that lets it
    twice: !phone ? null : async (css) => {
      const at = await call('POST', `${s}/execute/sync`, { script: 'var b = document.querySelector(arguments[0]).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, dpr: devicePixelRatio };', args: [css] });
      const view = await call('POST', `${s}/execute/sync`, { script: 'mobile: viewportRect', args: [] });
      await call('POST', `${s}/execute/sync`, { script: 'mobile: doubleTap', args: [{ x: at.x + view.left / at.dpr, y: at.y + view.top / at.dpr }] });
      await wait(2000);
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
