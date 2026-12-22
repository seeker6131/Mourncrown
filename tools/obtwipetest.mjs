// The server closed between the closed and the open beta (ปิดเซิร์ฟ) and the back office's closed-beta wipe
// (ล้างข้อมูล CBT), against a real SQLite (node:sqlite) with a made-up clock: node --no-warnings tools/obtwipetest.mjs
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
// the clock: Thai time is UTC+7
let NOW = 0;
const thai = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 7, mi);
Date.now = () => NOW;
NOW = thai(2026, 12, 20, 12);
const OBT = thai(2027, 1, 1), FROM = thai(2026, 12, 31);
const toks = {};
// Dev (team), B and C play the closed beta, N signs up after the open beta began
for (const [i, n] of ['Dev', 'B', 'C', 'N'].entries()) {
  db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g' + i, n, n.toLowerCase(), n === 'N' ? OBT + 3600e3 : thai(2026, 12, 20), 1);
  toks[n] = String.fromCharCode(97 + i).repeat(64);
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(toks[n]), i + 1, OBT + 365 * 864e5);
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
const stateOf = id => JSON.parse(db.prepare('SELECT data FROM gstate WHERE account = ?').get(id).data);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// ---- buying with gold is remembered (it survives the wipe), with coins it is not
{
  const s = E.fresh(NOW);
  s.vip = true; s.gold = 500; s.coins = 99999;
  const coinPiece = Object.entries(E.DATA.clothes).find(([id, c]) => c.cur === 'coins' && !s.owned.includes(id))[0];
  const goldPiece = Object.entries(E.DATA.clothes).find(([id, c]) => c.cur === 'gold' && !s.owned.includes(id))[0];
  const a = E.act(s, 'buy_clothes', { id: goldPiece }, { now: NOW, ev: [] });
  const b = E.act(s, 'buy_clothes', { id: coinPiece }, { now: NOW, ev: [] });
  ok(a.ok && b.ok && s.owned.includes(goldPiece) && s.owned.includes(coinPiece), 'bought a gold piece and a coin piece');
  ok(JSON.stringify(s.paid) === JSON.stringify([goldPiece]), 'only the gold piece is in paid -> ' + JSON.stringify(s.paid));
}

// ---- the closed beta: everyone plays; B and C build up a game
let r = await call('B', 'GET', '/api/me');
ok(r.code === 200, '20 Dec: B plays -> ' + r.code);
r = await call('', 'GET', '/api/config');
ok(r.d.maint && r.d.maint.closed === false && r.d.maint.msg === '', '20 Dec: config says open -> ' + JSON.stringify(r.d.maint));
await call('C', 'GET', '/api/me');
await call('Dev', 'GET', '/api/me');
const goldPiece = 'top_royal_crimson', coinPiece = 'top_hawaii_orange';   // neither is a free piece
{
  const s = stateOf(2);
  Object.assign(s, { coins: 54321, bank_c: 7000, gold: 120, bank_g: 30, vip: true, social: 44, tints: [0, 3, 5], onboarded: true,
    friends: { 'มะปราง': 9 }, storage: { fish_tilapia: 12, crop_corn: 4 }, paid: [goldPiece, 'nonsense_piece'] });
  s.owned.push(goldPiece, coinPiece);
  s.player = { ...s.player, sex: 'female', name: 'น้องบี', outfit: { ...s.player.outfit, top: coinPiece } };
  s.citizen = { no: 'MC-1234-5678', day: 6 };
  db.prepare('UPDATE gstate SET data = ?, ver = ver + 1 WHERE account = 2').run(JSON.stringify(s));
}
const ins = db.prepare('INSERT INTO bank_log (op, account, kind, coins, gold, fee_coins, fee_gold, at, posted, applied) VALUES (?,?,?,?,?,?,?,?,1,1)');
ins.run('b-coins', 2, 'in', 7000, 0, 0, 0, thai(2026, 12, 26));
ins.run('b-gold', 2, 'in', 0, 30, 0, 0, thai(2026, 12, 27));
db.prepare('INSERT INTO flike (account, other, day, week, at) VALUES (?,?,?,?,?)').run(3, 2, 1, 1, thai(2026, 12, 28));
db.prepare('INSERT INTO pfriend (account, other, since) VALUES (2, 3, 1), (3, 2, 1)').run();

