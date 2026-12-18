// The bank on the server, against a real SQLite (node:sqlite): node --no-warnings tools/banktest.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
const W = await import(new URL('../server/worker.js', import.meta.url).href);
const db = new DatabaseSync(':memory:');
for (const s of readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8').split(';').map(x => x.trim()).filter(Boolean)) db.exec(s);
class Stmt { constructor(sql) { this.sql = sql; this.args = []; }
  bind(...a) { this.args = a; return this; }
  _st() { return db.prepare(this.sql); }
  async first() { return this._st().get(...this.args) ?? null; }
  async all() { return { results: this._st().all(...this.args) }; }
  async run() { const r = this._st().run(...this.args); return { meta: { changes: r.changes } }; } }
const DB = { prepare: s => new Stmt(s),
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => s._st().run(...s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const env = { DB, GOOGLE_CLIENT_ID: 'x', WEB: {}, ZONE: {} };
db.exec("INSERT INTO settings (k, v) VALUES ('gate', 'off')");   // the whitelist is tested in wltest.mjs
const sha = s => createHash('sha256').update(s).digest('hex');
db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g1', 'A', 'a', 1, 1);
db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g2', 'B', 'b', 1, 1);
const tokA = 'a'.repeat(64), tokB = 'b'.repeat(64);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tokA), 1, Date.now() + 1e9);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tokB), 2, Date.now() + 1e9);
const call = async (tok, method, path, body, headers = {}) => {
  const r = await W.default.fetch(new Request('https://x' + path, { method, body, headers: { Authorization: 'Bearer ' + tok, ...headers } }), env, { waitUntil() {} });
  return { code: r.status, d: await r.json().catch(() => ({})) };
};
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const op = () => randomBytes(8).toString('hex');
// deposit 1000 coins + 5 gold, riding on a save
const d1 = op();
let r = await call(tokA, 'PUT', '/api/save', 'AAAA', { 'x-bank': JSON.stringify({ dep: [{ op: d1, c: 1000, g: 5 }] }) });
ok(r.code === 200 && r.d.bank.coins === 1000 && r.d.bank.gold === 5, 'deposit 1000 + 5 gold -> ' + JSON.stringify(r.d.bank));
// the same save sent again (lost answer, retry): no double
r = await call(tokA, 'PUT', '/api/save', 'AAAA', { 'x-bank': JSON.stringify({ dep: [{ op: d1, c: 1000, g: 5 }] }) });
ok(r.d.bank.coins === 1000, 'same deposit again changes nothing -> ' + r.d.bank.coins);
// another player cannot touch it, even with the same op
r = await call(tokB, 'PUT', '/api/save', 'AAAA', { 'x-bank': JSON.stringify({ dep: [{ op: d1, c: 50, g: 0 }] }) });
ok(r.d.bank.coins === 50, 'player B own bank 50 -> ' + r.d.bank.coins);
r = await call(tokA, 'GET', '/api/bank');
ok(r.d.coins === 1000, 'A still 1000 -> ' + r.d.coins);
// withdraw 500: fee 5, gets 495, pending until a save confirms
const w1 = op();
r = await call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: w1, coins: 500, gold: 0 }));
ok(r.code === 200 && r.d.got.coins === 495 && r.d.got.fee_coins === 5 && r.d.coins === 500, 'withdraw 500 -> got ' + JSON.stringify(r.d.got) + ' left ' + r.d.coins);
ok(r.d.pending.length === 1 && r.d.pending[0].op === w1, 'held as pending until the save has it');
// retry of the same withdrawal: nothing more taken
r = await call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: w1, coins: 500, gold: 0 }));
ok(r.code === 200 && r.d.coins === 500, 'same withdrawal again takes nothing more -> ' + r.d.coins);
// the game closed before saving: login gives the pending back
r = await call(tokA, 'GET', '/api/me');
ok(r.d.bank.pending.length === 1 && r.d.bank.pending[0].coins === 495, 'login returns the money not yet in the wallet');
// the save confirms it
r = await call(tokA, 'PUT', '/api/save', 'AAAA', { 'x-bank': JSON.stringify({ ack: [w1] }) });
ok(r.d.bank.pending.length === 0, 'after the save confirms: nothing pending');
// too much
r = await call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: op(), coins: 501, gold: 0 }));
ok(r.code === 409 && r.d.coins === 500, 'cannot take more than is there -> ' + r.code + ' left ' + r.d.coins);
// two withdrawals at once that together are too much
const [x, y] = await Promise.all([call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: op(), coins: 400, gold: 0 })), call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: op(), coins: 400, gold: 0 }))]);
r = await call(tokA, 'GET', '/api/bank');
ok([x.code, y.code].sort().join() === '200,409' && r.d.coins === 100, 'two at once: one goes through -> ' + x.code + ',' + y.code + ' left ' + r.d.coins);
// gold: 5 -> withdraw 5 (fee 0)
r = await call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify({ op: op(), coins: 0, gold: 5 }));
ok(r.code === 200 && r.d.got.gold === 5 && r.d.gold === 0, 'gold 5 out, no fee for small gold');
// bad input
for (const b of [{ op: 'zz', coins: 1 }, { op: op(), coins: -5 }, { op: op(), coins: 1.5e10 }, { op: op(), coins: 0, gold: 0 }]) {
  r = await call(tokA, 'POST', '/api/bank/withdraw', JSON.stringify(b));
  ok(r.code === 400, 'refused bad ' + JSON.stringify(b));
}
r = await call(tokA, 'PUT', '/api/save', 'AAAA', { 'x-bank': JSON.stringify({ dep: [{ op: op(), c: -100, g: 0 }, { op: op(), c: 'abc' }] }) });
r = await call(tokA, 'GET', '/api/bank');
ok(r.d.coins === 100, 'bad deposits ignored -> ' + r.d.coins);
ok(r.d.history.length >= 4, 'history ' + r.d.history.length + ' entries');
// a save without bank moves still works
r = await call(tokA, 'PUT', '/api/save', 'AAAA');
ok(r.code === 200, 'plain save still fine');
console.log(bad ? 'BANKTEST FAIL ' + bad : 'BANKTEST PASS');
