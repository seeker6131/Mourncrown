// The server-side economy against a real SQLite (node:sqlite): node --no-warnings tools/econtest.mjs
// Tries the honest paths and the cheats: the server must refuse anything the state does not allow.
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
  async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => ({ meta: { changes: s._st().run(...s.args).changes } })); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const env = { DB, GOOGLE_CLIENT_ID: 'x', WEB: {}, ZONE: {} };
db.exec("INSERT INTO settings (k, v) VALUES ('gate', 'off')");
const sha = s => createHash('sha256').update(s).digest('hex');
const tok = {};
for (const [i, n] of [[1, 'A'], [2, 'B'], [3, 'Dev']]) {
  db.prepare('INSERT INTO accounts (google, name, name_key, created, seen) VALUES (?,?,?,?,?)').run('g' + i, n, n.toLowerCase(), 1, 1);
  tok[n] = String(i).repeat(64);
  db.prepare('INSERT INTO sessions (token, account, expires) VALUES (?,?,?)').run(sha(tok[n]), i, Date.now() + 1e9);
}
db.exec('INSERT INTO devs (account) VALUES (3)');
const call = async (who, method, path, body) => {
  const r = await W.default.fetch(new Request('https://x' + path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { Authorization: 'Bearer ' + tok[who] } }), env, { waitUntil() {} });
  return { code: r.status, d: await r.json().catch(() => ({})) };
};
const act = async (who, ops, rid) => (await call(who, 'POST', '/api/act', { ops: ops.map(([op, a]) => ({ op, a })), rid })).d;
const setState = (uid, f) => { const r = db.prepare('SELECT data FROM gstate WHERE account = ?').get(uid); const s = JSON.parse(r.data); f(s); db.prepare('UPDATE gstate SET data = ?, ver = ver + 1 WHERE account = ?').run(JSON.stringify(s), uid); };
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

// a new player starts with nothing; the dev gets the team grant
let r = await call('A', 'GET', '/api/me');
ok(r.code === 200 && r.d.state.coins === 0 && r.d.state.gold === 0, 'new player: 0 coins 0 gold');
r = await call('Dev', 'GET', '/api/me');
ok(r.d.dev && r.d.state.coins === E.K.DEV_MONEY && r.d.state.vip, 'developer gets the grant from the server');

// buying with no money, negative and silly amounts, unknown things
let x = await act('A', [['buy_item', { id: 'bait', n: 10 }], ['buy_item', { id: 'bait', n: -5 }], ['buy_item', { id: 'gold_bar', n: 1 }], ['sell_item', { id: 'fish_goldfish', n: 99 }], ['hack', {}]]);
ok(x.res.every(v => !v.ok) && x.state.coins === 0 && !x.state.storage.bait, 'no money / negative / fake item / selling what you do not have / unknown op: all refused');
ok(x.res[0].msg === 'เหรียญไม่พอ', 'the refusal says why in Thai');
// the starter gift once only
x = await act('A', [['starter', { kind: 'rod' }], ['starter', { kind: 'seeds' }]]);
ok(x.res[0].ok && !x.res[1].ok && x.state.storage.rod === 1 && x.state.storage.bait === 30 && !x.state.storage.seed_spinach, 'starter gift: one, once');

// fishing: the server rolls the fish, a pull too soon is not a catch
x = await act('A', [['fish_cast'], ['fish_pull']]);
ok(x.res[0].ok && !x.res[1].ok && x.state.storage.bait === 29, 'pull right after the cast: no fish, bait gone');
// some pulls snap the line or the fish gets away (nothing caught): pull until something is caught
const misses = new Set();
do {
  setState(1, s => { s.fish = { at: Date.now() - 8000 }; });
  x = await act('A', [['fish_pull']]);
  if (x.res[0].ok && !x.res[0].fish) misses.add(x.res[0].miss);
} while (x.res[0].ok && !x.res[0].fish);
const fish = x.res[0].fish;
ok(x.res[0].ok && fish && x.state.storage[fish] === 1, 'a pull after the bite: the server picks the catch -> ' + fish + (misses.size ? ' (before that: ' + [...misses].join(', ') + ')' : ''));
let seen = new Set();
for (let i = 0; i < 300; i++) { const o = E.act({ fish: { at: 0 }, storage: {} }, 'fish_pull', {}, { now: 9000 }); seen.add(o.fish || '_' + o.miss); }
ok(['_snap', '_escape', 'fish_junk_can', 'fish_junk_bottle', 'fish_tilapia'].every(k => seen.has(k)), '300 pulls: line snaps, fish escape, cans, bottles and fish all happen');
x = await act('A', [['fish_pull']]);
ok(!x.res[0].ok, 'a second pull on the same cast catches nothing');
// sell it: the price is the server's
const price = E.DATA.items[fish].sell;
x = await act('A', [['sell_item', { id: fish, n: 5 }]]);
ok(x.res[0].ok && x.res[0].n === 1 && x.state.coins === price, 'sell 5 when you have 1: sells 1 for ' + price);