// ---- 31 Dec: closed by itself, until the open beta
NOW = thai(2026, 12, 31, 10);
r = await call('B', 'GET', '/api/me');
ok(r.code === 403 && r.d.error === 'maint' && r.d.until === OBT && r.d.msg, '31 Dec: B gets the notice, open again at the open beta -> ' + JSON.stringify(r.d));
r = await call('B', 'POST', '/api/act', { ops: [{ op: 'tick', a: {} }] });
ok(r.code === 403 && r.d.error === 'maint', '31 Dec: B cannot act -> ' + r.code);
r = await call('B', 'GET', '/api/ws?zone=plaza', undefined, { upgrade: 'websocket' });
ok(r.code === 403 && zoneHits === 0, '31 Dec: B cannot join a zone -> ' + r.code);
r = await call('B', 'POST', '/api/cbt/apply', {});
ok(r.code === 403 && r.d.error === 'maint', '31 Dec: no applying either -> ' + r.code);
r = await call('', 'GET', '/api/config');
ok(r.d.maint.closed === true && r.d.maint.until === OBT, '31 Dec: config says closed until the open beta -> ' + JSON.stringify(r.d.maint));
r = await call('Dev', 'GET', '/api/me');
ok(r.code === 200, '31 Dec: the team still plays -> ' + r.code);
r = await call('B', 'GET', '/api/admin/maint');
ok(r.code === 403, 'a player cannot open the server switch -> ' + r.code);
r = await call('B', 'POST', '/api/admin/wipe', { confirm: 'ล้างข้อมูล CBT' });
ok(r.code === 403 && db.prepare('SELECT COUNT(*) AS n FROM gstate_cbt').get().n === 0, 'a player cannot wipe -> ' + r.code);
r = await call('Dev', 'GET', '/api/admin/maint');
ok(r.code === 200 && r.d.closed && r.d.mode === 'auto' && r.d.from === FROM && r.d.to === OBT, 'back office: closed by the schedule');
ok(r.d.wipe.accounts === 3 && r.d.wipe.vip === 2 && r.d.wipe.gold === 150 && r.d.wipe.paid === 2 && !r.d.wipe.last,
  'back office: 3 closed-beta accounts to wipe, B with 150 gold, B and the team with the VIP card -> ' + JSON.stringify(r.d.wipe));

// ---- the switch: open now, closed now (with a time and a message), back to the schedule
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'off' });
ok(r.d.closed === false, 'opened by hand');
r = await call('B', 'GET', '/api/me');
ok(r.code === 200, 'opened: B plays on 31 Dec -> ' + r.code);
r = await call('Dev', 'POST', '/api/admin/wipe', { confirm: 'ล้างข้อมูล CBT' });
ok(r.code === 409 && r.d.error === 'open' && db.prepare('SELECT COUNT(*) AS n FROM gstate_cbt').get().n === 0, 'no wipe while players can play -> ' + r.code);
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'on', until: NOW - 1000 });
ok(r.code === 400 && r.d.error === 'until', 'a reopening time in the past is refused -> ' + r.code);
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'on', until: NOW + 3600e3, msg: 'อัปเดตแผนที่ใหม่' });
ok(r.d.closed && r.d.mode === 'on', 'closed now for an hour');
r = await call('B', 'GET', '/api/me');
ok(r.code === 403 && r.d.until === NOW + 3600e3 && r.d.msg === 'อัปเดตแผนที่ใหม่', 'B sees the team\'s message and time -> ' + JSON.stringify(r.d));
NOW += 3601e3;
r = await call('B', 'GET', '/api/me');
ok(r.code === 200, 'the hour is over: open by itself -> ' + r.code);
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'on' });
r = await call('B', 'GET', '/api/me');
ok(r.code === 403 && r.d.until === 0, 'closed with no time: until the team opens it -> ' + JSON.stringify(r.d));
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'nonsense' });
ok(r.code === 400, 'an unknown mode is refused -> ' + r.code);
r = await call('Dev', 'POST', '/api/admin/maint', { mode: 'auto' });
ok(r.d.closed && r.d.until === OBT, 'back to the schedule: closed until the open beta');

