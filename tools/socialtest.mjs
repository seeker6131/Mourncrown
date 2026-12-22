// Friends between players, private messages, hearts for outfits, the weekly fashion top 3 and the first steps,
// on the real worker + zones against SQLite (node:sqlite): node --no-warnings tools/socialtest.mjs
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
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => /^\s*SELECT/i.test(s.sql) ? { results: s._st().all(...s.args), meta: { changes: 0 } } : { meta: { changes: s._st().run(...s.args).changes } }); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };

// zones: the real Zone class over stand-in sockets; a join is made from the headers the worker sends
const zones = new Map(), joins = new Map();
let sawAdminOnJoin = false;
const zoneOf = name => {
  if (!zones.has(name)) {
    const socks = [], store = new Map();
    const state = { getWebSockets: () => socks.filter(w => !w.closed), acceptWebSocket: () => {},
      storage: { get: async k => store.get(k), put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async k => { store.delete(k); } } };
    zones.set(name, { z: new W.Zone(state, env), socks });
  }
  return zones.get(name);
};
const env = { DB, GOOGLE_CLIENT_ID: '', WEB: {}, ZONE: { idFromName: z => z, get: id => ({ fetch: async req => {
  if (req.headers.get('x-uid')) {
    if (req.headers.get('x-admin')) sawAdminOnJoin = true;
    joins.set(req.headers.get('x-join-key'), { zone: id, uid: req.headers.get('x-uid'), name: decodeURIComponent(req.headers.get('x-name') || ''), dev: req.headers.get('x-dev') === '1', star: Number(req.headers.get('x-star')) || 0 });
    return new Response('joined');
  }
  return zoneOf(id).z.fetch(req);
} }) } };
const sha = s => createHash('sha256').update(s).digest('hex');
const P = {};
for (const [i, n] of ['เอ', 'บี', 'ซี', 'ดี'].entries()) {
  const id = db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g' + i, n, n.toLowerCase(), 1, Date.now()).lastInsertRowid;
  const tok = String(i + 1).repeat(64).slice(0, 64).replace(/[^0-9a-f]/g, 'a');
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tok), id, Date.now() + 1e9);
  db.prepare('INSERT INTO whitelist (account, added) VALUES (?, 1)').run(id);
  P[n] = { id: Number(id), tok, name: n };
}
db.exec("INSERT INTO settings (k, v) VALUES ('open_at', '1')");
const call = async (who, method, path, body, headers = {}) => {
  const r = await W.default.fetch(new Request('https://x' + path, { method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + who.tok, 'content-type': 'application/json', ...headers } }), env, { waitUntil() {} });
  return { code: r.status, d: await r.json().catch(() => ({})) };
};
const state = who => JSON.parse(db.prepare('SELECT data FROM gstate WHERE account = ?').get(who.id).data);
const wait = ms => new Promise(r => setTimeout(r, ms));
// a player opens a zone: the worker's own /api/ws decides, then the socket says hi
async function join(who, zone, extra = {}) {
  const key = Math.random().toString(16).slice(2);
  const r = await W.default.fetch(new Request('https://x/api/ws?zone=' + zone, { headers: { Authorization: 'Bearer ' + who.tok, upgrade: 'websocket', 'x-join-key': key, ...extra } }), env, { waitUntil() {} });
  const j = joins.get(key);
  if (r.status !== 200 || !j) { console.log('join refused', zone, r.status, await r.text()); return null; }
  const zn = zoneOf(zone);
  const w = { got: [], att: { uid: j.uid, name: j.name, dev: j.dev, star: j.star, id: Math.random().toString(16).slice(2, 10), hi: false, x: 330, y: 262, dir: 'south', w: false, look: null, lastSay: 0, lastFeed: 0 },
    serializeAttachment(v) { this.att = JSON.parse(JSON.stringify(v)); }, deserializeAttachment() { return this.att; },
    send(t) { this.got.push(JSON.parse(t)); }, close() { this.closed = true; } };
  zn.socks.push(w);
  await zn.z.webSocketMessage(w, JSON.stringify({ t: 'hi', x: 300, y: 262, dir: 'south', look: { sex: 'male', outfit: {} } }));
  who.ws = w; who.zone = zone;
  return w;
}
async function leave(who) { const zn = zoneOf(who.zone); who.ws.closed = true; await zn.z.webSocketClose(who.ws); who.ws = null; }
const said = (who, t, k) => who.ws && who.ws.got.find(m => m.t === t && (!k || m.k === k));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const { เอ: A, บี: B, ซี: C, ดี: D } = P;
let r;