// give A some money the honest way for the rest (the team in the back office, with a reason)
r = await call('Dev', 'POST', '/api/admin/player', { id: 1, coins: 12000, gold: 30, reason: 'ทดสอบ' });
ok(r.d.ok, 'back office: give 12000 coins (and 30 gold, ignored) with a reason');
r = await call('Dev', 'POST', '/api/admin/player', { id: 1, coins: 5000 });
ok(r.code === 400, 'back office: no reason, no change');
r = await call('A', 'POST', '/api/admin/player', { id: 1, coins: 5000, reason: 'x' });
ok(r.code === 403, 'a player cannot use the back office');

// a resend of the same request (lost answer) is not counted twice
x = await act('A', [['buy_item', { id: 'bait', n: 10 }]], 'rid0001');
const c1 = x.state.coins;
x = await act('A', [['buy_item', { id: 'bait', n: 10 }]], 'rid0001');
ok(x.state.coins === c1 && x.state.storage.bait === 39, 'same rid again: answered, not charged twice');

// clothes: price from the server, top-up pieces refused, wearing only what you own
const cheap = Object.entries(E.DATA.clothes).find(([id, c]) => c.cur === 'coins' && c.sex.includes('male') && !E.DATA.default_outfit.male[c.slot] !== id && !Object.values(E.DATA.starter_pieces.male).flat().includes(id) && !Object.values(E.DATA.default_outfit.male).includes(id));
const gold = Object.entries(E.DATA.clothes).find(([id, c]) => c.cur === 'gold' && c.sex.includes('male') && c.amount > 30);
x = await act('A', [['profile', { sex: 'male', outfit: { hat: 'hat_crown_gold' }, name: 'A', tint: 0 }]]);
ok(!x.res[0].ok, 'wearing a crown you never bought: refused');
x = await act('A', [['buy_clothes', { id: cheap[0] }]]);
ok(x.res[0].ok && x.state.owned.includes(cheap[0]) && x.state.coins === c1 - cheap[1].amount, 'buy ' + cheap[0] + ' for ' + cheap[1].amount);
x = await act('A', [['profile', { sex: 'male', outfit: { [cheap[1].slot]: cheap[0] }, name: 'A', tint: 0 }]]);
ok(x.res[0].ok && x.state.player.outfit[cheap[1].slot] === cheap[0], 'then wearing it is fine');
ok(gold && x.state.gold === 0, 'VIP boutique pieces cost gold; the player has none (the player edit in the back office does not give gold)');
x = await act('A', [['buy_clothes', { id: 'top_royal_crimson' }]]); ok(!x.res[0].ok && x.res[0].err === 'vip' && !x.state.owned.includes('top_royal_crimson'), 'a gold piece without the VIP card: refused (' + x.res[0].err + ')');
const other = Object.entries(E.DATA.clothes).find(([id, c]) => c.cur === 'coins' && c.sex.includes('male') && !x.state.owned.includes(id) && id !== cheap[0]);
const cb = x.state.coins;
x = await act('A', [['buy_clothes', { id: other[0], c: 'coins', p: other[1].amount - 1 }], ['buy_clothes', { id: other[0], c: 'gold', p: other[1].amount }]]);
ok(x.res.every(v => !v.ok && v.err === 'price') && !x.state.owned.includes(other[0]) && x.state.coins === cb, 'bought at a price the game showed that is not the price now: refused, nothing charged');
x = await act('A', [['buy_clothes', { id: cheap[0], c: 'coins', p: 1 }]]); ok(x.res[0].ok, 'already owned: fine whatever price was seen');
x = await act('A', [['buy_tint', { i: 99 }], ['vip_pass'], ['scale', { v: 60 }], ['dev_grant']]);
ok(!x.res[0].ok && !x.res[1].ok && x.res[1].err === 'gold' && !x.state.vip && !x.res[2].ok && !x.res[3].ok && x.state.scale === 1, 'bad hair colour refused, VIP card needs ' + E.K.VIP_PASS_GOLD + ' gold, time speed and dev grant: team only');