// ---- the wipe
r = await call('Dev', 'POST', '/api/admin/wipe', { confirm: 'ล้างข้อมูล' });
ok(r.code === 400 && r.d.error === 'confirm' && db.prepare('SELECT COUNT(*) AS n FROM gstate_cbt').get().n === 0, 'the wrong word: nothing happens -> ' + r.code);
const bOld = db.prepare('SELECT data FROM gstate WHERE account = 2').get().data;
r = await call('Dev', 'POST', '/api/admin/wipe', { confirm: ' ล้างข้อมูล CBT ' });
ok(r.code === 200 && r.d.ok && r.d.n === 3 && r.d.busy === 0, 'wiped 3 accounts -> ' + JSON.stringify(r.d));
const b = stateOf(2);
ok(b.coins === 0 && b.bank_c === 0 && b.social === 0 && Object.keys(b.storage).length === 0 && Object.keys(b.friends).length === 0,
  'B: coins, bank coins, charm, storage and NPC friends are gone');
ok(b.gold === 120 && b.bank_g === 30 && b.vip === true, 'B: gold (120 + 30 in the bank) and the VIP card stay');
ok(b.owned.includes(goldPiece) && !b.owned.includes(coinPiece) && JSON.stringify(b.paid) === JSON.stringify([goldPiece]),
  'B: the piece bought with gold stays, the coin piece goes, a made-up id is dropped -> ' + JSON.stringify(b.paid));
ok(JSON.stringify(b.tints) === '[0]' && b.onboarded === false && b.citizen.no === 'MC-1234-5678' && b.citizen.day === 1,
  'B: hair colours reset, back to the checkpoint, the same citizen number from day 1');
ok(b.player.name === 'น้องบี' && b.player.sex === 'female' && b.player.outfit.top === E.DATA.default_outfit.female.top && b.cbt_wiped === NOW,
  'B: name and sex stay, wears the default outfit, marked as wiped');
ok(b.g2 === 1 && b.dev_granted === false, 'B: the gold reset of old saves is not run again');
const old = db.prepare('SELECT data FROM gstate_cbt WHERE account = 2').get();
ok(old && old.data === bOld, 'B: the closed-beta state is kept in gstate_cbt');
ok(!db.prepare("SELECT 1 FROM bank_log WHERE op = 'b-coins'").get() && db.prepare("SELECT 1 FROM bank_log WHERE op = 'b-gold'").get(),
  'bank history: the coin row goes, the gold row stays');
ok(db.prepare('SELECT COUNT(*) AS n FROM bank_log_cbt').get().n === 2, 'bank history: both rows are kept in bank_log_cbt');
ok(db.prepare('SELECT COUNT(*) AS n FROM flike').get().n === 0, 'the closed beta\'s outfit likes are gone');
ok(db.prepare('SELECT COUNT(*) AS n FROM pfriend').get().n === 2, 'friends between players stay');
ok(!db.prepare('SELECT 1 FROM gstate WHERE account = 4').get(), 'N (after the open beta) has no state to touch');
r = await call('Dev', 'GET', '/api/admin/maint');
ok(r.d.wipe.accounts === 0 && r.d.wipe.already === 3 && r.d.wipe.last && r.d.wipe.last.n === 3 && r.d.wipe.last.by === 1, 'back office: nothing left, the wipe is noted');
ok(db.prepare("SELECT COUNT(*) AS n FROM logs WHERE msg LIKE 'ล้างข้อมูล CBT%'").get().n === 1, 'the wipe is in the news log');