// ------------------------------------------------ zones: hospital is shared now, x-admin from a game is dropped
for (const x of [A, B, C, D]) await call(x, 'GET', '/api/me');
ok(await join(C, 'hospital'), 'the hospital is a shared zone (joins)');
await leave(C);
await join(A, 'plaza', { 'x-admin': '1' });
ok(!sawAdminOnJoin, 'an x-admin header sent by a game never reaches the zone');
ok(state(A).guide.plaza === 1, 'first step: arriving at the plaza is marked by the server');
await join(B, 'plaza');
ok(said(A, 'join') && said(A, 'join').p.star === 0, 'others see the newcomer (no title)');

// ------------------------------------------------ friend requests
r = await call(A, 'POST', '/api/social', { op: 'ask', name: 'นี่ไม่มีจริง' });
ok(!r.d.ok, 'unknown name: refused -> ' + r.d.msg);
r = await call(A, 'POST', '/api/social', { op: 'ask', name: A.name });
ok(!r.d.ok, 'cannot befriend yourself -> ' + r.d.msg);
r = await call(A, 'POST', '/api/social', { op: 'ask', name: B.name });
ok(r.d.ok, 'A asks B -> ' + r.d.msg);
await wait(5);
ok(said(B, 'social', 'ask') && said(B, 'social', 'ask').name === A.name, 'B gets the request live through the zone');
r = await call(B, 'GET', '/api/social');
ok(r.d.asks.length === 1 && r.d.asks[0].name === A.name, 'B sees the request in the list');
ok(r.d.counts.plaza === 2, 'head count: 2 in the plaza -> ' + JSON.stringify(r.d.counts));
r = await call(A, 'GET', '/api/social');
ok(r.d.sent[0] === B.name && r.d.friends.length === 0, 'A sees it as sent, not yet a friend');
r = await call(C, 'POST', '/api/social', { op: 'yes', name: A.name });
ok(!r.d.ok, 'C cannot accept a request that was not to C');
r = await call(B, 'POST', '/api/social', { op: 'yes', name: A.name });
ok(r.d.ok && r.d.friends, 'B accepts -> ' + r.d.msg);
ok(said(A, 'social', 'yes'), 'A hears it live');
ok(state(A).guide.friend === 1 && state(B).guide.friend === 1, 'first step: both have a player friend');
r = await call(A, 'GET', '/api/social');
const fb = r.d.friends[0];
ok(fb && fb.name === B.name && fb.online && fb.zone === 'plaza' && fb.look && fb.look.sex, 'A: B is online in the plaza, with B\'s look -> ' + JSON.stringify(fb));
ok(r.d.sent.length === 0, 'the request is gone');
// C asks D, D asks C back: that is a yes
await call(C, 'POST', '/api/social', { op: 'ask', name: D.name });
r = await call(D, 'POST', '/api/social', { op: 'ask', name: C.name });
ok(r.d.ok && r.d.friends, 'asking back is a yes -> ' + r.d.msg);
r = await call(D, 'GET', '/api/social');
ok(r.d.friends.length === 1 && r.d.friends[0].name === C.name, 'D has C as a friend');