// gold is gone: the old gold actions do nothing
x = await act('A', [['gold_pack', { n: 100 }], ['coin_pack', { g: 10 }], ['bank_in', { c: 0, g: 10 }]]);
ok(x.res.every(v => !v.ok) && x.state.gold === 0, 'gold packs, coin packs for gold and banking gold: all refused');

// bank: deposit takes the wallet, withdraw pays the fee, no overdraft
const before = x.state.coins;
x = await act('A', [['bank_in', { c: 1000 }], ['bank_in', { c: 1e9 }], ['bank_out', { c: 5000 }], ['bank_out', { c: 500 }]]);
ok(x.res[0].ok && !x.res[1].ok && !x.res[2].ok && x.res[3].ok, 'deposit ok, deposit more than you have refused, overdraft refused, withdraw ok');
ok(x.state.bank_c === 500 && x.state.bank_g === 0 && x.state.coins === before - 1000 + 495, 'balances: bank 500, wallet got 495 (1% fee)');
r = await call('A', 'GET', '/api/bank');
ok(r.d.coins === 500 && r.d.history.length === 2, 'bank history kept by the server');
r = await call('B', 'GET', '/api/bank');
ok(r.d.coins === 0, 'player B sees their own bank only');

// farm: plant needs a seed, harvest needs a grown plant, the yield is the server's
x = await act('A', [['plant', { i: 0, crop: 'corn' }], ['harvest', { i: 0 }], ['buy_item', { id: 'seed_corn', n: 1 }], ['plant', { i: 0, crop: 'corn' }], ['harvest', { i: 0 }], ['plant', { i: 99, crop: 'corn' }]]);
ok(!x.res[0].ok && !x.res[1].ok && x.res[3].ok && !x.res[4].ok && !x.res[5].ok, 'plant without a seed / harvest too early / plot 99: refused');
setState(1, s => { s.plots[0].growth = 100; });
x = await act('A', [['harvest', { i: 0 }]]);
ok(x.res[0].ok && x.state.storage.crop_corn === x.res[0].n && x.res[0].n > 0, 'harvest a grown plant: ' + x.res[0].n + ' corn');

// O-X against the house is gone: the old action is refused
x = await act('A', [['ox_move', { i: 4, bet: 20 }]]);
ok(!x.res[0].ok, 'O-X against the house: gone');

// taxi: the fare is set by the destination (35-100), never by the player
setState(1, s => { s.coins = 1000; s.jailed = false; s.rl = {}; });
x = await act('A', [['taxi', { to: 'farm' }]]);
ok(x.res[0].ok && x.state.coins === 1000 - 95, 'taxi to the farm: 95');
setState(1, s => { s.rl = {}; });
x = await act('A', [['taxi', { to: 'moon' }]]);
ok(!x.res[0].ok && x.state.coins === 905, 'taxi to a made-up place: refused');

// jail: you cannot walk out early, bail costs coins
x = await act('A', [['brawl']]); setState(1, s => { s.rl = {}; }); await act('A', [['brawl']]); setState(1, s => { s.rl = {}; }); await act('A', [['brawl']]); setState(1, s => { s.rl = {}; });
x = await act('A', [['brawl']]);
ok(x.state.jailed, 'four fights in a row: jailed');
x = await act('A', [['release']]);
ok(!x.res[0].ok && x.state.jailed, 'asking to be let out early: refused');
x = await act('A', [['trash'], ['trash']]);
ok(x.res[0].ok && !x.res[1].ok, 'community service: one piece at a time');