// pressed again: nothing more is wiped and the first copy is kept
r = await call('Dev', 'POST', '/api/admin/wipe', { confirm: 'ล้างข้อมูล CBT' });
ok(r.d.ok && r.d.n === 0 && db.prepare('SELECT data FROM gstate_cbt WHERE account = 2').get().data === bOld, 'pressed again: nothing to do, the copy is the closed beta\'s');
ok(r.d.wipe.last.n === 3, 'the count stays 3');

// the port and the island open with the open beta: before it only the team gets in (to try them)
NOW = thai(2026, 12, 30, 12);
{
  const before = zoneHits;
  r = await call('B', 'GET', '/api/ws?zone=port', undefined, { upgrade: 'websocket' });
  ok(r.code === 403 && r.d.error === 'closed' && zoneHits === before, 'closed beta: the port is not open yet -> ' + r.code);
  r = await call('Dev', 'GET', '/api/ws?zone=island', undefined, { upgrade: 'websocket' });
  ok(r.code === 200 && zoneHits === before + 1, 'closed beta: the team can look at the island -> ' + r.code);
}

// ---- 1 Jan: open by itself; B starts at the checkpoint with the gold; N is new
NOW = OBT + 60e3;
r = await call('B', 'GET', '/api/me');
ok(r.code === 200, '1 Jan: B plays -> ' + r.code);
r = await call('B', 'GET', '/api/state');
const sv = r.d.state;
ok(sv && sv.gold === 120 && sv.vip === true && sv.onboarded === false && sv.owned.includes(goldPiece), '1 Jan: B\'s state from the server: gold, VIP, the gold piece, the checkpoint');
r = await call('', 'GET', '/api/config');
ok(r.d.maint.closed === false, '1 Jan: config says open');
// the island's zone lets in only those the server has on the island (taken over by the ferry), whatever the game asks
{
  const before = zoneHits;
  r = await call('B', 'GET', '/api/ws?zone=island', undefined, { upgrade: 'websocket' });
  ok(r.code === 403 && r.d.error === 'island' && zoneHits === before, '1 Jan: B did not take the ferry: the island refuses -> ' + r.code);
  r = await call('B', 'GET', '/api/ws?zone=port', undefined, { upgrade: 'websocket' });
  ok(r.code === 200 && zoneHits === before + 1, '1 Jan: the port is open to all -> ' + r.code);
  const bs = stateOf(2);
  bs.island = true;
  db.prepare('UPDATE gstate SET data = ? WHERE account = 2').run(JSON.stringify(bs));
  r = await call('B', 'GET', '/api/ws?zone=island', undefined, { upgrade: 'websocket' });
  ok(r.code === 200 && zoneHits === before + 2, 'B on the island (the server says so): in -> ' + r.code);
  bs.island = false;
  db.prepare('UPDATE gstate SET data = ? WHERE account = 2').run(JSON.stringify(bs));
}
db.prepare('INSERT INTO gstate (account, ver, data, updated) VALUES (4, 1, ?, ?)').run(JSON.stringify({ ...E.fresh(NOW), coins: 777 }), NOW);
db.prepare("UPDATE settings SET v = ? WHERE k = 'maint'").run(JSON.stringify({ mode: 'on', until: 0, msg: '' }));
r = await call('Dev', 'GET', '/api/admin/maint');
ok(r.d.closed && r.d.msg === 'ปิดปรับปรุงเซิร์ฟเวอร์ชั่วคราว', 'after the open beta the default message is the plain one');
r = await call('Dev', 'POST', '/api/admin/wipe', { confirm: 'ล้างข้อมูล CBT' });
ok(r.d.ok && r.d.n === 0 && stateOf(4).coins === 777, 'a later wipe never touches accounts made in the open beta');

console.log(bad ? bad + ' FAILED' : 'all passed');
process.exit(bad ? 1 : 0);