// ------------------------------------------------ private messages
r = await call(A, 'POST', '/api/social', { op: 'dm', name: B.name, text: 'สวัสดีบี ไปตกปลากัน' });
ok(r.d.ok, 'A writes to B');
ok(said(B, 'dm') && said(B, 'dm').text === 'สวัสดีบี ไปตกปลากัน' && said(B, 'dm').name === A.name, 'B gets it live');
r = await call(A, 'POST', '/api/social', { op: 'dm', name: B.name, text: 'อีกข้อความ' });
ok(!r.d.ok, 'a second message right away: slow down -> ' + r.d.msg);
r = await call(A, 'POST', '/api/social', { op: 'dm', name: C.name, text: 'hi' });
ok(!r.d.ok, 'not friends: no private message -> ' + r.d.msg);
r = await call(B, 'GET', '/api/social');
ok(r.d.friends[0].unread === 1, 'B: 1 unread from A');
r = await call(B, 'GET', '/api/dm?with=' + encodeURIComponent(A.name));
ok(r.d.ok && r.d.msgs.length === 1 && r.d.msgs[0].mine === false && r.d.msgs[0].text.startsWith('สวัสดี'), 'B reads the thread');
r = await call(B, 'GET', '/api/social');
ok(r.d.friends[0].unread === 0, 'read: no unread left');
r = await call(A, 'GET', '/api/dm?with=' + encodeURIComponent(B.name));
ok(r.d.msgs[0].mine === true, 'A sees it as their own');
await wait(750);
r = await call(A, 'POST', '/api/social', { op: 'dm', name: B.name, text: 'x'.repeat(300) });
ok(r.d.ok && r.d.text.length === 120, 'long messages are cut to 120 characters');

// ------------------------------------------------ hearts for outfits
const zp = zoneOf('plaza').z;
await zp.webSocketMessage(A.ws, JSON.stringify({ t: 'like', to: B.ws.att.id }));
let liked = said(A, 'liked');
ok(liked && liked.ok && liked.left === 4, 'A likes B\'s outfit: 4 hearts left -> ' + JSON.stringify(liked));
ok(said(B, 'like') && said(B, 'like').from === A.name, 'B is told who liked it');
ok(B.ws.got.some(m => m.t === 'emo' && m.k === 'love' && m.id === B.ws.att.id), 'everyone here sees hearts over B');
ok(state(A).guide.like === 1, 'first step: liked someone');
A.ws.att.lastLike = 0; A.ws.got = [];
await zp.webSocketMessage(A.ws, JSON.stringify({ t: 'like', to: B.ws.att.id }));
liked = said(A, 'liked');
ok(liked && !liked.ok, 'the same person twice in a day: refused -> ' + (liked && liked.msg));
A.ws.got = []; A.ws.att.lastLike = 0;
await zp.webSocketMessage(A.ws, JSON.stringify({ t: 'like', to: A.ws.att.id }));
ok(!said(A, 'liked'), 'yourself: nothing happens');
await join(C, 'park');
C.ws.got = [];
await zoneOf('park').z.webSocketMessage(C.ws, JSON.stringify({ t: 'like', to: B.ws.att.id }));
ok(!said(C, 'liked'), 'someone in another zone cannot like B');
// the day's 5 hearts
const day = W.thaiDay(Date.now()), week = W.thaiWeek(Date.now());
for (const o of [101, 102, 103, 104]) db.prepare('INSERT INTO flike (account, other, day, week, at) VALUES (?, ?, ?, ?, ?)').run(A.id, o, day, week, Date.now());
r = await W.default._likeOutfit(env, A.id, D.id);
ok(!r.ok, '5 hearts used today: refused -> ' + r.msg);

