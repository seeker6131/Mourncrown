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
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('open_at', ?)").run(String(Date.now() + 86400e3));   // not the real clock: the day before it opens
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 403 && r.d.approved === true && r.d.open_at > Date.now(), 'whitelisted #2 before the opening day: approved, but no game yet -> ' + r.code);
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('open_at', '1')").run();
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 200, 'whitelisted #2 gets in once it has opened -> ' + r.code);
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
ok(r.code === 403 && !r.d.token, 'no new guest accounts while the gate is on -> ' + r.code);
// one-tap application: a Google account applies, the team approves, it plays; a guest cannot apply
// (with automatic approval off: the team approves by hand; automatic approval is checked at the end)
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ auto: 'off' }));
r = await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: 'applicant' }));
const tokD = r.d.token;
r = await call(tokD, 'GET', '/api/me');
ok(r.code === 403 && r.d.google === true && r.d.applied === false, 'new Google account: blocked, may apply -> ' + JSON.stringify(r.d));
r = await call(tokD, 'POST', '/api/cbt/apply', '{}', { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' });
ok(r.d.applied === true, 'applies with one tap');
r = await call(tokD, 'GET', '/api/me');
ok(r.code === 403 && r.d.applied === true, 'still blocked, shown as applied');
r = await call(tokA, 'GET', '/api/admin/whitelist');
const app = r.d.apps.find(x => x.hint === 'ap***@gmail.com');
ok(app && app.platform === 'iOS', 'team sees the application with a masked address and the device -> ' + JSON.stringify(r.d.apps));
ok(!JSON.stringify(db.prepare('SELECT * FROM ahint').all()).includes('applicant@'), 'the full address is not stored');
r = await call(tokD, 'PUT', '/api/save', 'AAAA');
ok(r.code === 403, 'an applicant cannot save before approval');
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ approve_id: app.account }));
ok(r.d.ok, 'team approves');
r = await call(tokD, 'GET', '/api/me');
ok(r.code === 200, 'approved applicant plays -> ' + r.code);
// a guest account made before the gate went on
db.prepare('INSERT INTO accounts (google, created, seen) VALUES (?,?,?)').run('guest:old', 1, 1);
const gid = db.prepare("SELECT id FROM accounts WHERE google = 'guest:old'").get().id;
const tokG = 'f'.repeat(64);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(createHash('sha256').update(tokG).digest('hex'), gid, Date.now() + 1e9);
r = await call(tokG, 'GET', '/api/me');
ok(r.code === 403, 'an old guest account is refused -> ' + r.code);
r = await call(tokG, 'POST', '/api/cbt/apply', '{}');
ok(r.code === 403 && r.d.error === 'google', 'a guest cannot apply (Google only) -> ' + r.code);
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ apply: 'off' }));
r = await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: 'late' }));
r = await call(r.d.token, 'POST', '/api/cbt/apply', '{}');
ok(r.code === 403 && r.d.error === 'closed', 'applications closed -> ' + r.code);
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ apply: 'on' }));
r = await call('', 'GET', '/api/config');
ok(r.d.gate === true && r.d.apply === true, 'config tells the game the gate is on -> ' + JSON.stringify(r.d));
// approve all: first come first in, up to the seats left, the rest keep waiting
const mkApp = async (cred, at) => { const t = (await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: cred }))).d.token;
  await call(t, 'POST', '/api/cbt/apply', '{}', { 'user-agent': 'Mozilla/5.0 (Linux; Android 14)' });
  const id = (await call(t, 'GET', '/api/me')).d.id; db.prepare('UPDATE applications SET at = ? WHERE account = ?').run(at, id); return { t, id }; };
