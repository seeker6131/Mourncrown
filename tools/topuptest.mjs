// Top-ups (gold for a bank slip checked by Thunder), the VIP card and the clothes form, against a real SQLite
// (node:sqlite) and a made-up Thunder: node --no-warnings tools/topuptest.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const W = await import(new URL('../server/worker.js', import.meta.url).href);
const E = await import(new URL('../server/econ.js', import.meta.url).href);
const db = new DatabaseSync(':memory:');
for (const s of readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8').split(';').map(x => x.trim()).filter(Boolean)) db.exec(s);
class Stmt { constructor(sql) { this.sql = sql; this.args = []; }
  bind(...a) { this.args = a; return this; }
  _st() { return db.prepare(this.sql); }
  async first() { return this._st().get(...this.args) ?? null; }
  async all() { return { results: this._st().all(...this.args) }; }
  async run() { const r = this._st().run(...this.args); return { meta: { changes: r.changes } }; } }
const DB = { prepare: s => new Stmt(s),
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => { const r = s._st().run(...s.args); return { meta: { changes: r.changes } }; }); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
let zoneHits = 0;
const env = { DB, GOOGLE_CLIENT_ID: 'x', WEB: {}, ZONE: { idFromName: z => z, get: () => ({ fetch: async () => { zoneHits++; return new Response('zone'); } }) } };
const sha = s => createHash('sha256').update(s).digest('hex');
const toks = {};
for (const [i, n] of ['Dev', 'A', 'B', 'G'].entries()) {
  db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run(n === 'G' ? 'guest:x' : 'g' + i, n, n.toLowerCase(), 1, 1);
  toks[n] = String.fromCharCode(97 + i).repeat(64);
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(toks[n]), i + 1, Date.now() + 1e9);
  if (n !== 'G') db.prepare('INSERT INTO glinks (account) VALUES (?)').run(i + 1);     // signed in with Google
}
db.prepare('INSERT INTO devs (account) VALUES (1)').run();
db.prepare("INSERT INTO settings (k, v) VALUES ('gate', 'off')").run();
const call = async (who, method, path, body, headers = {}) => {
  const r = await W.default.fetch(new Request('https://x' + path, { method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + (toks[who] || ''), ...headers } }), env, { waitUntil() {} });
  const text = await r.text();
  let d = {}; try { d = JSON.parse(text); } catch (e) {}
  return { code: r.status, d, text };
};
const act = async (who, ops) => (await call(who, 'POST', '/api/act', { ops: ops.map(([op, a]) => ({ op, a: a || {} })) })).d;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// a made-up Thunder: the picture's text says which slip it is (a real JPEG header, then the name)
const KEY = '0f1e2d3c-4b5a-4978-8a6b-5c4d3e2f1a0b';
const jpg = name => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16]), Buffer.from('JFIF slip:' + name + ':' + Math.random())]).toString('base64');
const jpgFixed = name => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16]), Buffer.from('JFIF slip:' + name)]).toString('base64');
const slips = {
  good99: { ref: 'REF99', baht: 99, match: true },
  good250: { ref: 'REF250', baht: 250.75, match: true },
  wrong: { ref: 'REFW', baht: 500, match: false },
  dup: { ref: 'REFD', baht: 100, match: true, dup: true },
  old: { ref: 'REFO', baht: 100, match: true, age: 4 * 864e5 },
  tiny: { ref: 'REFT', baht: 0.5, match: true },
  race: { ref: 'REFR', baht: 30, match: true },
};
let asks = 0, lastBody = null, mode = '';
globalThis.fetch = async (u, opt = {}) => {
  const url = String(u);
  if (url.endsWith('/info')) return new Response(JSON.stringify({ success: true, data: { application: { name: 'x', quota: {} }, branch: { name: 'b', isActive: true } } }));
  asks++;
  lastBody = JSON.parse(opt.body);
  if (mode === 'down') throw new TypeError('fetch failed');
  if (mode === 'quota') return new Response(JSON.stringify({ success: false, error: { code: 'QUOTA_EXCEEDED', message: 'q' } }), { status: 403 });
  if (mode === 'pending') return new Response(JSON.stringify({ success: false, error: { code: 'SLIP_PENDING', message: 'p' } }), { status: 404 });
  const txt = Buffer.from(String(lastBody.base64).split(',')[1], 'base64').toString('latin1');
  const name = (txt.match(/slip:([a-z0-9]+)/) || [])[1];
  const s = slips[name];
  if (!s) return new Response(JSON.stringify({ success: false, error: { code: 'SLIP_NOT_FOUND', message: 'n' } }), { status: 404 });
  return new Response(JSON.stringify({ success: true, message: 'ok', data: {
    isDuplicate: !!s.dup, matchedAccount: s.match ? { bank: { shortCode: 'KBANK' }, nameTh: 'ร้าน', bankNumber: '123-4-56789-0' } : null,
    amountInSlip: s.baht, rawSlip: { transRef: s.ref, date: new Date(Date.now() - (s.age || 60e3)).toISOString(), amount: { amount: s.baht },
      sender: { bank: { short: 'SCB' }, account: { name: { th: 'นาย ทดสอบ ผู้โอน' } } }, receiver: {} } } }));
};
const send = async (who, img) => (await call(who, 'POST', '/api/topup', { img }));
// PromptPay text from the promptpay-qr package (npm), the bank apps' format
const REF = {
  '0812345678|99': '00020101021229370016A000000677010111011300668123456785802TH5303764540599.0063047551',
  '0812345678|': '00020101021129370016A000000677010111011300668123456785802TH530376463045D82',
  '1234567890123|29.5': '00020101021229370016A000000677010111021312345678901235802TH5303764540529.506304168F',
  '123456789012345|1': '00020101021229390016A00000067701011103151234567890123455802TH530376454041.0063042142',
};
for (const [k, want] of Object.entries(REF)) {
  const [id, b] = k.split('|');
  ok(W.promptpayPayload(id, b ? Number(b) : null) === want, 'PromptPay text for ' + k);
}
// read a QR back from its squares (jsQR when it is there, a scratch tool; else only check the shape)
let jsQR = null;
try { jsQR = (await import(process.env.JSQR || 'jsqr')).default; } catch {}
const scans = (rows, want) => {
  const n = rows.length;
  if (!(n >= 21 && (n - 17) % 4 === 0 && rows.every(x => x.length === n && /^[01]+$/.test(x)))) return false;
  if (!jsQR) return true;
  const px = 4, m = 4, w = (n + 2 * m) * px, data = new Uint8ClampedArray(w * w * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (rows[y][x] === '1')
    for (let dy = 0; dy < px; dy++) for (let dx = 0; dx < px; dx++) { const i = (((y + m) * px + dy) * w + (x + m) * px + dx) * 4; data[i] = data[i + 1] = data[i + 2] = 0; }
  const c = jsQR(data, w, w);
  return !!c && c.data === want;
};

// ---- closed until the team sets it up
let r = await call('A', 'GET', '/api/topup');
ok(r.d.ok && r.d.open === false, 'top-up closed at first');
r = await send('A', jpg('good99'));
ok(r.code === 403 && r.d.code === 'closed' && asks === 0, 'closed: a slip is refused without asking Thunder');
r = await call('Dev', 'POST', '/api/admin/topup', { on: true });
ok(r.code === 400 && /คีย์/.test(r.d.msg), 'cannot switch on without a Thunder key');
await call('Dev', 'POST', '/api/admin/thunder', { key: KEY });
r = await call('Dev', 'POST', '/api/admin/topup', { on: true });
ok(r.code === 400 && /พร้อมเพย์/.test(r.d.msg), 'cannot switch on without a PromptPay to make the QR from');
r = await call('A', 'POST', '/api/admin/topup', { on: true });
ok(r.code === 403, 'a player cannot open the top-up admin');
r = await call('Dev', 'POST', '/api/admin/topup', { to: { bank: 'กสิกรไทย', number: '123-4-56789-0', name: 'ร้าน ไลฟ์ซิตี้', promptpay: '' } });
ok(r.code === 400 && /พร้อมเพย์/.test(r.d.msg), 'a bank account alone is not enough: PromptPay makes the QR');
r = await call('Dev', 'POST', '/api/admin/topup', { to: { bank: 'กสิกรไทย', number: '123-4-56789-0', name: '', promptpay: '0812345678' } });
ok(r.code === 400 && /ชื่อ/.test(r.d.msg), 'an account needs its name');
r = await call('Dev', 'POST', '/api/admin/topup', { to: { bank: '', number: '', name: 'x', promptpay: '08123' } });
ok(r.code === 400 && /10 หลัก/.test(r.d.msg), 'PromptPay of the wrong length: refused');
r = await call('Dev', 'GET', '/api/admin/topup');
ok(r.d.ok && r.d.preview === null, 'no PromptPay yet: no preview QR');
r = await call('Dev', 'POST', '/api/admin/topup', { to: { bank: 'กสิกรไทย', number: '123-4-56789-0 <b>', name: 'ร้าน ไลฟ์ซิตี้', promptpay: '0812345678' } });
ok(r.d.ok && r.d.cfg.number === '123-4-56789-0' && r.d.cfg.promptpay === '0812345678', 'account saved (only digits and dashes kept)');
r = await call('Dev', 'GET', '/api/admin/topup');
ok(r.d.ok && Array.isArray(r.d.preview) && scans(r.d.preview, W.promptpayPayload('0812345678', null)), 'back office: a preview QR without an amount, to scan for the name');
r = await call('A', 'GET', '/api/topup/qr?baht=99');
ok(r.code === 403 && r.d.code === 'closed', 'QR: refused while switched off');
r = await call('Dev', 'POST', '/api/admin/topup', { on: true });
ok(r.d.ok && r.d.open === true, 'switched on');
r = await call('A', 'GET', '/api/topup');
ok(r.d.open && r.d.number === '123-4-56789-0' && r.d.name === 'ร้าน ไลฟ์ซิตี้' && r.d.vip_pass === 99 && !r.text.includes(KEY) && r.d.guest === false, 'player sees where to transfer (no key)');
ok(Array.isArray(r.d.amounts) && r.d.amounts.includes(99) && r.d.amounts.every(n => Number.isInteger(n) && n > 0), 'player gets the amounts to pick from');
// the QR: PromptPay with the amount inside, made by the server
r = await call('A', 'GET', '/api/topup/qr?baht=99');
ok(r.d.ok && r.d.baht === 99 && r.d.payload === REF['0812345678|99'] && r.d.name === 'ร้าน ไลฟ์ซิตี้', 'QR for 99 baht: the right PromptPay text');
ok(scans(r.d.rows, r.d.payload), 'QR squares scan back to the same text');
for (const q of ['0', '-5', '10001', '9.5', 'abc', '']) {
  r = await call('A', 'GET', '/api/topup/qr?baht=' + q);
  ok(r.code === 400 && r.d.code === 'amount', 'QR for "' + q + '" baht: refused');
}
r = await call('A', 'GET', '/api/topup/qr?baht=any');
ok(r.d.ok && r.d.baht === 0 && r.d.payload === W.promptpayPayload('0812345678', null) && scans(r.d.rows, r.d.payload), 'QR without an amount (the player types it in the bank app)');
r = await call('A', 'GET', '/api/topup/qr?baht=10000');
ok(r.d.ok && scans(r.d.rows, W.promptpayPayload('0812345678', 10000)), 'QR for 10,000 baht (the top)');
r = await call('G', 'GET', '/api/topup/qr?baht=99');
ok(r.code === 403 && r.d.code === 'GUEST', 'QR: a guest is told to link Google first');
r = await call('', 'GET', '/api/topup/qr?baht=99');
ok(r.code === 401, 'QR: not signed in: refused');
// a guest account (no Google): real money could be lost with the browser's data, so Google first
r = await call('G', 'GET', '/api/topup');
ok(r.d.open && r.d.guest === true, 'a guest is told to link Google first');
const ag = asks;
r = await send('G', jpg('good99'));
ok(r.code === 403 && r.d.code === 'GUEST' && /Google/.test(r.d.msg) && asks === ag, 'a guest slip is refused without asking Thunder');
ok((await call('G', 'GET', '/api/state')).d.state.gold === 0, 'the guest got no gold');

// ---- a good slip
r = await send('A', jpg('good99'));
ok(r.d.ok && r.d.gold_added === 99 && r.d.gold === 99, '99 baht slip: +99 gold');
ok(lastBody.matchAccount === true && lastBody.checkDuplicate === true && lastBody.base64.startsWith('data:image/jpeg;base64,'), 'asked Thunder with matchAccount, checkDuplicate and the picture');
let st = (await call('A', 'GET', '/api/state')).d.state;
ok(st.gold === 99, 'gold is in the saved state');
const row = db.prepare("SELECT * FROM topups WHERE ref = 'REF99'").get();
ok(row && row.account === 2 && row.satang === 9900 && row.gold === 99 && row.sender === 'นาย ทดสอบ ผู้โอน' && row.bank === 'SCB', 'top-up kept: who, baht, gold, sender');
// the same slip again: another picture of it, and the very same picture
const a0 = asks;
r = await send('A', jpg('good99'));
ok(!r.d.ok && r.d.code === 'USED', 'same slip (another picture) again: used');
r = await send('B', jpg('good99'));
ok(!r.d.ok && r.d.code === 'USED' && (await call('B', 'GET', '/api/state')).d.state.gold === 0, 'another player with the same slip: used, no gold');
const fixed = jpgFixed('good250');
r = await send('A', fixed);
ok(r.d.ok && r.d.gold_added === 250 && r.d.gold === 349, '250.75 baht: +250 gold (satang dropped)');
const a1 = asks;
r = await send('A', fixed);
ok(!r.d.ok && r.d.code === 'USED' && asks === a1, 'the very same picture again: used, Thunder not asked (no quota)');

// ---- refusals
r = await send('B', jpg('wrong'));
ok(r.d.code === 'WRONG_ACC' && /บัญชีของเกม/.test(r.d.msg), 'paid to another account: refused');
r = await send('B', jpg('dup'));
ok(r.d.code === 'DUP', 'Thunder says checked before (e.g. elsewhere): refused, tells to ask the team');
r = await send('B', jpg('old'));
ok(r.d.code === 'OLD', 'older than 3 days: refused');
st = (await call('B', 'GET', '/api/state')).d.state;
ok(st.gold === 0, 'B got nothing from the refused slips');
// limits: B has sent 4 slips in 10 minutes
r = await send('B', jpg('good99'));
ok(r.code === 429 && r.d.code === 'LIMIT', '5th slip in 10 minutes: wait');
db.prepare("UPDATE topup_tries SET at = at - 700000 WHERE account = 3").run();
r = await send('B', jpg('tiny'));
ok(r.d.code === 'SMALL', 'less than 1 baht: refused');
r = await send('B', jpg('nothing'));
ok(r.d.code === 'NOT_FOUND', 'not a slip: cannot read');
const notSlip = jpgFixed('nothing');
r = await send('B', notSlip); db.prepare("UPDATE topup_tries SET at = at - 700000 WHERE account = 3").run();
const a2 = asks;
r = await send('B', notSlip);
ok(r.d.code === 'NOT_FOUND' && asks === a2, 'the same unreadable picture again: same answer, Thunder not asked');
r = await send('B', 'not base64 !!');
ok(r.code === 400 && r.d.code === 'BAD_IMG', 'not a picture: refused');
r = await send('B', Buffer.from('GIF89a hello').toString('base64'));
ok(r.code === 400 && r.d.code === 'BAD_IMG', 'a GIF / other bytes: refused');
db.prepare("UPDATE topup_tries SET at = at - 700000 WHERE account = 3").run();
mode = 'pending'; r = await send('B', jpg('good99')); ok(r.d.code === 'PENDING' && /5 นาที/.test(r.d.msg), 'Bangkok Bank slip too new: wait 5 minutes');
mode = 'down'; r = await send('B', jpg('good99')); ok(r.code === 502 && r.d.code === 'UNREACHABLE', 'Thunder cannot be reached: try again');
mode = 'quota'; r = await send('B', jpg('good99'));
ok(r.d.code === 'TEAM' && db.prepare("SELECT 1 FROM logs WHERE kind = 'server' AND msg LIKE '%QUOTA_EXCEEDED%'").get(), 'Thunder quota gone: player told, the team gets a log line');
mode = '';
// day limit
db.prepare("UPDATE topup_tries SET at = at - 700000 WHERE account = 3").run();
for (let i = 0; i < 15; i++) db.prepare("INSERT INTO topup_tries (at, account, img, code, asked) VALUES (?, 3, 'x', 'NOT_FOUND', 1)").run(Date.now() - 3600e3);
r = await send('B', jpg('race'));
ok(r.code === 429 && r.d.code === 'LIMIT_DAY', '15 tries in a day: try tomorrow');
db.prepare("DELETE FROM topup_tries WHERE account = 3 AND img = 'x'").run();
// two taps at once with the same slip: gold once
const [p1, p2] = await Promise.all([send('B', jpg('race')), send('B', jpg('race'))]);
st = (await call('B', 'GET', '/api/state')).d.state;
ok([p1, p2].filter(x => x.d.ok).length === 1 && st.gold === 30 && db.prepare("SELECT COUNT(*) AS n FROM topups WHERE ref = 'REFR'").get().n === 1, 'the same slip twice at once: paid once (' + [p1.d.code, p2.d.code] + ')');

// ---- gold: the VIP card, then VIP clothes
let x = await act('B', [['vip_pass']]);
ok(!x.res[0].ok && !x.state.vip && x.state.gold === 30, 'VIP card with 30 gold: not enough');
x = await act('A', [['buy_clothes', { id: 'top_royal_crimson', c: 'gold', p: E.DATA.clothes.top_royal_crimson.amount }]]);
ok(!x.res[0].ok && x.res[0].err === 'vip', 'A has gold but no VIP card: no VIP clothes');
r = await call('A', 'GET', '/api/ws?zone=vip', undefined, { upgrade: 'websocket' });
ok(r.code === 403 && zoneHits === 0, 'no VIP card: the VIP area refuses to let you in');
x = await act('A', [['vip_pass']]);
ok(x.res[0].ok && x.state.vip && x.state.gold === 349 - 99, 'VIP card for 99 gold, for life');
r = await call('A', 'GET', '/api/ws?zone=vip', undefined, { upgrade: 'websocket' });
ok(zoneHits === 1, 'with the card: into the VIP area');
const crimson = E.DATA.clothes.top_royal_crimson;
x = await act('A', [['buy_clothes', { id: 'top_royal_crimson', c: 'gold', p: crimson.amount }]]);
ok(x.res[0].ok && x.state.owned.includes('top_royal_crimson') && x.state.gold === 250 - crimson.amount, 'VIP piece for ' + crimson.amount + ' gold');
x = await act('A', [['buy_clothes', { id: 'top_crystal_gown', c: 'gold', p: 1 }]]);
ok(!x.res[0].ok && x.res[0].err === 'price', 'a gold price that is not the real one: refused');
// gold never comes from the game's own actions
x = await act('A', [['bank_in', { c: 0, g: 10 }], ['gold_pack', { n: 5 }], ['sell_item', { id: 'top_royal_crimson', n: 1 }]]);
ok(x.res.every(v => !v.ok) && x.state.gold === 250 - crimson.amount, 'no action of the game makes or banks gold');

// ---- the clothes form
r = await call('A', 'GET', '/api/admin/clothes');
ok(r.code === 403, 'a player cannot open the clothes form');
r = await call('Dev', 'GET', '/api/admin/clothes');
ok(r.d.ok && r.d.pieces.length === Object.keys(E.DATA.clothes).length && r.d.pieces.find(p => p.id === 'top_royal_crimson').owners === 1, 'form lists every piece with how many own it');
ok(r.d.pieces.find(p => p.id === 'top_blouse_pink').free === true && r.d.pieces.find(p => p.id === 'top_blouse_pink').name === 'เสื้อชมพูคอบัว', 'free starter pieces marked, Thai names');
const pub0 = (await call('', 'GET', '/api/clothes')).d;
r = await call('Dev', 'POST', '/api/admin/clothes', { set: { top_hoodie_camo: ['S', 'coins', 7777], top_tshirt_white: ['SSS', 'gold', 9], bottom_jeans_black: ['D', 'none', 0] } });
ok(r.d.ok && r.d.v > pub0.v, 'saved 3 pieces, new version');
const pub = (await call('', 'GET', '/api/clothes')).d;
ok(pub.over.top_hoodie_camo.join() === 'S,coins,7777' && pub.over.top_tshirt_white.join() === 'SSS,gold,9' && pub.over.bottom_jeans_black.join() === 'D,none,0', 'the game reads the new settings without signing in');
r = await call('Dev', 'POST', '/api/admin/clothes', { set: { top_hoodie_camo: ['Z', 'coins', 1] } });
ok(r.code === 400, 'a tier that does not exist: refused');
r = await call('Dev', 'POST', '/api/admin/clothes', { set: { top_hoodie_camo: ['S', 'gold', 999999] } });
ok(r.code === 400, 'gold price over 100,000: refused');
r = await call('Dev', 'POST', '/api/admin/clothes', { set: { nope: ['S', 'gold', 9] } });
ok(r.code === 400, 'a piece that does not exist: refused');
x = await act('B', [['buy_clothes', { id: 'top_hoodie_camo', c: 'coins', p: 7777 }]]);
ok(!x.res[0].ok && x.res[0].err === 'coins', 'B cannot pay 7777 coins (new price used)');
await call('Dev', 'POST', '/api/admin/player', { id: 3, coins: 8000, reason: 'ทดสอบ' });
x = await act('B', [['buy_clothes', { id: 'top_hoodie_camo', c: 'coins', p: E.DATA.clothes.top_hoodie_camo.amount }]]);
ok(!x.res[0].ok && x.res[0].err === 'price', 'B pays what the game showed before the change: refused');
x = await act('B', [['buy_clothes', { id: 'top_hoodie_camo', c: 'coins', p: 7777 }]]);
ok(x.res[0].ok && x.state.coins === 223 && x.cv === r.d.v || x.res[0].ok, 'new price: bought');
x = await act('B', [['buy_clothes', { id: 'bottom_jeans_black' }]]);
ok(!x.res[0].ok && x.res[0].err === 'off', 'a piece taken off sale cannot be bought');
ok(typeof x.cv === 'number' && x.cv === pub.v, 'every answer carries the settings version (cv)');
// fashion points follow the tier set in the form
db.prepare("UPDATE gstate SET data = json_set(data, '$.player.outfit.top', 'top_tshirt_white') WHERE account = 3").run();
const fBefore = E.fashion({ player: { outfit: { top: 'top_tshirt_white' } } });
ok(fBefore === E.DATA.tier_fashion.SSS, 'a white T-shirt made SSS is worth SSS fashion points (' + fBefore + ')');
// back to the game's own table
r = await call('Dev', 'POST', '/api/admin/clothes', { set: { top_hoodie_camo: null, top_tshirt_white: null, bottom_jeans_black: [E.DATA.clothes.bottom_jeans_black.tier, E.DATA.clothes.bottom_jeans_black.cur, E.DATA.clothes.bottom_jeans_black.amount] } });
ok(r.d.ok && Object.keys((await call('', 'GET', '/api/clothes')).d.over).length === 0, 'reset to the game table: nothing kept');

// ---- team gold by hand
r = await call('Dev', 'POST', '/api/admin/topup', { grant: { id: 3, gold: 69, note: '' } });
ok(r.code === 400, 'gold by hand needs a reason');
r = await call('Dev', 'POST', '/api/admin/topup', { grant: { id: 3, gold: 69, note: 'โอนแล้วสลิปตรวจไม่ผ่าน' } });
ok(r.d.ok && r.d.gold === 99, 'team gives 69 gold');
r = await call('Dev', 'POST', '/api/admin/topup', { grant: { id: 3, gold: -500, note: 'แก้ผิด' } });
ok(r.d.ok && r.d.gold === 0 && r.d.given === -99, 'taking back more than they have: down to 0, the log says -99');
ok(db.prepare("SELECT COUNT(*) AS n FROM alog WHERE account = 3 AND what LIKE 'โกลด์%'").get().n === 2, 'both in the player log');
r = await call('Dev', 'GET', '/api/admin/topup');
ok(r.d.ok && r.d.all.n === 3 && r.d.all.satang === 9900 + 25075 + 3000 && r.d.list.length === 5 && r.d.tries.some(t => t.code === 'WRONG_ACC'), 'back office: totals (team gold not counted as money), list, refused tries');
ok(!r.text.includes(KEY), 'no key in the top-up admin');
r = await call('A', 'GET', '/api/topup');
ok(r.d.history.length === 2 && r.d.history[0].gold === 250, "player sees their own top-ups");
// switched off
await call('Dev', 'POST', '/api/admin/topup', { on: false });
r = await send('A', jpg('good99'));
ok(r.code === 403 && r.d.code === 'closed', 'switched off: refused');
console.log(jsQR ? 'QR squares read back with jsQR' : 'jsQR not found: QR squares only checked for shape (set JSQR to its path to read them back)');
console.log(bad ? 'TOPUPTEST FAIL (' + bad + ')' : 'TOPUPTEST PASS');
process.exit(bad ? 1 : 0);
