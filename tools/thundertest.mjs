// The Thunder slip-check key in the back office, against a real SQLite (node:sqlite) and a made-up Thunder:
// node --no-warnings tools/thundertest.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
const sha = s => createHash('sha256').update(s).digest('hex');
for (const [g, n] of [['g1', 'A'], ['g2', 'B']]) db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run(g, n, n.toLowerCase(), 1, 1);
const tokA = 'a'.repeat(64), tokB = 'b'.repeat(64);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tokA), 1, Date.now() + 1e9);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tokB), 2, Date.now() + 1e9);
db.prepare('INSERT INTO devs (account) VALUES (1)').run();
db.prepare("INSERT INTO settings (k, v) VALUES ('gate', 'off')").run();
const call = async (tok, method, body) => {
  const r = await W.default.fetch(new Request('https://x/api/admin/thunder', { method, body: body && JSON.stringify(body), headers: { Authorization: 'Bearer ' + tok } }), env, { waitUntil() {} });
  const text = await r.text();
  return { code: r.status, d: JSON.parse(text || '{}'), text };
};
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// the made-up Thunder: GOOD works, IPKEY is refused for its IP, anything else is not a key; DOWN = cannot be reached
const GOOD = '0f1e2d3c-4b5a-4978-8a6b-5c4d3e2f1a0b', IPKEY = '11111111-2222-4333-8444-555555555555';
let asked = [], down = false;
globalThis.fetch = async (u, opt = {}) => {
  asked.push({ url: String(u), auth: (opt.headers || {}).authorization });
  if (down) throw new TypeError('fetch failed');
  const key = String((opt.headers || {}).authorization || '').replace('Bearer ', '');
  if (key === GOOD) return new Response(JSON.stringify({ success: true, message: 'ok', data: {
    application: { name: 'Life City', autoRenew: { expired: true, quota: true, createdAt: '2026-12-01T00:00:00Z', expiresAt: new Date(Date.now() + 24 * 864e5).toISOString() }, quota: { used: 12, max: 3500, remaining: 3488, totalUsed: 40 } },
    branch: { name: 'main', isActive: true, quota: { used: 12, totalUsed: 40 } }, account: { email: 'owner-secret@example.com', credit: 0 }, product: { name: 'Basic' } } }), { status: 200 });
  if (key === IPKEY) return new Response(JSON.stringify({ success: false, error: { code: 'IP_NOT_ALLOWED', message: 'no' } }), { status: 403 });
  return new Response(JSON.stringify({ success: false, error: { code: 'INVALID_API_KEY', message: 'bad' } }), { status: 401 });
};