// feeding a fainted player: the food comes out of the giver's bag on the server
await call('B', 'GET', '/api/me');
setState(2, s => { s.fainted = true; s.faint_until = Date.now() + 3e5; s.hunger = 0; s.onboarded = true; });
setState(1, s => { s.storage.food_bread = 1; });
ok(await W.default._feed(env, 1, 2, 'food_bread', 'A'), 'A feeds B: B wakes up');
r = await call('B', 'GET', '/api/state');
ok(!r.d.state.fainted && r.d.state.hunger > 0, 'B awake and fed on the server');
r = await call('A', 'GET', '/api/state');
ok(!r.d.state.storage.food_bread, 'the bread left A\'s bag');
ok(!(await W.default._feed(env, 1, 2, 'food_bread', 'A')), 'no bread, or B not fainted: nothing happens');
r = await call('B', 'POST', '/api/act', { ops: [{ op: 'wake' }] });
ok(r.d.res[0].ok, 'wake when not fainted: nothing to do');

// O-X between two players in a zone (the zone server with stand-in sockets): bets held, winner paid less 10%
{
  const sockets = [];
  const store = new Map();
  const zstate = {
    getWebSockets: () => sockets.filter(w => !w.closed),
    acceptWebSocket: () => {},
    storage: { get: async k => store.get(k), put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async k => { store.delete(k); } },
  };
  const mk = (uid, id, name, x) => { const w = { att: { uid: String(uid), name, id, hi: true, x, y: 262, look: null }, inbox: [],
    serializeAttachment(v) { this.att = JSON.parse(JSON.stringify(v)); }, deserializeAttachment() { return this.att; },
    send(t) { this.inbox.push(JSON.parse(t)); }, close() { this.closed = true; } }; sockets.push(w); return w; };
  const Z = new W.Zone(zstate, env);
  const wa = mk(1, 'pa', 'A', 300), wb = mk(2, 'pb', 'B', 340), wc = mk(3, 'pc', 'C', 900);
  const say = (w, m) => Z.webSocketMessage(w, JSON.stringify(m));
  const last = (w, t) => [...w.inbox].reverse().find(m => m.t === t);
  const coins = uid => JSON.parse(db.prepare('SELECT data FROM gstate WHERE account = ?').get(uid).data).coins;
  setState(1, s => { s.coins = 1000; }); setState(2, s => { s.coins = 1000; });
  await say(wa, { t: 'ox_ask', to: 'pb', bet: 77 });
  ok(!last(wb, 'ox_ask'), 'O-X: a made-up bet is not sent');
  await say(wa, { t: 'ox_ask', to: 'pc', bet: 100 });
  ok(!last(wc, 'ox_ask') && /ใกล้/.test(last(wa, 'ox_msg').text), 'O-X: someone far away cannot be asked');
  await say(wa, { t: 'ox_ask', to: 'pb', bet: 100 });
  ok(last(wb, 'ox_ask') && last(wb, 'ox_ask').bet === 100 && last(wb, 'ox_ask').name === 'A', 'O-X: B is asked to play for 100');
  await say(wc, { t: 'ox_yes', from: 'pa' });
  ok(!last(wc, 'ox'), 'O-X: someone who was not asked cannot accept');
  await say(wb, { t: 'ox_yes', from: 'pa' });
  let ga = last(wa, 'ox'), gb = last(wb, 'ox');
  ok(ga && gb && ga.g.you === 'X' && gb.g.you === 'O' && ga.g.turn === 'X' && coins(1) === 900 && coins(2) === 900, 'O-X: game on, both bets (100) held by the server');
  await say(wb, { t: 'ox_move', i: 0 });
  ok(last(wa, 'ox').g.b[0] === '', 'O-X: not your turn, nothing happens');
  for (const [w, i] of [[wa, 0], [wb, 3], [wa, 1], [wb, 4], [wa, 1], [wa, 2]]) await say(w, { t: 'ox_move', i });
  ga = last(wa, 'ox').g; gb = last(wb, 'ox').g;
  ok(ga.over === 'win' && ga.win === 'X' && ga.got === 180 && gb.got === 0, 'O-X: A wins the top row and gets 180 (pot 200 less 10%)');
  ok(coins(1) === 1080 && coins(2) === 900, 'O-X: money on the server: A 1,080, B 900');
  await say(wa, { t: 'ox_move', i: 5 });
  ok(coins(1) === 1080 && store.size === 0, 'O-X: the game is over, no more moves');
  // a draw gives both back; walking away loses
  wa.att.lastOx = 0; await say(wa, { t: 'ox_ask', to: 'pb', bet: 0 });
  await say(wb, { t: 'ox_yes', from: 'pa' });
  for (const [w, i] of [[wa, 0], [wb, 1], [wa, 2], [wb, 4], [wa, 3], [wb, 5], [wa, 7], [wb, 6], [wa, 8]]) await say(w, { t: 'ox_move', i });
  ok(last(wa, 'ox').g.over === 'draw' && coins(1) === 1080 && coins(2) === 900, 'O-X: a draw for nothing, money unchanged');
  wa.att.lastOx = 0;
  await say(wa, { t: 'ox_ask', to: 'pb', bet: 50 });
  await say(wb, { t: 'ox_yes', from: 'pa' });
  ok(coins(1) === 1030 && coins(2) === 850, 'O-X: 50 each held');
  await Z.webSocketClose(wb);
  ok(last(wa, 'ox').g.win === 'X' && coins(1) === 1030 + 90 && coins(2) === 850, 'O-X: B walked away, A gets 90');
  // not enough money: no game, nobody pays (B is back: a new connection, a fresh attachment; the old one is gone)
  wb.closed = false; wb.att = { uid: '2', name: 'B', id: 'pb', hi: true, x: 340, y: 262, look: null };
  wa.att.lastOx = 0; setState(2, s => { s.coins = 10; });
  await say(wa, { t: 'ox_ask', to: 'pb', bet: 500 });
  await say(wb, { t: 'ox_yes', from: 'pa' });
  ok(/ไม่พอ/.test(last(wa, 'ox_msg').text) && coins(1) === 1120 && coins(2) === 10, 'O-X: B cannot cover 500: no game, nothing taken');
  // the other player's clock runs out
  wa.att.lastOx = 0; setState(2, s => { s.coins = 100; });
  await say(wa, { t: 'ox_ask', to: 'pb', bet: 20 });
  await say(wb, { t: 'ox_yes', from: 'pa' });
  await say(wa, { t: 'ox_move', i: 4 });
  await say(wa, { t: 'ox_claim' });
  ok(coins(1) === 1100, 'O-X: claiming before the clock runs out does nothing');
  for (const [k, g] of store) { g.at -= 31000; store.set(k, g); }
  await say(wa, { t: 'ox_claim' });
  ok(last(wa, 'ox').g.win === 'X' && coins(1) === 1100 + 36, 'O-X: B ran out of time, A gets 36');
}

