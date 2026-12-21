// The real web build (build/cbt) driven in Chromium through Playwright, as a phone with real touch or as a desktop
// (Windows Chrome / Edge user agent, 125 % / 150 % scaling), from a steps file. Made for the top-up window: a QR on the
// screen, in the page's save overlay and in a downloaded file is read back with jsQR and compared with "want".
//   1. node tools/web/fakethunder.mjs                     (the slip checker stand-in, port 8796)
//   2. env WS_MODULE=<ws/wrapper.mjs> ADMIN=1 LINKED=1 STATIC=build/cbt THUNDER_BASE=http://127.0.0.1:8796/v2 \
//        node --no-warnings tools/localserver.mjs 8800
//   3. NODE_PATH=$(npm root -g):<dir with node_modules/jsqr> node tools/web/gamecheck.js tools/web/steps/topup_phone.json
// Ends with GAMECHECK PASS / FAIL. A fresh local server for each run (the state it starts from matters).
// steps file: {name, size:{width,height}, mobile, dsf, ua, setup:[[path, body]...] (POSTs as the tester), state:{...}
//   (written into the tester's saved state), boot (ms to wait for the game), want_gold, want_state {path: n | ">n"},
//   do:[step...]}
// a step: {tap:[x,y]} (CSS px; a finger on a phone) | {drag:[x0,y0,x1,y1,ms]} | {wheel:[x,y,dy,times]} | {key} |
//   {type} | {hold:[key,ms]} | {size} | {file: path | "screenshot"} (a picture for the page's picker) | {click: css} |
//   {qr:true} | {saveimg:true} | {download: css} | {eval: js} ; with {want: text} for qr / saveimg / download,
//   {wait: ms after it}, {name: for its screenshot}, {shot: false}
// Tap positions are CSS pixels of that screen size: after a layout change look at the screenshots and move them.
const { chromium } = require('playwright');
const fs = require('fs');
const S = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = (process.env.OUT || '/tmp/citylife-gamecheck') + '/';
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8800);
const JSQR = process.env.JSQR || require.resolve('jsqr/dist/jsQR.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const check = (s, what, got) => { if (s.want !== undefined) ok(got === s.want, (s.name || what) + ': ' + what + ' reads ' + got); };
(async () => {
  for (const [path, body] of S.setup || []) console.log('SETUP', path, JSON.stringify(await (await fetch(BASE + path, { method: 'POST', headers: { authorization: 'Bearer ' + 'c'.repeat(64), 'content-type': 'application/json' }, body: JSON.stringify(body) })).json()).slice(0, 120));
  if (S.state) await fetch(BASE + '/__state', { method: 'POST', body: JSON.stringify(S.state) });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const opt = S.mobile ? { viewport: S.size, isMobile: true, hasTouch: true, deviceScaleFactor: S.dsf || 1 }
    : { viewport: S.size, deviceScaleFactor: S.dsf || 1 };
  if (S.ua) opt.userAgent = S.ua;
  opt.acceptDownloads = true;
  const c = await b.newContext(opt);
  if (S.perms) await c.grantPermissions(S.perms, { origin: BASE });
  await c.addInitScript(() => localStorage.setItem('mc_token', 'c'.repeat(64)));
  if (S.init) await c.addInitScript(S.init);      // e.g. take the fullscreen API away, as on an iPhone
  const p = await c.newPage();
  const logs = [];
  p.on('console', m => { const t = m.text(); if (/error|SCRIPT|warn/i.test(t)) logs.push(t.slice(0, 200)); });
  p.on('pageerror', e => logs.push('pageerror ' + String(e).slice(0, 200)));
  const cdp = await c.newCDPSession(p);
  const touch = async (x, y, wig = [2, 3]) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await p.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + wig[0] / 2, y: y + wig[1] / 2 }] });
    await p.waitForTimeout(30);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + wig[0], y: y + wig[1] }] });
    await p.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await p.goto(BASE + '/?online=1');
  await p.waitForTimeout(S.boot || 28000);
  let n = 0;
  const shot = async nm => { n++; await p.screenshot({ path: OUT + S.name + '_' + String(n).padStart(2, '0') + (nm ? '_' + nm : '') + '.png' }); };
  await shot('boot');
  for (const s of S.do) {
    if (s.tap) { if (S.mobile) await touch(s.tap[0], s.tap[1]); else await p.mouse.click(s.tap[0], s.tap[1]); }
    if (s.drag) {        // a finger on the hidden walk stick: down, slide, hold still, lift
      const [x0, y0, x1, y1, ms] = s.drag;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let k = 1; k <= 6; k++) {
        await p.waitForTimeout(25);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / 6, y: y0 + (y1 - y0) * k / 6 }] });
      }
      await p.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    if (s.key) await p.keyboard.press(s.key);
    if (s.type) await p.keyboard.type(s.type, { delay: 60 });
    if (s.hold) { await p.keyboard.down(s.hold[0]); await p.waitForTimeout(s.hold[1]); await p.keyboard.up(s.hold[0]); }
    if (s.size) await p.setViewportSize(s.size);
    if (s.wheel) { const [x, y, dy, k] = s.wheel; await p.mouse.move(x, y); for (let i = 0; i < (k || 1); i++) { await p.mouse.wheel(0, dy); await p.waitForTimeout(60); } }
    if (s.file) await p.setInputFiles('#cl-pick-file', s.file === 'screenshot'       // a picture picked on the device
      ? { name: 'slip.png', mimeType: 'image/png', buffer: await p.screenshot() } : s.file);
    if (s.fill) await p.fill(s.fill[0], s.fill[1]);
    if (s.press) await p.press(s.press[0], s.press[1]);
    if (s.click) { if (S.mobile) await p.tap(s.click); else await p.click(s.click); }
    if (s.qr || s.saveimg || s.download) {
      if (!(await p.evaluate(() => !!window.jsQR))) await p.addScriptTag({ path: JSQR });
    }
    // read a QR back with jsQR, in the page: s.qr = the screen (the game's canvas); s.saveimg = the save overlay's picture;
    // s.download = tap that button and read the file the browser saved
    const readPng = b64 => p.evaluate(async b64 => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      return { w: c.width, h: c.height, data: r ? r.data : null };
    }, b64);
    if (s.qr) { await p.waitForTimeout(400); const r = await readPng((await p.screenshot()).toString('base64')); console.log('QR', s.name || '', JSON.stringify(r)); check(s, 'QR on screen', r.data); }
    if (s.saveimg) { const r = await p.evaluate(async () => {
      const el = document.querySelector('#cl-save img'), box = document.querySelector('#cl-save');
      if (!el || !box.classList.contains('on')) return { open: false };
      await el.decode();
      const c = document.createElement('canvas'); c.width = el.naturalWidth; c.height = el.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(el, 0, 0);
      const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      const rb = el.getBoundingClientRect(), cap = box.querySelector('p').textContent, btns = [...box.querySelectorAll('button')].map(b => { const q = b.getBoundingClientRect(); return [b.textContent, Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; });
      return { open: true, w: c.width, data: r ? r.data : null, shown: [Math.round(rb.x), Math.round(rb.y), Math.round(rb.width), Math.round(rb.height)], cap, btns, inner: [innerWidth, innerHeight] };
    }); console.log('SAVEIMG', s.name || '', JSON.stringify(r)); check(s, 'save overlay picture', r.open ? r.data : 'closed'); }
    if (s.download) {
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), S.mobile ? p.tap(s.download) : p.click(s.download)]);
      const path = OUT + S.name + '_dl.png'; await dl.saveAs(path);
      const r = await readPng(fs.readFileSync(path).toString('base64'));
      console.log('DOWNLOAD', dl.suggestedFilename(), JSON.stringify(r)); check(s, 'downloaded file', r.data);
    }
    if (s.eval) { await p.waitForTimeout(300); console.log('EVAL', s.name || '', JSON.stringify(await p.evaluate(s.eval))); }
    await p.waitForTimeout(s.wait || 1500);
    if (s.shot !== false) await shot(s.name);
  }
  const st = await (await fetch(BASE + '/__state')).json();
  console.log('state gold', st.gold, 'vip', st.vip, 'coins', st.coins);
  if (S.want_gold !== undefined) ok(st.gold === S.want_gold, 'gold in the saved state: ' + st.gold + ' (want ' + S.want_gold + ')');
  // want_state: {"mine.wear": ">0", "stocks.FARM.n": 2}: a path into the saved state and the number it must be (or ">n")
  for (const [path, want] of Object.entries(S.want_state || {})) {
    const got = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), st);
    const pass = typeof want === 'string' && want[0] === '>' ? Number(got) > Number(want.slice(1)) : got === want;
    ok(pass, 'saved state ' + path + ' = ' + JSON.stringify(got) + ' (want ' + want + ')');
  }
  console.log('LOGS', JSON.stringify(logs.slice(0, 20), null, 1));
  ok(!logs.some(l => /pageerror|SCRIPT ERROR/.test(l)), 'no script errors on the page');
  await b.close();
  console.log(bad ? 'GAMECHECK FAIL (' + bad + ')' : 'GAMECHECK PASS');
  process.exit(bad ? 1 : 0);
})();
