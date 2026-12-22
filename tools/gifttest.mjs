// The Christmas Secret set: given once to everyone who applied for the closed beta (an application or the whitelist,
// before the open beta opened), nobody else; kept through the closed-beta wipe; never sold.
// Against a real SQLite (node:sqlite) with a made-up clock: node --no-warnings tools/gifttest.mjs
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
const env = { DB, GOOGLE_CLIENT_ID: 'x', WEB: {}, ZONE: { idFromName: z => z, get: () => ({ fetch: async () => new Response('zone') }) } };
const sha = s => createHash('sha256').update(s).digest('hex');
let NOW = 0;
const thai = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h - 7, mi);
Date.now = () => NOW;
NOW = thai(2026, 12, 21, 12);
const OBT = thai(2027, 1, 1);
const toks = {};
// A applied (waiting), W was approved into the whitelist, X never applied, L applied after the open beta began
for (const [i, n] of ['A', 'W', 'X', 'L'].entries()) {
  db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g' + i, n, n.toLowerCase(), thai(2026, 12, 20), 1);
  toks[n] = String.fromCharCode(97 + i).repeat(64);
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(toks[n]), i + 1, OBT + 365 * 864e5);
}
db.prepare("INSERT INTO settings (k, v) VALUES ('gate', 'off')").run();
db.prepare('INSERT INTO applications (account, at, platform) VALUES (1, ?, ?)').run(thai(2026, 12, 19), 'android');
db.prepare('INSERT INTO whitelist (account, added, note) VALUES (2, ?, ?)').run(thai(2026, 12, 18), 'สมัคร ios');
const call = async (who, method, path, body) => {
  const r = await W.default.fetch(new Request('https://x' + path, { method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + (toks[who] || '') } }), env, { waitUntil() {} });
  const text = await r.text();
  let d = {}; try { d = JSON.parse(text); } catch (e) {}
  return { code: r.status, d, text };
};
const stateOf = id => JSON.parse(db.prepare('SELECT data FROM gstate WHERE account = ?').get(id).data);
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

const XMAS = (E.DATA.gifts || {}).xmas || [];
ok(XMAS.length === 6 && XMAS.every(id => E.DATA.clothes[id]), 'the set: 6 pieces the server knows -> ' + XMAS.join(' '));
ok(XMAS.every(id => E.DATA.clothes[id].cur === 'none' && E.DATA.clothes[id].tier === 'SECRET'), 'none of them is sold, tier SECRET');
ok(['male', 'female'].every(sex => ['top', 'bottom', 'hat'].every(sl => XMAS.some(id => E.DATA.clothes[id].slot === sl && E.DATA.clothes[id].sex.includes(sex)))),
  'a top, a bottom and a hat for each sex');
const has = id => XMAS.every(x => stateOf(id).owned.includes(x));
const toasted = r => (r.d.ev || []).some(e => e.t === 'toast' && /Secret/.test(e.text));
let r = await call('A', 'GET', '/api/me');
ok(r.code === 200 && has(1) && toasted(r), 'A (applied) gets the set and is told so');
r = await call('A', 'GET', '/api/state');
ok(has(1) && !toasted(r) && stateOf(1).owned.filter(x => x === XMAS[0]).length === 1, 'only once: no second message, no doubles');
r = await call('W', 'GET', '/api/state');
ok(r.code === 200 && has(2) && toasted(r), 'W (whitelisted) gets it');
r = await call('X', 'GET', '/api/me');
ok(r.code === 200 && XMAS.every(x => !stateOf(3).owned.includes(x)) && !toasted(r), 'X (never applied) does not');
NOW = OBT + 3600e3;
db.prepare('INSERT INTO applications (account, at, platform) VALUES (4, ?, ?)').run(NOW, 'pc');
r = await call('L', 'GET', '/api/me');
ok(r.code === 200 && XMAS.every(x => !stateOf(4).owned.includes(x)), 'L (applied after the open beta began) does not');
// buying it: refused, it is not sold
r = await call('X', 'POST', '/api/act', { ops: [{ op: 'buy_clothes', a: { id: XMAS[0] } }] });
ok(r.d.res && r.d.res[0] && !r.d.res[0].ok && !stateOf(3).owned.includes(XMAS[0]), 'X cannot buy it -> ' + JSON.stringify(r.d.res && r.d.res[0]));
// wearing it: A can, X cannot
r = await call('A', 'POST', '/api/act', { ops: [{ op: 'profile', a: { sex: 'male', name: 'เอ', outfit: { top: 'top_xmas_santa', bottom: 'bottom_xmas_santa', shoes: 'shoes_sneakers_red', hair: 'hair_messy_brown', hat: 'hat_xmas_santa' } } }] });
ok(r.d.res && r.d.res[0] && r.d.res[0].ok && stateOf(1).player.outfit.hat === 'hat_xmas_santa', 'A wears the Santa set -> ' + JSON.stringify(r.d.res && r.d.res[0]));
r = await call('X', 'POST', '/api/act', { ops: [{ op: 'profile', a: { sex: 'male', name: 'เอ็กซ์', outfit: { top: 'top_xmas_santa', bottom: 'bottom_xmas_santa', shoes: 'shoes_sneakers_red', hair: 'hair_messy_brown' } } }] });
ok(r.d.res && r.d.res[0] && !r.d.res[0].ok, 'X cannot wear what it does not own');
// its window is shown once per character: the server remembers, and nobody without the gift can say they saw it
{
  const s = E.fresh(NOW);
  ok(!E.act(s, 'gift_seen', {}, { now: NOW }).ok && !(s.gifts || {}).seen, 'no gift: nothing to have seen');
  E.giftCbt(s, NOW, []);
  ok(E.view(s, NOW).gifts.xmas === NOW && !E.view(s, NOW).gifts.seen, 'the game is told about a gift not seen yet');
  ok(E.act(s, 'gift_seen', {}, { now: NOW + 5 }).ok && E.act(s, 'gift_seen', {}, { now: NOW + 9 }).ok && s.gifts.seen === NOW + 5, 'seen, once');
}
// the closed-beta wipe keeps the gift (and does not give it again)
{
  const s = stateOf(1);
  const n = E.wipeCbt(s, NOW);
  ok(XMAS.every(x => n.owned.includes(x)) && n.gifts && n.gifts.xmas, 'the wipe keeps the set -> ' + JSON.stringify(n.gift));
  const ev = [];
  ok(!E.giftCbt(n, NOW, ev) && !ev.length, 'and it is not given twice after the wipe');
}
console.log(bad ? 'GIFT FAIL ' + bad : 'GIFT PASS');
process.exit(bad ? 1 : 0);