let r = await call(tokB, 'GET');
ok(r.code === 403, 'a player cannot open the Thunder form -> ' + r.code);
r = await call(tokB, 'POST', { key: GOOD });
ok(r.code === 403 && !db.prepare("SELECT 1 FROM settings WHERE k = 'thunder'").get(), 'a player cannot set the key -> ' + r.code);
r = await call('', 'POST', { key: GOOD });
ok(r.code === 401, 'no sign-in: refused -> ' + r.code);
r = await call(tokA, 'GET');
ok(r.code === 200 && r.d.thunder && r.d.thunder.set === false, 'no key yet');
r = await call(tokA, 'POST', { test: true });
ok(r.d.ok === false && r.d.code === 'MISSING_API_KEY', 'test without a key says so');
asked = [];
r = await call(tokA, 'POST', { key: 'abc' });
ok(r.code === 400 && r.d.code === 'FORMAT' && asked.length === 0, 'not shaped like a key: refused without asking Thunder');
r = await call(tokA, 'POST', { key: '99999999-9999-4999-8999-999999999999' });
ok(r.code === 400 && r.d.code === 'INVALID_API_KEY' && /ใช้ไม่ได้/.test(r.d.msg), 'a key Thunder does not know is not saved -> ' + r.d.msg);
r = await call(tokA, 'POST', { key: IPKEY });
ok(r.code === 400 && r.d.code === 'IP_NOT_ALLOWED' && /จำกัด IP/.test(r.d.msg), 'IP limit: says to turn it off -> ' + r.d.msg);
down = true;
r = await call(tokA, 'POST', { key: GOOD });
ok(r.code === 400 && r.d.code === 'UNREACHABLE', 'Thunder down: not saved');
down = false;
ok(!db.prepare("SELECT 1 FROM settings WHERE k = 'thunder'").get(), 'nothing saved after the failures');
asked = [];
r = await call(tokA, 'POST', { key: '  ' + GOOD + ' \n' });
ok(r.code === 200 && r.d.ok && r.d.saved, 'a good key (spaces around it) is checked and saved');
ok(asked.length === 1 && asked[0].url === 'https://api.thunder.in.th/v2/info' && asked[0].auth === 'Bearer ' + GOOD, 'asked GET https://api.thunder.in.th/v2/info with Bearer key -> ' + JSON.stringify(asked[0] && asked[0].url));
ok(r.d.info.app === 'Life City' && r.d.info.used === 12 && r.d.info.max === 3500 && r.d.info.remaining === 3488 && r.d.info.active, 'shows the app and quota');
ok(r.d.info.expired === false, 'autoRenew.expired true (auto-renew on) with a later end date: not called expired');
ok(r.d.thunder.set && r.d.thunder.tail === GOOD.slice(-4) && r.d.thunder.by === 1, 'answer: set, last 4 characters, who');
ok(!r.text.includes(GOOD) && !r.text.includes(GOOD.slice(0, 30)), 'the answer does not carry the key');
ok(!r.text.includes('owner-secret'), "the Thunder account's e-mail address is not passed on");
const saved = JSON.parse(db.prepare("SELECT v FROM settings WHERE k = 'thunder'").get().v);
ok(saved.key === GOOD, 'kept on the server as pasted, without the spaces');
r = await call(tokA, 'GET');
ok(r.d.thunder.set && !r.text.includes(GOOD.slice(0, 30)), 'reading the form again: still no key in the answer');
r = await call(tokA, 'POST', { test: true });
ok(r.d.ok && r.d.info.branch === 'main', 'test with the saved key works');
// a bad new key does not wipe the good one
r = await call(tokA, 'POST', { key: '99999999-9999-4999-8999-999999999999' });
ok(r.code === 400 && JSON.parse(db.prepare("SELECT v FROM settings WHERE k = 'thunder'").get().v).key === GOOD && r.d.thunder.set, 'a wrong new key keeps the old one');
// no other admin page or player page gives the key out
for (const path of ['/api/admin/overview', '/api/admin/whitelist', '/api/config', '/api/me', '/api/state']) {
  const x = await W.default.fetch(new Request('https://x' + path, { headers: { Authorization: 'Bearer ' + tokA } }), env, { waitUntil() {} });
  const t = await x.text();
  ok(!t.includes(GOOD.slice(0, 30)), 'no key in ' + path);
}
const logs = JSON.stringify(db.prepare('SELECT * FROM logs').all());
ok(logs.includes('Thunder') && !logs.includes(GOOD.slice(0, 30)), 'the log says a key was set, without the key');
env.THUNDER_BASE = 'https://test.example/v2/';
asked = [];
await call(tokA, 'POST', { test: true });
ok(asked[0] && asked[0].url === 'https://test.example/v2/info', 'THUNDER_BASE moves the address (tests only)');
delete env.THUNDER_BASE;
r = await call(tokA, 'POST', { remove: true });
ok(r.d.ok && !db.prepare("SELECT 1 FROM settings WHERE k = 'thunder'").get(), 'remove: gone');
r = await call(tokA, 'GET');
ok(r.d.thunder.set === false, 'form shows no key again');
console.log(bad ? 'THUNDERTEST FAIL (' + bad + ')' : 'THUNDERTEST PASS');
process.exit(bad ? 1 : 0);
