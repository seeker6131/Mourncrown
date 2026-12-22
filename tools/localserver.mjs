// The game server on this machine for end-to-end tests: node --no-warnings tools/localserver.mjs [port]
// Same worker.js + econ.js, SQLite in memory instead of D1; zone sockets too with WS_MODULE (below). Prints a
// session token for account 1 (a whitelisted player named Tester) so a test can sign in with it.
// ZONE_IDLE_MS / ZONE_SWEEP_MS: a zone lets quiet connections go sooner (tests); NO_AUTORESPONSE=1: the zone
// answers the keepalive itself (as when Cloudflare does not); POST /__test/mute?zone=&id= cuts one connection's
// way back to its game (the zone's messages and the keepalive answers), as a phone that lost its network.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import http from 'node:http';
// Cloudflare's socket pair as a zone sees it: the zone keeps the server end (its attachment, send, close) and
// answers the upgrade with status 101; the upgrade handler below ties that end to the game client's real socket.
// So joining a zone runs the zone's own code here, as on Cloudflare (the same account coming back included).
class ZoneSocket {
  constructor() { this.att = null; this.ws = null; this.ended = false; this.autoAt = 0; this.muted = false; }
  serializeAttachment(v) { this.att = JSON.parse(JSON.stringify(v)); }
  deserializeAttachment() { return this.att; }
  send(t) { if (this.ws && !this.muted) try { this.ws.send(t); } catch (e) {} }
  // the client still has to answer: a phone that went quiet keeps this end in the zone's list for a while
  close(code, why) { if (this.ws) try { this.ws.close(code >= 1000 && code < 5000 ? code : 1000, why); } catch (e) {} }
}
globalThis.WebSocketPair = class { constructor() { const server = new ZoneSocket(); this[0] = { server }; this[1] = server; } };
// Cloudflare answers a zone's keepalive for it without waking it, and remembers when (see Zone.heard)
globalThis.WebSocketRequestResponsePair = class { constructor(request, response) { this.request = request; this.response = response; } };
const NodeResponse = globalThis.Response;
globalThis.Response = class extends NodeResponse {       // Node refuses status 101: carried as 200 with the socket
  constructor(body, init) {
    if (init && init.status === 101) { super(null, { status: 200 }); this.upgraded = init.webSocket; } else super(body, init);
  }
};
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
  // like D1: one transaction, and each statement's rows (a SELECT) or its changes
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => /^\s*SELECT/i.test(s.sql) ? { results: s._st().all(...s.args), meta: { changes: 0 } } : { meta: { changes: s._st().run(...s.args).changes } }); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
// each zone is the real Zone class over stand-ins for Cloudflare's socket list, storage (with its alarm) and the
// keepalive answer. The worker asks a zone for its lists (who, push, stats) and joins exactly as on Cloudflare;
// the upgrade below ties the zone's end of a new socket to the game's real one
const zones = new Map();
const zoneOf = name => {
  if (!zones.has(name)) {
    const socks = [], store = new Map();
    const zn = { socks, auto: null, alarmAt: null, alarmTimer: null, alarms: 0 };
    // a socket stays in the list until its connection has really ended (as on Cloudflare), not when close is asked
    const state = { getWebSockets: () => socks.filter(w => !w.ended), acceptWebSocket: w => { socks.push(w); },
      setWebSocketAutoResponse: p => { if (!process.env.NO_AUTORESPONSE) zn.auto = p; },
      getWebSocketAutoResponseTimestamp: w => (w.autoAt ? new Date(w.autoAt) : null),
      storage: { get: async k => store.get(k), put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async k => { store.delete(k); },
        getAlarm: async () => zn.alarmAt,
        setAlarm: async t => {
          clearTimeout(zn.alarmTimer);
          zn.alarmAt = +t;
          zn.alarmTimer = setTimeout(() => { zn.alarmAt = null; zn.alarms++; zn.z.alarm().catch(e => console.error('alarm', e)); }, Math.max(0, +t - Date.now()));
        },
        deleteAlarm: async () => { clearTimeout(zn.alarmTimer); zn.alarmAt = null; } } };
    zn.z = new W.Zone(state, env);
    zones.set(name, zn);
  }
  return zones.get(name);
};
const zoneFetch = async (name, req) => {
  if (req.headers.get('x-uid') && !process.env.WS_MODULE) return new Response('no', { status: 503 });
  return zoneOf(name).z.fetch(req);
};
const env = { DB, GOOGLE_CLIENT_ID: '', WEB: { async getWithMetadata() { return { value: null }; }, async get() { return null; } },
  ZONE: { idFromName: z => z, get: id => ({ fetch: req => zoneFetch(id, req) }) },
  ZONE_IDLE_MS: process.env.ZONE_IDLE_MS || '', ZONE_SWEEP_MS: process.env.ZONE_SWEEP_MS || '', THUNDER_BASE: process.env.THUNDER_BASE || '' };
