// The closed-beta whitelist on the server, against a real SQLite (node:sqlite): node --no-warnings tools/wltest.mjs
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
// Google: the tokeninfo answer is made up here (email per credential)
globalThis.fetch = async u => { const cred = new URL(u).searchParams.get('id_token');
  return new Response(JSON.stringify({ aud: 'x', iss: 'accounts.google.com', exp: String(Date.now() / 1000 + 600), sub: 'sub-' + cred, email: cred + '@gmail.com', email_verified: 'true' })); };
db.prepare('INSERT INTO devs (account) VALUES (?)').run(1);   // A is a developer
let r = await call(tokB, 'GET', '/api/me');
ok(r.code === 403 && r.d.error === 'whitelist' && r.d.id === 2, 'not whitelisted: /api/me refused, gives the player number -> ' + JSON.stringify(r.d));
r = await call(tokB, 'PUT', '/api/save', 'AAAA');
ok(r.code === 403, 'not whitelisted: cannot save -> ' + r.code);
r = await call(tokB, 'GET', '/api/ws?zone=plaza', undefined, { upgrade: 'websocket' });
ok(r.code === 403, 'not whitelisted: cannot join a zone -> ' + r.code);
r = await call(tokA, 'GET', '/api/me');
ok(r.code === 200, 'developer always gets in -> ' + r.code);
r = await call(tokB, 'GET', '/api/admin/whitelist');
ok(r.code === 403, 'a player cannot open the whitelist admin -> ' + r.code);
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_id: 2, note: 'friend' }));
ok(r.d.ok, 'developer adds #2');
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 200, 'whitelisted #2 gets in -> ' + r.code);
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ remove_id: 2 }));
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 403, 'removed again: refused -> ' + r.code);
// invite by Google address: a new player signs in with it and is in; the address is not stored
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'Invitee@gmail.com', note: 'nong' }));
ok(r.d.ok, 'invite an address');
ok(!JSON.stringify(db.prepare('SELECT * FROM wl_emails').all()).toLowerCase().includes('invitee'), 'the address itself is not in the database');
r = await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: 'invitee' }));
const tokC = r.d.token;
r = await call(tokC, 'GET', '/api/me');
ok(r.code === 200, 'invited address signs in and plays -> ' + r.code);
r = await call(tokA, 'GET', '/api/admin/whitelist');
ok(r.d.invites.length === 0 && r.d.list.some(w => w.note === 'nong'), 'the invite became a whitelist entry');
r = await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: 'stranger' }));
r = await call(r.d.token, 'GET', '/api/me');
ok(r.code === 403, 'an uninvited Google account is refused -> ' + r.code);
r = await call('', 'POST', '/api/auth/guest', '{}');
r = await call(r.d.token, 'GET', '/api/me');
ok(r.code === 403, 'a guest account is refused -> ' + r.code);
// at most 100 (developers not counted)
for (let i = 0; i < 99; i++) await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'p' + i + '@gmail.com' }));
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'one-more@gmail.com' }));
ok(r.code === 409 && r.d.error === 'full', 'the 101st is refused -> ' + r.code);
// gate off: everyone plays
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ gate: 'off' }));
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 200, 'gate off: anyone gets in -> ' + r.code);
console.log(bad ? 'WLTEST FAIL ' + bad : 'WLTEST PASS');