// two writes at once do not lose either
r = await call('B', 'GET', '/api/state');
const bc = r.d.state.coins;
await Promise.all([call('Dev', 'POST', '/api/admin/player', { id: 2, coins: 10, reason: 'ทดสอบ' }), call('Dev', 'POST', '/api/admin/player', { id: 2, coins: 50, reason: 'ทดสอบ' })]);
r = await call('B', 'GET', '/api/state');
ok(r.d.state.coins === bc + 60, 'two requests at the same moment: both counted (+' + (r.d.state.coins - bc) + ')');

// back office sees it all
r = await call('Dev', 'GET', '/api/admin/player?id=1');
ok(r.d.summary && r.d.summary.jailed && r.d.audit.length === 1 && r.d.bank.length === 2, 'back office: player state, audit and bank history');
r = await call('Dev', 'GET', '/api/admin/players');
ok(r.d.players.find(p => p.id === 1).stats.coins === r.d.players.find(p => p.id === 1).stats.coins && r.d.players.length === 3, 'back office: player list with money');
r = await call('Dev', 'POST', '/api/admin/player', { id: 1, release: true, reason: 'ทดสอบ' });
r = await call('A', 'GET', '/api/state');
ok(!r.d.state.jailed, 'back office: let out of jail');

// lumps: a fight gives a lump, only the doctor takes it away (500 + 100 per extra lump, at most 1000)
setState(1, s => { s.jailed = false; s.aggro = 0; s.bumps = 0; s.jail_fights = 0; s.coins = 3000; s.rl = {}; });
x = await act('A', [['treat']]);
ok(!x.res[0].ok && x.state.coins === 3000, 'doctor with no lump: nothing to treat, nothing paid');
x = await act('A', [['brawl']]); setState(1, s => { s.rl = {}; });
x = await act('A', [['brawl']]);
ok(x.state.bumps === 2 && Math.round(x.state.aggro) === 60, 'two fights: two lumps');
x = await act('A', [['tick']]);
ok(x.state.bumps === 2, 'lumps do not go away by themselves');
x = await act('A', [['treat']]);
ok(x.res[0].ok && x.state.bumps === 0 && x.state.coins === 3000 - 600, 'doctor: 2 lumps cost 600, all gone');
// fighting in jail: allowed, but the trash counts for less and bail costs more
setState(1, s => { s.jailed = true; s.aggro = 100; s.jail_fights = 0; s.coins = 50000; s.rl = {}; });
x = await act('A', [['brawl']]);
ok(x.res[0].ok && x.state.jailed && x.state.jail_fights === 1 && x.state.bumps === 1, 'fight in jail: allowed, counted');
setState(1, s => { s.aggro = 70; s.rl = {}; });
x = await act('A', [['trash']]);
ok(Math.abs(x.state.aggro - 66) < 0.1, 'after a jail fight one piece of trash takes off 4 (not 6)');
x = await act('A', [['bail']]);
ok(x.res[0].ok && !x.state.jailed && x.state.coins === 40000 && x.state.jail_fights === 0, 'bail after a jail fight: 10,000');
// a fight with another player (settled in the zone): the attacker gets aggression, both get a lump
setState(1, s => { s.aggro = 0; s.bumps = 0; s.rl = {}; });
setState(2, s => { s.aggro = 0; s.bumps = 0; s.fainted = false; });
ok(await W.default._brawl(env, 1, 2), 'A fights B');
r = await call('B', 'GET', '/api/state');
x = await act('A', [['tick']]);
ok(x.state.bumps === 1 && Math.round(x.state.aggro) === 30 && r.d.state.bumps === 1 && r.d.state.aggro === 0, 'both have a lump, only A is aggressive');
ok(!(await W.default._brawl(env, 1, 2)), 'right away again: refused (one fight at a time)');