// ------------------------------------------------ the weekly board and its prizes
r = await call(C, 'GET', '/api/fashion');
ok(r.d.ok && r.d.top[0] && r.d.top[0].name === B.name && r.d.top[0].likes === 1 && r.d.top[0].look, 'this week: B is first with 1 heart -> ' + JSON.stringify(r.d.top[0]));
ok(r.d.me.left === 5 && r.d.ends > Date.now(), 'C still has 5 hearts today; the week ends later');
r = await call(B, 'GET', '/api/fashion');
ok(r.d.me.likes === 1 && r.d.me.rank === 1, 'B: 1 heart, rank 1');
// last week: D 5 hearts, B 3, C 2 (too few for a prize)
const lw = week - 1, at = Date.now() - 8 * 864e5;
const give = (to, n) => { for (let i = 0; i < n; i++) db.prepare('INSERT INTO flike (account, other, day, week, at) VALUES (?, ?, ?, ?, ?)').run(900 + i, to.id, day - 8, lw, at + i); };
give(D, 5); give(B, 3); give(C, 2);
db.prepare('DELETE FROM fwin WHERE week = ?').run(lw);   // the board above already closed last week (empty then)
const coins = x => state(x).coins;
const before = { D: coins(D), B: coins(B), C: coins(C) };
await Promise.all([W.default._settleWeek(env, lw), W.default._settleWeek(env, lw), call(A, 'GET', '/api/fashion')]);
ok(coins(D) === before.D + W.FASHION_PRIZES[0] && state(D).star.rank === 1 && state(D).star.week === lw, 'last week: D first, +' + W.FASHION_PRIZES[0] + ' once, title rank 1 -> ' + (coins(D) - before.D));
ok(coins(B) === before.B + W.FASHION_PRIZES[1] && state(B).star.rank === 2, 'B second, +' + W.FASHION_PRIZES[1] + ' once');
ok(coins(C) === before.C && !state(C).star, 'C (2 hearts) gets nothing');
await W.default._settleWeek(env, lw);
ok(coins(D) === before.D + W.FASHION_PRIZES[0], 'settling again pays nothing more');
r = await call(A, 'GET', '/api/fashion');
ok(r.d.last.length === 2 && r.d.last[0].name === D.name && r.d.last[0].prize === W.FASHION_PRIZES[0], 'the board shows last week\'s winners');
// the title follows the winner into a zone
const dws = await join(D, 'plaza');
ok(dws && dws.att.star === 1, 'D wears the title in the zone');
ok(A.ws.got.some(m => m.t === 'join' && m.p.name === D.name && m.p.star === 1), 'others see D as last week\'s number 1');

// ------------------------------------------------ first steps: rewards paid once, by the server
const act = async (who, ops) => (await call(who, 'POST', '/api/act', { ops })).d;
let c0 = state(A).coins;
r = await act(A, [{ op: 'guide_claim', a: { k: 'plaza' } }, { op: 'guide_claim', a: { k: 'plaza' } }, { op: 'guide_claim', a: { k: 'fish' } }, { op: 'guide_claim', a: { k: 'all' } }]);
ok(r.res[0].ok && !r.res[1].ok && !r.res[2].ok && !r.res[3].ok, 'claim: plaza paid once, fish not done yet, the bonus not yet -> ' + JSON.stringify(r.res.map(x => x.ok)));
ok(state(A).coins === c0 + 20, 'plaza reward 20 -> ' + (state(A).coins - c0));
r = await act(A, [{ op: 'dev_grant' }, { op: 'talk', a: { npc: 'มะปราง' } }, { op: 'buy_item', a: { id: 'food_candy', n: 1 } }, { op: 'eat', a: { id: 'food_candy' } }]);
ok(state(A).guide.talk === undefined && state(A).guide.eat === 1, 'eating marks its step; greeting the townsfolk is not a step any more (22 Dec: no townsfolk)');

// ------------------------------------------------ unfriend
r = await call(B, 'POST', '/api/social', { op: 'remove', name: A.name });
ok(r.d.ok, 'B removes A');
r = await call(A, 'GET', '/api/social');
ok(r.d.friends.length === 0, 'gone from both lists');
await wait(750);
r = await call(A, 'POST', '/api/social', { op: 'dm', name: B.name, text: 'ยังอยู่ไหม' });
ok(!r.d.ok, 'no more private messages');

console.log(bad ? 'SOCIALTEST FAIL ' + bad : 'SOCIALTEST PASS');
process.exit(bad ? 1 : 0);
