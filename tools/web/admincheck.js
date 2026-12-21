// The back office in Chromium: the top-up panel (Thunder key, the game's PromptPay account and its preview QR read back
// with jsQR, on/off, team gold) and the clothes form, as a phone with touch, a desktop, Windows Edge at 125 % and 150 %.
//   node tools/web/fakethunder.mjs
//   env WS_MODULE=<ws/wrapper.mjs> ADMIN=1 LINKED=1 THUNDER_BASE=http://127.0.0.1:8796/v2 node --no-warnings tools/localserver.mjs 8790
//   NODE_PATH=$(npm root -g):<dir with node_modules/jsqr> node tools/web/admincheck.js http://127.0.0.1:8790
// A fresh local server each run (the first screen size sets the key and the account up). Ends with TUCHECK PASS / FAIL.
const { chromium } = require('playwright');
const jsQR = require('jsqr');
const URL0 = process.argv[2], OUT = (process.env.OUT || '/tmp/citylife-admincheck') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
const GOOD = '0f1e2d3c-4b5a-4978-8a6b-5c4d3e2f1a0b';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
(async () => {
  const b = await chromium.launch();
  let first = true;
  for (const v of [{ name: 'phone', viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 },
                   { name: 'desk', viewport: { width: 1280, height: 860 } },
                   { name: 'edge125', viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25, userAgent: EDGE },
                   { name: 'edge150', viewport: { width: 1280, height: 620 }, deviceScaleFactor: 1.5, userAgent: EDGE }]) {
    const { name, ...opt } = v;
    const c = await b.newContext(opt);
    await c.addInitScript(t => localStorage.setItem('cl_admin_token', t), 'c'.repeat(64));
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    p.on('dialog', d => d.accept());
    const tap = async sel => name === 'phone' ? p.tap(sel) : p.click(sel);
    const fits = async (sel, what) => {
      const bbs = await p.$$eval(sel, els => els.filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.width, r.height]; }));
      const badOnes = bbs.filter(([x, w, h]) => x < -1 || x + w > v.viewport.width + 1 || h < 32);
      ok(bbs.length > 0 && badOnes.length === 0, `${name}: ${what} on screen and >= 32 px (${bbs.length}, bad ${JSON.stringify(badOnes.slice(0, 3))})`);
    };
    const noSideScroll = async what => ok(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1), `${name}: ${what}: no sideways scroll of the page`);
    await p.goto(URL0 + '/admin/'); await p.waitForSelector('#app:not([hidden])');
    await tap('.tabs [data-tab="topup"]');
    await p.waitForFunction(() => document.querySelector('#tu-state').textContent.trim() !== '');
    if (first) {
      ok(/ปิดอยู่/.test(await p.textContent('#tu-state')) && await p.isDisabled('#tu-toggle'), name + ': closed, cannot switch on without key/account -> ' + (await p.textContent('#tu-state')).trim());
      await p.fill('#th-key', GOOD); await tap('#th-save');
      await p.waitForFunction(() => /บันทึกแล้ว/.test(document.querySelector('#th-msg').textContent));
      ok(await p.isHidden('#tu-qr'), name + ': no preview QR before an account');
      // the account: PromptPay is a must (the QR is made from it); a too-short number is refused by the server
      await p.fill('#tu-bank', 'กสิกรไทย'); await p.fill('#tu-number', '12'); await p.fill('#tu-name', 'บจก. ไลฟ์ซิตี้ ทดสอบ');
      await tap('#tu-save');
      await p.waitForFunction(() => /พร้อมเพย์/.test(document.querySelector('#tu-form-msg').textContent));
      ok(true, name + ': no PromptPay: refused');
      await p.fill('#tu-pp', '0812345678');
      await tap('#tu-save');
      await p.waitForFunction(() => /สั้นเกินไป/.test(document.querySelector('#tu-form-msg').textContent));
      ok(true, name + ': short account number refused');
      await p.fill('#tu-number', '123-4-56789-0');
      await tap('#tu-save');
      await p.waitForFunction(() => /บันทึกแล้ว/.test(document.querySelector('#tu-form-msg').textContent));
      await p.waitForSelector('#tu-qr:not([hidden])');
      await p.waitForFunction(() => !document.querySelector('#tu-toggle').disabled);
      await tap('#tu-toggle');
      await p.waitForFunction(() => /เปิดให้เติมอยู่/.test(document.querySelector('#tu-state').textContent));
      ok(await p.textContent('#tu-toggle') === 'ปิดการเติม', name + ': switched on');
      first = false;
    } else {
      await p.waitForFunction(() => /เปิดให้เติมอยู่/.test(document.querySelector('#tu-state').textContent));
      ok(await p.inputValue('#tu-number') === '123-4-56789-0' && await p.inputValue('#tu-name') === 'บจก. ไลฟ์ซิตี้ ทดสอบ', name + ': account shown in the form');
    }
    // the preview QR: scans to the PromptPay text without an amount (read back with jsQR from the page's pixels)
    const px = await p.$eval('#tu-qr-c', c => { const g = c.getContext('2d'); return { w: c.width, h: c.height, d: Array.from(g.getImageData(0, 0, c.width, c.height).data) }; });
    const got = jsQR(Uint8ClampedArray.from(px.d), px.w, px.h);
    ok(got && got.data === '00020101021129370016A000000677010111011300668123456785802TH530376463045D82', name + ': preview QR scans to the PromptPay (no amount) -> ' + (got && got.data));
    const qb = await p.$eval('#tu-qr-c', c => { const r = c.getBoundingClientRect(); return [r.x, r.width]; });
    ok(qb[1] >= 150 && qb[0] >= 0 && qb[0] + qb[1] <= v.viewport.width, name + ': preview QR big and on screen ' + JSON.stringify(qb));
    // the team grant
    await p.fill('#tu-g-id', '1'); await p.fill('#tu-g-gold', '50'); await p.fill('#tu-g-note', 'ทดสอบเติมให้ ' + name);
    await tap('#tu-g-go');
    await p.waitForFunction(n => document.querySelector('#tu-list').textContent.includes('ทดสอบเติมให้ ' + n), name);
    ok(/ทีมงาน #1/.test(await p.textContent('#tu-list')) && await p.inputValue('#tu-g-gold') === '', name + ': team grant in the list');
    await p.fill('#tu-g-id', '1'); await p.fill('#tu-g-gold', '5'); await p.fill('#tu-g-note', '');
    await tap('#tu-g-go');
    await p.waitForFunction(() => /เหตุผล/.test(document.querySelector('#toast').textContent));
    ok(true, name + ': no reason, not sent');
    await fits('#tu-form input, #tu-save, #tu-toggle, #tu-grant input, #tu-grant select, #tu-g-go, #th-save, #th-test', 'top-up controls');
    await noSideScroll('top-up');
    await p.screenshot({ path: OUT + 'tu_' + name + '.png', fullPage: true });
    // the clothes form
    await tap('.tabs [data-tab="clothes"]');
    await p.waitForFunction(() => document.querySelectorAll('#cl-list .pc').length > 0);
    ok(await p.$$eval('#cl-list .pc', e => e.length) === 85, name + ': 85 pieces');
    const imgsOk = await p.$$eval('#cl-list .pc img', els => Promise.all(els.slice(0, 12).map(i => i.complete ? i.naturalWidth : new Promise(r => { i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); }))));
    ok(imgsOk.every(w => w > 0), name + ': piece pictures load ' + imgsOk.join(','));
    await tap('#cl-slot button[data-v="top"]');
    ok(await p.$$eval('#cl-list .pc', e => e.length) === 22, name + ': tops only (22)');
    await fits('#cl-list .pc select, #cl-list .pc input[data-k="2"], #cl-slot button', 'clothes controls');
    await noSideScroll('clothes');
    await p.screenshot({ path: OUT + 'cl_' + name + '.png' });
    // a coin top -> VIP boutique for gold, price 59, save
    const id = await p.$eval('#cl-list .pc:not(.vip):not(.off)', e => e.dataset.id);
    const card = `#cl-list .pc[data-id="${id}"]`;
    await p.selectOption(card + ' select[data-k="1"]', 'gold');
    ok(await p.isVisible('#cl-bar') && /แก้ไว้ 1 ชิ้น/.test(await p.textContent('#cl-bar-n')), name + ': unsaved bar shows');
    ok(await p.$eval(card, e => e.classList.contains('edited') && e.classList.contains('vip')), name + ': card marked edited, VIP');
    await p.fill(card + ' input[data-k="2"]', '59'); await p.press(card + ' input[data-k="2"]', 'Tab');
    ok(await p.inputValue(card + ' input[data-k="2"]') === '59', name + ': price typed');
    await p.screenshot({ path: OUT + 'cl_' + name + '_edit.png' });
    await fits('#cl-save, #cl-undo', 'save bar');
    await tap('#cl-save');
    await p.waitForFunction(() => document.querySelector('#cl-bar').hidden);
    ok(/1 ชิ้น/.test(await p.textContent('#cl-count')), name + ': saved, 1 piece changed -> ' + (await p.textContent('#cl-count')).trim());
    const pub = await p.evaluate(() => fetch('/api/clothes').then(r => r.json()));
    ok(JSON.stringify(pub.over[id]) === JSON.stringify(pub.over[id] && [pub.over[id][0], 'gold', 59]), name + ': the game sees it ' + JSON.stringify(pub.over[id]));
    // back to default
    await tap(card + ' [data-reset]');
    await tap('#cl-save');
    await p.waitForFunction(() => document.querySelector('#cl-bar').hidden);
    ok(/0 ชิ้น/.test(await p.textContent('#cl-count')), name + ': back to default');
    // search
    await tap('#cl-slot button[data-v=""]');
    await p.fill('#cl-q', 'ผม');
    ok(await p.$$eval('#cl-list .pc', e => e.length) === 8, name + ': search finds the 8 named ผม');
    ok(errs.length === 0, name + ': no page errors ' + errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(bad ? 'TUCHECK FAIL ' + bad : 'TUCHECK PASS');
})();
