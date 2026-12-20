// The game and back office installed as apps: their manifest, service worker and offline page as the worker
// serves them, and the iPhone Home Screen sign-in (Google posts the sign-in back as a form, guarded by Google's
// double-submit cookie). Against a real SQLite (node:sqlite); Google's answers are made up here.
// node --no-warnings tools/apptest.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const W = await import(new URL('../server/worker.js', import.meta.url).href);
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const sha = s => createHash('sha256').update(s).digest('hex');

// ---------------------------------------------------------------- files, as the deploy stores them
const file = p => readFileSync(new URL('../' + p, import.meta.url));
const stream = b => new ReadableStream({ start(c) { c.enqueue(new Uint8Array(b)); c.close(); } });
const kv = new Map();
const put = (key, body) => kv.set(key, { body, metadata: { etag: sha(body).slice(0, 24), size: body.length } });
put('manifest.webmanifest', file('server/web/manifest.webmanifest'));
put('sw.js.gz', gzipSync(file('server/web/sw.js'), { level: 9 }));       // .js is stored zipped
put('offline.html', file('server/web/offline.html'));
for (const f of ['app_icon_192.png', 'app_icon_512.png', 'app_icon_maskable_512.png']) {
  put(f, file('server/web/' + f));
  put('admin/' + f, file('server/admin/' + f));
}
put('admin/manifest.webmanifest', file('server/admin/manifest.webmanifest'));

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
const WEB = { async getWithMetadata(k) { const e = kv.get(k); return e ? { value: stream(e.body), metadata: e.metadata } : { value: null, metadata: null }; } };
const env = { DB, WEB, ZONE: {}, GOOGLE_CLIENT_ID: 'cid' };
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('open_at', '1')").run();
db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('gate', 'off')").run();

const go = (url, init = {}) => W.default.fetch(new Request(url, init), env, { waitUntil() {} });

let r = await go('https://lifecityth.com/manifest.webmanifest', { headers: { 'accept-encoding': 'gzip' } });
let m = await r.json();
ok(r.status === 200 && r.headers.get('content-type') === 'application/manifest+json', 'game manifest served as a manifest');
ok(r.headers.get('cache-control') === 'no-cache', 'and checked again on each visit');
ok(m.id === '/' && m.start_url.startsWith('/') && m.scope === '/' && m.display === 'fullscreen' && m.name === 'Life City', 'game: its own id, opens the game full screen');
const sizes = m.icons.map(i => i.sizes + ' ' + i.purpose);
ok(sizes.includes('192x192 any') && sizes.includes('512x512 any') && sizes.includes('512x512 maskable'), 'icons 192, 512 and a maskable one (' + sizes.join(', ') + ')');
ok(!/mourncrown/i.test(JSON.stringify(m)), 'nothing of the old game in it');
r = await go('https://lifecityth.com/admin/manifest.webmanifest');
const am = await r.json();
ok(r.status === 200 && am.id === '/admin/' && am.scope === '/admin/' && am.start_url.startsWith('/admin/') && am.display === 'standalone', 'back office: an app of its own, inside /admin/');
for (const i of [...m.icons, ...am.icons]) {
  const rr = await go('https://lifecityth.com' + i.src);
  ok(rr.status === 200 && rr.headers.get('content-type') === 'image/png', 'icon ' + i.src + ' is there');
}
r = await go('https://lifecityth.com/sw.js', { headers: { 'accept-encoding': 'gzip' } });
ok(r.status === 200 && /^text\/javascript/.test(r.headers.get('content-type')) && r.headers.get('cache-control') === 'no-cache', 'service worker served as JavaScript, never kept stale');
r = await go('https://lifecityth.com/offline.html');
const off = await r.text();
ok(r.status === 200 && off.includes('ไม่มีอินเทอร์เน็ต') && off.includes('ลองใหม่'), 'the Thai no-internet page');

