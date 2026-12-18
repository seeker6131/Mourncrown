// The game server on this machine for end-to-end tests: node --no-warnings tools/localserver.mjs [port]
// Same worker.js + econ.js, SQLite in memory instead of D1, no zone sockets. Prints a session token for
// account 1 (a whitelisted player named Tester) so a test can sign in with it.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import http from 'node:http';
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
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => ({ meta: { changes: s._st().run(...s.args).changes } })); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const env = { DB, GOOGLE_CLIENT_ID: '', WEB: { async getWithMetadata() { return { value: null }; }, async get() { return null; } }, ZONE: { idFromName: () => 0, get: () => ({ fetch: async () => new Response('no', { status: 503 }) }) } };
db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g1', 'Tester', 'tester', 1, 1);
db.exec('INSERT INTO whitelist (account, added) VALUES (1, 1)');
// the test player plays now: the CBT opening day is already past here (WAITING=1 keeps the real date)
if (!process.env.WAITING) db.exec("INSERT INTO settings (k, v) VALUES ('open_at', '1')");
const tok = 'c'.repeat(64);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(createHash('sha256').update(tok).digest('hex'), 1, Date.now() + 1e9);
// a hook for tests: GET /__state reads account 1's state, POST /__state?k=v changes it (e.g. a grown plot)
const port = Number(process.argv[2] || 8787);
if (process.env.ADMIN) db.exec('INSERT INTO devs (account) VALUES (1)');   // to look at the back office
const ADMIN_TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', png: 'image/png', woff: 'font/woff' };
http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (req.url.startsWith('/__state')) {
    const row = db.prepare('SELECT data FROM gstate WHERE account = 1').get();
    if (req.method === 'POST' && row) {
      const s = JSON.parse(row.data); Object.assign(s, JSON.parse(body.toString() || '{}'));
      db.prepare('UPDATE gstate SET data = ?, ver = ver + 1 WHERE account = 1').run(JSON.stringify(s));
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(row ? db.prepare('SELECT data FROM gstate WHERE account = 1').get().data : '{}');
    return;
  }
  if (req.url.startsWith('/admin/')) {     // the back office files straight from the repo
    try {
      const f = req.url.split('?')[0].replace(/^\/admin\//, '') || 'index.html';
      const body = readFileSync(new URL('../server/admin/' + f, import.meta.url));
      res.writeHead(200, { 'content-type': ADMIN_TYPES[f.split('.').pop()] || 'application/octet-stream' });
      res.end(body);
    } catch (e) { res.writeHead(404); res.end(); }
    return;
  }
  const r = await W.default.fetch(new Request('http://127.0.0.1:' + port + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body }), env, { waitUntil() {} });
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, () => console.log('LOCALSERVER ' + port + ' ' + tok));