// the roadmap: the lottery opens with the open beta (1 Jan 2027 00:00 Thai time) whatever the game asks,
// houses only with their update (not out yet)
{
  const s = E.fresh(Date.parse('2026-12-25T00:00:00+07:00'));
  s.coins = 1000;
  const before = E.act(s, 'lotto', { n: 7 }, { now: Date.parse('2026-12-31T23:59:59+07:00') });
  ok(!before.ok && before.err === 'closed' && before.msg.includes('1 ม.ค. 2027') && s.coins === 1000 && !s.lotto.length,
    'closed beta: the lottery is refused, nothing paid');
  const after = E.act(s, 'lotto', { n: 7 }, { now: Date.parse('2027-01-01T00:00:00+07:00') });
  ok(after.ok && s.coins === 1000 - E.K.LOTTO_PRICE && s.lotto.length === 1, 'from 1 Jan 2027 00:00 Thai time: the lottery sells');
  ok(!E.isOpen('house', Date.parse('2030-01-01T00:00:00Z')) && E.isOpen('fish', 0), 'houses stay closed until their update; other systems are open');
}

// flooding: past 300 requests a minute the actions are refused
let last;
for (let i = 0; i < 305; i++) last = await act('B', [['tick']]);
ok(last.res[0].err === 'busy', 'more than 300 requests a minute: refused');

console.log(bad ? 'ECONTEST FAIL ' + bad : 'ECONTEST PASS');
process.exit(bad ? 1 : 0);
