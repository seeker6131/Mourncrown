// The phone takes the game's graphics away (iPhone Safari does this when memory runs low, often after another app
// was used), in a real browser: node tools/web/lostctx.js <mobile|landscape|desktop>
// Expected: no English alert from the engine, a Thai notice that fits the screen with a finger-sized button, a
// report to the back office (/api/log), and the button loads the game again.
// Prints "LOSTCTX <device> PASS|FAIL". Needs the local server with STATIC=build/cbt on PORT.
const { chromium } = require('playwright');
const PORT = process.env.PORT || 8797;
const OUT = (process.env.OUT || '/tmp/citylife-web') + '/';
const mode = process.argv[2] || 'mobile';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const vp = mode === 'desktop' ? { width: 1280, height: 720 } : mode === 'landscape' ? { width: 915, height: 330 } : { width: 412, height: 860 };
  const c = await b.newContext(mode === 'desktop' ? { viewport: vp, deviceScaleFactor: 1 } : { viewport: vp, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await c.addInitScript(() => localStorage.setItem('mc_token', 'c'.repeat(64)));
  const p = await c.newPage();
  const dialogs = [], logs = [];
  let loads = 0;
  p.on('dialog', d => { dialogs.push(d.message()); d.dismiss(); });
  p.on('request', r => { if (r.url().includes('/api/log') && r.method() === 'POST') logs.push(r.postData() || ''); });
  p.on('load', () => loads++);
  await p.goto('http://127.0.0.1:' + PORT + '/?online=1');
  await p.waitForTimeout(28000);       // the game is up (its start screen is drawn by the engine too)
  const lost = await p.evaluate(() => {
    const gl = document.getElementById('canvas').getContext('webgl2');
    const ext = gl && gl.getExtension('WEBGL_lose_context');
    if (!ext) return 'no extension';
    ext.loseContext();
    return 'lost';
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + 'lostctx_' + mode + '.png' });
  const box = await p.evaluate(() => {
    const w = document.getElementById('cl-lost');
    if (!w) return null;
    const bt = w.querySelector('button').getBoundingClientRect(), pn = w.firstChild.getBoundingClientRect();
    return { text: w.innerText, btn: [bt.x + bt.width / 2, bt.y + bt.height / 2, bt.width, bt.height], panel: [pn.x, pn.y, pn.width, pn.height] };
  });
  console.log('lose:', lost, '| dialogs:', JSON.stringify(dialogs), '| notice:', JSON.stringify(box));
  const reported = logs.some(l => l.includes('webglcontextlost'));
  console.log('reported:', reported);
  const before = loads;
  if (box) { if (mode === 'desktop') await p.mouse.click(box.btn[0], box.btn[1]); else await p.touchscreen.tap(box.btn[0], box.btn[1]); }
  await p.waitForTimeout(8000);
  const after = await p.evaluate(() => ({ notice: !!document.getElementById('cl-lost'), canvas: !!document.getElementById('canvas') })).catch(() => ({}));
  console.log('reloaded:', loads > before, JSON.stringify(after));
  const fits = box && box.panel[0] >= 0 && box.panel[0] + box.panel[2] <= vp.width && box.panel[1] >= 0 && box.panel[1] + box.panel[3] <= vp.height;
  const ok = lost === 'lost' && dialogs.length === 0 && box && box.text.includes('ภาพเกมหลุด') && box.btn[3] >= 44 && fits
    && reported && loads > before && after.notice === false;
  console.log('LOSTCTX', mode, ok ? 'PASS' : 'FAIL');
  await b.close();
})();