const appsA = [await mkApp('late1', 3000), await mkApp('early1', 1000), await mkApp('mid1', 2000)];
r = await call(tokB, 'POST', '/api/admin/whitelist', JSON.stringify({ approve_all: true }));
ok(r.code === 403 || r.code === 401, 'a player cannot approve everyone -> ' + r.code);
const used0 = (await call(tokA, 'GET', '/api/admin/whitelist')).d.used;
for (let i = used0; i < 98; i++) await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'fill' + i + '@gmail.com' }));
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ approve_all: true }));
ok(r.d.ok && r.d.approved === 2 && r.d.waiting === 1, '2 seats left: the 2 who applied first get in, 1 keeps waiting -> ' + JSON.stringify(r.d));
ok((await call(appsA[1].t, 'GET', '/api/me')).code === 200 && (await call(appsA[2].t, 'GET', '/api/me')).code === 200, 'the earliest two play');
ok((await call(appsA[0].t, 'GET', '/api/me')).code === 403, 'the latest still waits');
r = await call(tokA, 'GET', '/api/admin/whitelist');
ok(r.d.used === 100 && r.d.apps.length === 1 && r.d.apps[0].account === appsA[0].id, 'seats full, the waiting one is still listed');
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ approve_all: true }));
ok(r.code === 409 && r.d.error === 'full', 'no seats: approve all is refused -> ' + r.code);
for (let i = used0; i < 98; i++) await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ remove_invite: (await call(tokA, 'GET', '/api/admin/whitelist')).d.invites[0].id }));
for (const a of appsA.slice(1)) await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ remove_id: a.id }));
// at most 100 (developers not counted)
for (let i = 0; i < 98; i++) await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'p' + i + '@gmail.com' }));
r = await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ add_email: 'one-more@gmail.com' }));
ok(r.code === 409 && r.d.error === 'full', 'the 101st is refused -> ' + r.code);
// automatic approval (owner, 22 Dec: everyone who applies plays at once, up to 100 seats)
r = await call(tokB, 'POST', '/api/admin/whitelist', JSON.stringify({ auto: 'on' }));
ok(r.code === 403 || r.code === 401, 'a player cannot switch automatic approval -> ' + r.code);
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ auto: 'on' }));
ok((await call(tokA, 'GET', '/api/admin/whitelist')).d.auto === true, 'the back office shows automatic approval on');
const freeSeat = async () => call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ remove_invite: (await call(tokA, 'GET', '/api/admin/whitelist')).d.invites[0].id }));
const newGoogle = async cred => { const t = (await call('', 'POST', '/api/auth/google', JSON.stringify({ credential: cred }))).d.token;
  return { t, id: (await call(t, 'GET', '/api/me')).d.id }; };
let au = await newGoogle('auto-full');
r = await call(au.t, 'POST', '/api/cbt/apply', '{}');
ok(r.d.applied === true && !r.d.approved && db.prepare('SELECT 1 AS a FROM applications WHERE account = ?').get(au.id), 'all seats taken: applying waits for a seat -> ' + JSON.stringify(r.d));
await freeSeat();
au = await newGoogle('auto-in');
r = await call(au.t, 'POST', '/api/cbt/apply', '{}', { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
ok(r.d.approved === true && r.d.waiting === false, 'a seat free: approved at once -> ' + JSON.stringify(r.d));
ok((await call(au.t, 'GET', '/api/me')).code === 200, 'and plays at once');
const wl = db.prepare('SELECT note FROM whitelist WHERE account = ?').get(au.id);
ok(wl && wl.note.includes('อัตโนมัติ') && !db.prepare('SELECT 1 AS a FROM applications WHERE account = ?').get(au.id), 'on the whitelist marked automatic, not on the waiting list -> ' + JSON.stringify(wl));
await freeSeat();
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('open_at', ?)").run(String(Date.now() + 3600e3));
au = await newGoogle('auto-early');
r = await call(au.t, 'POST', '/api/cbt/apply', '{}');
ok(r.d.approved === true && r.d.waiting === true && r.d.open_at > Date.now(), 'before the opening: approved, told when it opens -> ' + JSON.stringify(r.d));
ok((await call(au.t, 'GET', '/api/me')).code === 403, 'no game before the opening');
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('open_at', '1')").run();
ok((await call(au.t, 'GET', '/api/me')).code === 200, 'in once it opens');
r = await call(tokA, 'GET', '/api/admin/whitelist');
ok(r.d.used === 100, 'automatic approval never goes over the seats -> ' + r.d.used);
// gate off: everyone plays
await call(tokA, 'POST', '/api/admin/whitelist', JSON.stringify({ gate: 'off' }));
r = await call(tokB, 'GET', '/api/me');
ok(r.code === 200, 'gate off: anyone gets in -> ' + r.code);
console.log(bad ? 'WLTEST FAIL ' + bad : 'WLTEST PASS');