db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g1', 'Tester', 'tester', 1, 1);
db.exec('INSERT INTO whitelist (account, added) VALUES (1, 1)');
// the test player plays now: the CBT opening day is already past here (WAITING=1 keeps the real date)
// OPEN_IN=<s>: it opens that many seconds after the server starts (the start screen's countdown, then in by itself)
if (process.env.OPEN_IN) db.prepare("INSERT INTO settings (k, v) VALUES ('open_at', ?)").run(String(Date.now() + Number(process.env.OPEN_IN) * 1000));
else if (!process.env.WAITING) db.exec("INSERT INTO settings (k, v) VALUES ('open_at', '1')");
const tok = 'c'.repeat(64);
db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(createHash('sha256').update(tok).digest('hex'), 1, Date.now() + 1e9);
// BOTS=<tokens.json> (from tools/loadbots.py): those bot players exist here too, for the zone load test
if (process.env.BOTS) for (const [i, b] of JSON.parse(readFileSync(process.env.BOTS, 'utf8')).entries()) {
  const id = db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('loadbot:' + i, b.name, b.name.toLowerCase(), 1, 1).lastInsertRowid;
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(createHash('sha256').update(b.token).digest('hex'), id, Date.now() + 1e9);
  db.prepare('INSERT INTO whitelist (account, added) VALUES (?, 1)').run(id);
}
// APPS=N: N players waiting for a CBT seat (made-up masked addresses), to look at the whitelist tab
for (let i = 0; i < Number(process.env.APPS || 0); i++) {
  const id = db.prepare('INSERT INTO accounts (google, created, seen) VALUES (?,?,?)').run('app:' + i, 1, 1).lastInsertRowid;
  db.prepare('INSERT INTO ahint (account, hint) VALUES (?, ?)').run(id, 'p' + i + '***@gmail.com');
  db.prepare('INSERT INTO applications (account, at, platform) VALUES (?, ?, ?)').run(id, Date.now() - (Number(process.env.APPS) - i) * 60e3, ['iOS', 'Android', 'PC'][i % 3]);
}
// a hook for tests: GET /__state reads account 1's state, POST /__state?k=v changes it (e.g. a grown plot)
const port = Number(process.argv[2] || 8787);
if (process.env.ADMIN) db.exec('INSERT INTO devs (account) VALUES (1)');
if (process.env.LINKED) db.exec('INSERT INTO glinks (account) VALUES (1)');      // Tester signed in with Google (top-ups need it)   // to look at the back office
const ADMIN_TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', png: 'image/png', woff: 'font/woff', webmanifest: 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (req.url.startsWith('/__state')) {     // ?name=X picks another account by its character name
    const nm = new URL(req.url, 'http://x').searchParams.get('name');
    const acc = nm ? (db.prepare('SELECT id FROM accounts WHERE name = ?').get(nm) || { id: -1 }).id : 1;
    const row = db.prepare('SELECT data FROM gstate WHERE account = ?').get(acc);
    if (req.method === 'POST' && row) {
      const s = JSON.parse(row.data); Object.assign(s, JSON.parse(body.toString() || '{}'));
      db.prepare('UPDATE gstate SET data = ?, ver = ver + 1 WHERE account = ?').run(JSON.stringify(s), acc);
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(row ? db.prepare('SELECT data FROM gstate WHERE account = ?').get(acc).data : '{}');
    return;
  }
  // POST /__seen?name=X&ago=ms: when X last talked to the server (an offline friend); POST /__lastweek
  // [[giver, target], ...]: hearts given last week, so that week's fashion top 3 can be settled and titled
  const idOf = n => (db.prepare('SELECT id FROM accounts WHERE name = ?').get(n) || { id: -1 }).id;
  if (req.url.startsWith('/__seen')) {
    const q = new URL(req.url, 'http://x').searchParams;
    db.prepare('UPDATE accounts SET seen = ? WHERE id = ?').run(Date.now() - Number(q.get('ago') || 0), idOf(q.get('name')));
    res.writeHead(200); res.end('{}');
    return;
  }
  if (req.url.startsWith('/__test/mute')) {      // a phone that lost its network: nothing reaches its game any more
    const q = new URL(req.url, 'http://x').searchParams, zn = zones.get(q.get('zone') || '');
    const w = zn && zn.socks.find(x => !x.ended && x.att && x.att.id === q.get('id'));
    if (w) w.muted = true;
    res.writeHead(200); res.end(JSON.stringify({ muted: !!w }));
    return;
  }
  if (req.url.startsWith('/__test/zone')) {      // what a zone holds now (its alarm, the connections listed)
    const zn = zones.get(new URL(req.url, 'http://x').searchParams.get('zone') || '');
    res.writeHead(200);
    res.end(JSON.stringify(zn ? { alarmAt: zn.alarmAt, alarms: zn.alarms, socks: zn.socks.filter(x => !x.ended).map(x => ({ id: x.att && x.att.id, name: x.att && x.att.name, gone: !!(x.att && x.att.gone), hi: !!(x.att && x.att.hi) })) } : {}));
    return;
  }
  if (req.url.startsWith('/__lastweek')) {
    const now = Date.now(), w = W.thaiWeek(now) - 1, d = W.thaiDay(now) - 7;
    for (const [i, [g, t]] of JSON.parse(body.toString() || '[]').entries())
      db.prepare('INSERT OR IGNORE INTO flike (account, other, day, week, at) VALUES (?, ?, ?, ?, ?)').run(idOf(g), idOf(t), d + (i % 5), w, now - 7 * 864e5 + i);
    res.writeHead(200); res.end('{}');
    return;
  }
  // STATIC=<dir>: an exported web build is served here too (the login script put into index.html as the deploy
  // does), so a browser test plays the real web game against this server: http://127.0.0.1:<port>/?online=1
  if (process.env.STATIC && req.method === 'GET' && !req.url.startsWith('/api/') && !req.url.startsWith('/admin/')) {
    const f = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', wasm: 'application/wasm', png: 'image/png', webp: 'image/webp', woff: 'font/woff', json: 'application/json', webmanifest: 'application/manifest+json', jpg: 'image/jpeg' };
    for (const dir of [process.env.STATIC, new URL('../server/web/', import.meta.url).pathname]) {
      if (f.includes('..')) break;
      let body;
      try { body = readFileSync(dir.replace(/\/?$/, '/') + f); } catch (e) { continue; }
      if (f === 'index.html') body = Buffer.from(body.toString().replace('</head>', readFileSync(new URL('../server/web_head.html', import.meta.url), 'utf8') + '</head>'));
      res.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' });
      res.end(body);
      return;
    }
  }
  if (req.url.startsWith('/admin/')) {     // the back office files straight from the repo
    try {
      const f = req.url.split('?')[0].replace(/^\/admin\//, '') || 'index.html';
      // its pictures and font come from the game's assets (as tools/deploy_cbt.py puts them up)
      const ui = { coin: 'ui_icon_coin_normal', gold: 'ui_icon_gold_normal', map: 'ui_icon_map_normal', friends: 'ui_icon_friends_normal',
        bag: 'ui_icon_bag_normal', settings: 'ui_icon_settings_normal', chat: 'ui_icon_chat_normal', emote: 'ui_icon_emote_normal',
        id: 'ui_id_card_normal', panel: 'ui_panel_window_normal', btn: 'ui_button_mint_normal', btn_down: 'ui_button_mint_pressed', look: 'ui_glyph_look_normal' };
      const fonts = { th400: 'thai-400', th700: 'thai-700', la400: 'latin-400', la700: 'latin-700' };
      const m = f.match(/^img\/(\w+)\.(png|woff)$/);
      const c = f.match(/^img\/c\/(\w+)\.png$/);
      const src = c ? '../server/admin_icons/' + c[1] + '.png' : !m ? '../server/admin/' + f
        : m[2] === 'woff' ? `../assets/fonts/noto-sans-thai-${fonts[m[1]]}-normal.woff`
        : m[1].startsWith('zone_') ? `../assets/sprites/ui/zone_thumbs/zone_thumb_${m[1].slice(5)}.png` : `../assets/sprites/ui/${ui[m[1]]}.png`;
      const body = readFileSync(new URL(src, import.meta.url));
      res.writeHead(200, { 'content-type': ADMIN_TYPES[f.split('.').pop()] || 'application/octet-stream' });
      res.end(body);
    } catch (e) { res.writeHead(404); res.end(); }
    return;
  }
  const r = await W.default.fetch(new Request('http://127.0.0.1:' + port + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body }), env, { waitUntil() {} });
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, () => console.log('LOCALSERVER ' + port + ' ' + tok));