// ---------------------------------------------------------------- iPhone Home Screen sign-in
let googleKnowsBack = false, probes = 0;
globalThis.fetch = async (u, init = {}) => {
  const url = new URL(typeof u === 'string' ? u : u.url);
  if (url.hostname === 'accounts.google.com') {
    probes++;
    const back = url.searchParams.get('redirect_uri');
    ok(init.redirect === 'manual' && back === 'https://lifecityth.com/api/auth/google/redirect' && url.searchParams.get('client_id') === 'cid', 'asks Google about exactly our address');
    return new Response(null, { status: 302, headers: { location: googleKnowsBack ? back + '#error=login_required' : 'https://accounts.google.com/signin/oauth/error?authError=x' } });
  }
  if (url.hostname === 'oauth2.googleapis.com') {
    const cred = url.searchParams.get('id_token');
    if (cred === 'forged') return new Response('{"error":"invalid_token"}', { status: 400 });
    return new Response(JSON.stringify({ aud: 'cid', iss: 'accounts.google.com', exp: String(Date.now() / 1000 + 600), sub: 'sub-' + cred, email: cred + '@gmail.com', email_verified: 'true' }));
  }
  throw new Error('unexpected fetch ' + url);
};
r = await go('https://lifecityth.com/api/auth/redirect_ok');
ok((await r.json()).ok === false, 'not yet among the OAuth client\'s redirect addresses: the apps keep the pop-up');
r = await go('https://lifecityth.com/api/auth/redirect_ok');
ok((await r.json()).ok === false && probes === 1, 'the answer is kept a while (Google asked once, not on every visit)');
googleKnowsBack = true;
db.prepare("UPDATE settings SET v = json_set(v, '$.at', 0) WHERE k LIKE 'gredirect:%'").run();    // 10 minutes later
r = await go('https://lifecityth.com/api/auth/redirect_ok');
ok((await r.json()).ok === true && probes === 2, 'once the owner adds the address in Google Cloud, it turns on by itself');

const post = (fields, cookie) => go('https://lifecityth.com/api/auth/google/redirect', {
  method: 'POST', body: new URLSearchParams(fields), headers: { 'content-type': 'application/x-www-form-urlencoded', ...(cookie ? { cookie } : {}) } });
const sessions = () => db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n;
let before = sessions();
r = await post({ credential: 'player1', g_csrf_token: 'abc' });
let page = await r.text();
ok(r.status === 400 && !page.includes('localStorage.setItem') && sessions() === before, 'no Google cookie: refused (a forged form from another site)');
r = await post({ credential: 'player1', g_csrf_token: 'abc' }, 'g_csrf_token=zzz');
ok(r.status === 400 && sessions() === before, 'cookie and form do not match: refused');
r = await post({ credential: 'forged', g_csrf_token: 'abc' }, 'g_csrf_token=abc');
ok(r.status === 400 && sessions() === before, 'a sign-in Google does not vouch for: refused');
r = await post({ credential: 'player1', g_csrf_token: 'abc' }, 'g_csrf_token=abc; cl_back=game');
page = await r.text();
let tok = (/setItem\("mc_token","([0-9a-f]{64})"\)/.exec(page) || [])[1];
ok(r.status === 200 && !!tok && page.includes('location.replace("/?app=1")'), 'signed in: the session goes where the game looks for it, then back into the app');
ok(r.headers.get('cache-control') === 'no-store' && r.headers.get('referrer-policy') === 'no-referrer', 'the page is never kept anywhere');
ok(/cl_back=;.*Max-Age=0/.test(r.headers.get('set-cookie') || ''), 'and the app marker cookie is cleared');
r = await go('https://lifecityth.com/api/me', { headers: { authorization: 'Bearer ' + tok } });
ok(r.status === 200, 'that session plays (' + r.status + ')');
const acc = db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n;
r = await post({ credential: 'player1', g_csrf_token: 'q' }, 'g_csrf_token=q; cl_back=admin');
page = await r.text();
ok(/setItem\("cl_admin_token","[0-9a-f]{64}"\)/.test(page) && page.includes('location.replace("/admin/?app=1")'), 'from the back office app: its own session key, back to /admin/');
ok(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n === acc, 'the same Google account signs in again, no second account');
ok(!/player1@gmail\.com/.test(JSON.stringify(db.prepare('SELECT * FROM accounts').all()) + JSON.stringify(db.prepare('SELECT * FROM ahint').all())), 'the address itself is not stored (only a masked hint)');
r = await go('https://lifecityth.com/api/auth/google', { method: 'POST', body: JSON.stringify({ credential: 'player2' }), headers: { 'content-type': 'application/json' } });
const d = await r.json();
ok(r.status === 200 && /^[0-9a-f]{64}$/.test(d.token), 'the pop-up sign-in still works as before');
before = sessions();
r = await go('https://lifecityth.com/api/auth/google/redirect');
page = await r.text();
ok(!page.includes('setItem') && sessions() === before, 'opening the address directly signs nobody in');
ok(r.status === 200 && /text\/html/.test(r.headers.get('content-type') || '') && page.includes('href="/"') && page.includes('ไปที่เกม'),
  'and shows a page with the way into the game, not a bare error (' + r.status + ')');
r = await go('https://lifecityth.com/api/auth/google/redirect', { headers: { cookie: 'cl_back=admin' } });
ok((await r.text()).includes('href="/admin/"'), 'from the back office app: the way back to the back office');

console.log('APPTEST', bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
