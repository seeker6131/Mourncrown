// The page when the game cannot start, in a real browser: node tools/web/pagefail.js <case> [mobile|desktop]
//   nowebgl2  a browser without WebGL2: a Thai message with what to do (other browser, out of an in-app browser)
//   cut       the game file arrives cut short (it fails inside the engine's loader without a word): Thai message
//   net       a game file cannot be downloaded: Thai message, and its button loads the page again
//   http      an http address on a real host name: the browser is sent to the https address
// Prints "PAGEFAIL <case> <device> PASS|FAIL". Needs the local server with STATIC=build/cbt on PORT.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const kase = process.argv[2], mobile = process.argv[3] !== 'desktop';
const PORT = process.env.PORT || 8797;
const OUT = (process.env.OUT || '/tmp/citylife-web') + '/';
const WASM = path.join(__dirname, '../../build/cbt/index.wasm');
(async () => {
  const args = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (kase === 'nowebgl2') args.push('--disable-webgl2');
  if (kase === 'http') args.push('--host-resolver-rules=MAP lifecity.test 127.0.0.1');
  const b = await chromium.launch({ args });
  const c = await b.newContext(mobile ? { viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
    : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  const navs = [];
  p.on('framenavigated', f => { if (f === p.mainFrame()) navs.push(f.url()); });
  p.on('request', r => { if (r.isNavigationRequest()) navs.push('req ' + r.url()); });
  if (kase === 'cut') {
    const whole = fs.readFileSync(WASM);
    await p.route('**/index.wasm', r => r.fulfill({ status: 200, contentType: 'application/wasm', body: whole.subarray(0, Math.floor(whole.length * 0.6)) }));
  }
  if (kase === 'net') await p.route('**/index.pck', r => r.abort('connectionreset'));
  const url = kase === 'http' ? 'http://lifecity.test:' + PORT + '/?online=1' : 'http://127.0.0.1:' + PORT + '/?online=1';
  try { await p.goto(url, { timeout: 20000 }); } catch (e) { navs.push('goto error: ' + String(e.message).split('\n')[0]); }
  await p.waitForTimeout(kase === 'http' ? 3000 : 25000);
  const fail = await p.evaluate(() => {
    const f = document.getElementById('cl-fail');
    if (!f) return null;
    const b = f.querySelector('button').getBoundingClientRect();
    return { text: f.innerText, btn: [b.x + b.width / 2, b.y + b.height / 2, b.height] };
  }).catch(e => ({ text: 'eval error ' + e.message }));
  await p.screenshot({ path: OUT + 'pagefail_' + kase + '_' + (mobile ? 'phone' : 'desktop') + '.png' }).catch(() => {});
  console.log('NAVS', JSON.stringify(navs));
  console.log('FAIL', JSON.stringify(fail));
  let ok = false;
  if (kase === 'http') ok = navs.some(u => u.includes('https://lifecity.test'));
  else if (fail && fail.btn) {
    const want = kase === 'nowebgl2' ? 'เบราว์เซอร์นี้เปิดเกมไม่ได้' : 'โหลดเกมไม่สำเร็จ';
    ok = fail.text.includes(want) && fail.btn[2] >= 44;
    if (ok && kase === 'net') {     // try again: the page loads anew
      const before = navs.length;
      if (mobile) await p.touchscreen.tap(fail.btn[0], fail.btn[1]); else await p.mouse.click(fail.btn[0], fail.btn[1]);
      await p.waitForTimeout(4000);
      ok = navs.length > before;
      console.log('RETRY', JSON.stringify(navs.slice(before)));
    }
  }
  console.log('PAGEFAIL', kase, mobile ? 'mobile' : 'desktop', ok ? 'PASS' : 'FAIL');
  await b.close();
})();