// zone sockets too when WS_MODULE points at the 'ws' package (npm i ws): each zone is the real Zone class
// over stand-ins for Cloudflare's socket and storage, so two game clients can meet, chat and play O-X here
if (process.env.GATE_OFF) db.exec("INSERT OR REPLACE INTO settings (k, v) VALUES ('gate', 'off')");
// MAINT=<minutes>: the server is closed (ปิดเซิร์ฟ) for that long from now, MAINT=0 until opened again, MAINT=obt until
// the open beta (as on 31 Dec), to see the notice
if (process.env.MAINT !== undefined) db.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('maint', ?)")
  .run(JSON.stringify({ mode: 'on', msg: process.env.MAINT_MSG || '', until: process.env.MAINT === 'obt' ? Date.UTC(2026, 11, 31, 17)
    : Number(process.env.MAINT) > 0 ? Date.now() + Number(process.env.MAINT) * 60e3 : 0 }));
if (process.env.WS_MODULE) {
  const { WebSocketServer } = await import(process.env.WS_MODULE);
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', async (req, sock, head) => {
    // the worker's own /api/ws decides (sign-in, whitelist, name, zone, title, first steps) and the zone's own
    // fetch takes the socket in (a full zone, the same account already there), as on Cloudflare
    const r = await W.default.fetch(new Request('http://127.0.0.1:' + port + req.url, { headers: { upgrade: 'websocket' } }), env, { waitUntil() {} }).catch(() => null);
    const w = r && r.upgraded && r.upgraded.server;
    const zn = w && [...zones.values()].find(z => z.socks.includes(w));
    if (!zn) { sock.destroy(); return; }
    wss.handleUpgrade(req, sock, head, ws => {
      w.ws = ws;
      ws.on('message', d => {
        const t = d.toString();
        if (zn.auto && t === zn.auto.request) { if (!w.muted) { w.autoAt = Date.now(); w.send(zn.auto.response); } return; }
        if (!w.muted) zn.z.webSocketMessage(w, t);
      });
      // the runtime tells the zone when a connection has ended, whoever closed it
      ws.on('close', (code, why) => { if (!w.ended) { w.ended = true; zn.z.webSocketClose(w, code, String(why || ''), true); } });
    });
  });
}
