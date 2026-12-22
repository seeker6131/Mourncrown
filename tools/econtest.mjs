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
for (let i = 0; i < 300; i++) { const o = E.act({ fish: { at: 0 }, storage: {}, guide: { fish: 1 } }, 'fish_pull', {}, { now: 9000 }); seen.add(o.fish || '_' + o.miss); }
ok(['_snap', '_escape', 'fish_junk_can', 'fish_junk_bottle', 'fish_tilapia'].every(k => seen.has(k)), '300 pulls: line snaps, fish escape, cans, bottles and fish all happen');
// a new player's first fish: it bites after 3-4.5 s and is always a real fish; once it is in the bag, the usual rules
{
  const kinds = new Set();
  let all = true;
  for (let i = 0; i < 400; i++) {
    const s = { fish: { at: 0 }, storage: {}, guide: {} };
    const o = E.act(s, 'fish_pull', {}, { now: 3100 });
    all = all && o.ok && String(o.fish).startsWith('fish_') && !String(o.fish).startsWith('fish_junk') && s.guide.fish === 1 && s.storage[o.fish] === 1;
    kinds.add(o.fish);
  }
  ok(all, 'the first fish: 400 of 400 pulls after 3 s are a real fish -> ' + [...kinds].join(', '));
  ok(!E.act({ fish: { at: 0 }, storage: {}, guide: {} }, 'fish_pull', {}, { now: 500 }).ok, 'the first fish too: a pull half a second after the cast is no catch');
  ok([1, 2].every(m => !E.act({ fish: { at: 0 }, storage: {}, guide: { fish: m } }, 'fish_pull', {}, { now: 3100 }).ok), 'after the first fish: 3 s is too soon again');
  ok(!E.act({ fish: { at: 0, sea: true }, storage: {}, guide: {} }, 'fish_pull', {}, { now: 3100 }).ok, 'off the island: no such help');
}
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

// one starter set (owner, 2026-12-22): the look chosen at the checkpoint and nothing else
{
  const T = Date.parse('2026-12-22T22:00:00+07:00'), F = E.FREE, free = s => s.owned.filter(id => F.includes(id)).sort();
  const s = E.fresh(T), look = { hair: 'hair_bowlcut', top: 'top_flannel_red', bottom: 'bottom_shorts_jeans', shoes: 'shoes_sneakers_red' };
  const set = Object.values(look).sort().join();
  ok(!s.owned.length && F.length === 17, 'before the checkpoint: no clothes of their own (17 free pieces to choose from)');
  ok(E.act(s, 'profile', { sex: 'male', outfit: { ...look, top: 'top_hoodie_yellow' }, name: 'A' }, { now: T }).ok && E.act(s, 'profile', { sex: 'male', outfit: look, name: 'A' }, { now: T }).ok, 'at the checkpoint: any free piece can be tried on');
  E.act(s, 'starter', { kind: 'rod' }, { now: T });
  ok(s.owned.slice().sort().join() === set, 'after it: only the chosen look, 4 pieces -> ' + s.owned.join(' '));
  ok(E.act(s, 'profile', { sex: 'male', outfit: look, name: 'A' }, { now: T }).ok && !E.act(s, 'profile', { sex: 'male', outfit: { ...look, top: 'top_hoodie_yellow' }, name: 'A' }, { now: T }).ok, 'the look can be worn, a piece not chosen cannot');
  s.coins = 1000;
  ok(E.act(s, 'buy_clothes', { id: 'top_hoodie_yellow' }, { now: T }).ok && s.coins === 1000 - E.DATA.clothes.top_hoodie_yellow.amount && E.act(s, 'profile', { sex: 'male', outfit: { ...look, top: 'top_hoodie_yellow' }, name: 'A' }, { now: T }).ok, 'it is bought like everything else, then worn');
  const plain = E.DATA.default_outfit.female;
  ok(E.act(s, 'profile', { sex: 'female', outfit: plain, name: 'A' }, { now: T }).ok && free(s).length === 9, 'changing sex: the plain set of the other sex, once');
  ok(E.act(s, 'profile', { sex: 'male', outfit: look, name: 'A' }, { now: T }).ok && E.act(s, 'profile', { sex: 'female', outfit: plain, name: 'A' }, { now: T }).ok && free(s).length === 9, 'and back and forth: nothing more');
  ok(!E.act(s, 'profile', { sex: 'female', outfit: { ...plain, hair: 'hair_long_black' }, name: 'A' }, { now: T }).ok, 'the other sex has only its plain set too');
  E.catchUp(s, T + 1000);
  ok(free(s).length === 9 && s.owned.includes('top_hoodie_yellow'), 'the next visit takes nothing bought away');
  // characters from before the rule owned all 17
  const old = (o, more = {}) => { const x = { ...E.fresh(T), onboarded: true, ...more }; delete x.set1; x.owned = [...F, ...(more.owned || [])]; x.player = { ...x.player, ...o }; E.catchUp(x, T + 1000); return x; };
  let x = old({ sex: 'male', outfit: look });
  ok(x.owned.slice().sort().join() === set, 'an older character keeps the set it wears -> ' + x.owned.join(' '));
  x = old({ sex: 'male', outfit: { ...look, top: 'top_xmas_santa', bottom: 'bottom_xmas_santa', hat: 'hat_xmas_santa' } }, { gift: E.GIFTS.xmas, owned: E.GIFTS.xmas });
  ok(free(x).join() === ['hair_bowlcut', 'shoes_sneakers_red', 'bottom_shorts_jeans', 'top_tshirt_white'].sort().join() && E.GIFTS.xmas.every(id => x.owned.includes(id)) && x.player.outfit.top === 'top_xmas_santa', 'in the Christmas set: that stays (and stays on), with plain clothes under it');
  x = old({ sex: 'female', outfit: plain }, { paid: ['hair_long_black'] });
  ok(free(x).length === 5 && x.owned.includes('hair_long_black'), 'a piece paid for with gold stays');
  x = old({ sex: 'male', outfit: look }, { onboarded: false });
  ok(!x.owned.length, 'still at the checkpoint: nothing yet');
  x = old({ sex: 'male', outfit: look }); E.grantDev(x);
  ok(F.every(id => x.owned.includes(id)), 'the team still has everything');
  x = { ...E.fresh(T), onboarded: true }; E.catchUp(x, T + 1000); E.catchUp(x, T + 2000);
  ok(x.owned.slice().sort().join() === Object.values(E.DATA.default_outfit.male).sort().join(), 'past the checkpoint with nothing at all: the plain set, once');
  // the wipe before the open beta: through the checkpoint again, with a paid piece of the free ones
  x = E.wipeCbt(old({ sex: 'female', outfit: plain }, { paid: ['hair_long_black'] }), T + 2000);
  ok(x.owned.join() === 'hair_long_black', 'after the wipe: only what was paid for');
  ok(E.act(x, 'profile', { sex: 'female', outfit: plain, name: 'A' }, { now: T + 3000 }).ok && E.act(x, 'starter', { kind: 'rod' }, { now: T + 3000 }).ok && x.owned.length === 5 && E.act(x, 'profile', { sex: 'female', outfit: plain, name: 'A' }, { now: T + 3000 }).ok, 'and the look chosen again on top of it');
}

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

// the mine (opens with the open beta): the server rolls every rock, a swing a second at most, the pickaxe wears out,
// hunger and a full storage stop the digging
{
  let seed = 5;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const CBT = Date.parse('2026-12-31T23:59:59+07:00'), OBT = Date.parse('2027-01-01T00:00:00+07:00');
  const s = E.fresh(CBT, rnd);
  s.coins = 5000; s.hunger = 100;
  let x1 = E.act(s, 'buy_item', { id: 'pickaxe' }, { now: CBT, rnd });
  let x2 = E.act(s, 'mine_open', {}, { now: CBT, rnd });
  let x3 = E.act(s, 'mine_hit', { i: 0 }, { now: CBT, rnd });
  ok(!x1.ok && !x2.ok && !x3.ok && x2.err === 'closed' && x3.msg.includes('1 ม.ค. 2027') && s.coins === 5000 && !s.mine,
    'closed beta: no pickaxe sold, the mine does not open, no swing');
  ok(E.act(s, 'mine_open', {}, { now: CBT, rnd, dev: true }).ok, 'a developer can try the mine before it opens');
  delete s.mine;
  ok(E.act(s, 'mine_open', {}, { now: OBT, rnd }).ok && s.mine.r.length === E.K.MINE_SLOTS && s.mine.r.every(r => r[1] > 0),
    'from 1 Jan 2027: the mine opens with ' + E.K.MINE_SLOTS + ' rocks');
  let t = OBT + 60000;
  x1 = E.act(s, 'mine_hit', { i: 0 }, { now: t, rnd });
  ok(!x1.ok && x1.err === 'pickaxe', 'no pickaxe: no swing');
  x1 = E.act(s, 'buy_item', { id: 'pickaxe' }, { now: t, rnd });
  ok(x1.ok && s.storage.pickaxe === 1 && s.coins === 5000 - E.DATA.items.pickaxe.buy, 'the pickaxe is sold from the open beta on');
  const bad = [-1, E.K.MINE_SLOTS, 'x', undefined, {}].map(i => E.act(s, 'mine_hit', { i }, { now: t, rnd }));
  ok(bad.every(v => !v.ok), 'a rock that is not there: refused');
  // the swing clock: MINE_TOKENS at once, then one a second
  const hp0 = s.mine.r[1][1];
  const burst = [];
  for (let k = 0; k < E.K.MINE_TOKENS + 2; k++) burst.push(E.act(s, 'mine_hit', { i: 1 }, { now: t, rnd }));
  const done = burst.filter(v => v.ok).length;
  ok(done <= E.K.MINE_TOKENS && burst.some(v => v.err === 'busy'), 'swings faster than one a second: only ' + E.K.MINE_TOKENS + ' go through, then busy');
  ok(E.act(s, 'mine_hit', { i: 1 }, { now: t + E.K.MINE_HIT_MS, rnd }).ok, 'a second later the next swing works');
  ok(Math.abs(s.hunger - (100 - (done + 1) * E.K.MINE_HUNGER)) < 1e-9 && s.mine.wear === done + 1, 'every swing costs hunger and wears the pickaxe');
  ok(hp0 > 0, 'rocks need swings');
  // breaking rocks: the ore is the rock's, a new rock takes its place; the kinds come out about as often as weighted
  const got = {};
  let swings = 0, ores = 0;
  t += 100000;
  s.mine.wear = 0; s.storage = { pickaxe: 1 };
  for (let k = 0; k < 4000; k++) {
    t += E.K.MINE_HIT_MS; s.hunger = 100; s.mine.wear = 0;
    const before = s.mine.r[2].slice();
    const v = E.act(s, 'mine_hit', { i: 2 }, { now: t, rnd });
    swings++;
    if (!v.ok) { ok(false, 'a swing refused: ' + v.err); break; }
    if (v.hp === 0) {
      ores++; got[v.got] = (got[v.got] || 0) + 1;
      if (v.got !== 'ore_' + before[0] || before[1] !== 1 || s.mine.r[2] === before) { ok(false, 'the ore is not the rock\'s'); break; }
      delete s.storage[v.got];
    }
  }
  const W = Object.fromEntries(E.DATA.mine_rocks.map(r => [r[0], r[2]])), WT = Object.values(W).reduce((a, b) => a + b, 0);
  const off = Object.entries(W).filter(([k, w]) => Math.abs((got['ore_' + k] || 0) / ores - w / WT) > 0.06);
  ok(ores > 500 && !off.length, ores + ' rocks broken, every kind about as often as weighted (gems ' + (got.ore_gem || 0) + ')');
  // what a swing earns on average stays near fishing's (ores sold, the pickaxe and the food paid)
  const avgHits = E.DATA.mine_rocks.reduce((a, r) => a + r[1] * r[2], 0) / WT;
  const avgSell = E.DATA.mine_rocks.reduce((a, r) => a + E.DATA.items['ore_' + r[0]].sell * r[2], 0) / WT;
  const perHour = 3600000 / E.K.MINE_HIT_MS * (avgSell / avgHits - E.DATA.items.pickaxe.buy / E.K.PICK_HITS);
  ok(perHour > 500 && perHour < 2500, 'mining earns about ' + Math.round(perHour) + ' coins an hour, ' + Math.round(perHour - 3600000 / E.K.MINE_HIT_MS * E.K.MINE_HUNGER * 1.43) + ' after the cheapest food (fishing: 1,200-1,500)');
  // the pickaxe breaks after PICK_HITS swings
  s.storage = { pickaxe: 2 }; s.mine.wear = E.K.PICK_HITS - 1; t += 10000;
  x1 = E.act(s, 'mine_hit', { i: 3 }, { now: t, rnd });
  ok(x1.ok && x1.worn && s.storage.pickaxe === 1 && s.mine.wear === 0, 'after ' + E.K.PICK_HITS + ' swings the pickaxe breaks (one used up)');
  // hungry, fainted, full storage
  t += 10000; s.hunger = E.K.MINE_MIN_HUNGER - 0.1;
  ok(E.act(s, 'mine_hit', { i: 3 }, { now: t, rnd }).err === 'hungry', 'too hungry: no swing');
  s.hunger = 100; s.fainted = true; t += 10000;
  ok(E.act(s, 'mine_hit', { i: 3 }, { now: t, rnd }).err === 'fainted', 'fainted: no swing');
  s.fainted = false; s.storage = { pickaxe: 1, ore_stone: E.K.STORAGE_MAX - 1 }; t += 10000;
  ok(E.act(s, 'mine_hit', { i: 3 }, { now: t, rnd }).err === 'full', 'a full storage: no swing');
  // selling ore at the shop's price; the game never sees the swing clock
  s.storage = { pickaxe: 1, ore_gold: 2 }; const c0 = s.coins;
  ok(E.act(s, 'sell_item', { id: 'ore_gold', n: 2 }, { now: t, rnd }).ok && s.coins === c0 + 2 * E.DATA.items.ore_gold.sell, 'ore sells at its price');
  const v = E.view(s, t);
  ok(v.mine && v.mine.r.length === E.K.MINE_SLOTS && v.mine.tok === undefined && v.mine.at === undefined, 'the game sees the rocks, not the swing clock');
}

// the port and the island (open with the open beta): swimwear only from the port's shop, on to board the ferry (both
// sexes), the fare paid once, the way back free; paid fun only on the island, one at a time; the swimwear stays on
// there; no taxi off it; off its pier the sea fish; the cage takes you off it
{
  let seed = 7;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const CBT = Date.parse('2026-12-31T23:59:59+07:00'), OBT = Date.parse('2027-01-01T00:00:00+07:00');
  for (const sex of ['male', 'female']) {
    const s = E.fresh(CBT, rnd);
    s.coins = 5000; s.hunger = 40; s.onboarded = true; E.giveSet(s, 'male');
    const [top, top2, bottom] = E.DATA.swim_shop[sex];
    let x = E.act(s, 'buy_clothes', { id: top }, { now: CBT, rnd });
    ok(!x.ok && x.err === 'closed' && s.coins === 5000, sex + ': closed beta: no swimwear sold');
    x = E.act(s, 'ferry', { to: 'island' }, { now: CBT, rnd });
    ok(!x.ok && x.err === 'closed' && !s.island, sex + ': closed beta: no ferry');
    ok(E.act(s, 'taxi', { to: 'port' }, { now: CBT, rnd }).err === 'closed', sex + ': closed beta: no taxi to the port');
    let t = OBT;
    x = E.act(s, 'ferry', { to: 'island' }, { now: t, rnd });
    ok(!x.ok && x.err === 'swim' && !s.island && s.coins === 5000, sex + ': no swimwear on: the ferry refuses, nothing paid');
    ok(E.act(s, 'buy_clothes', { id: top }, { now: t, rnd }).ok && E.act(s, 'buy_clothes', { id: bottom }, { now: t, rnd }).ok
      && s.coins === 5000 - E.DATA.clothes[top].amount - E.DATA.clothes[bottom].amount, sex + ': the swim shop sells at its prices');
    const c0 = s.coins;
    const swim = { ...E.DATA.default_outfit[sex], top, bottom };
    ok(E.act(s, 'profile', { sex, outfit: { ...swim, top: E.DATA.default_outfit[sex].top } }, { now: t, rnd }).ok, sex + ': a swim bottom alone may be worn in town');
    x = E.act(s, 'ferry', { to: 'island' }, { now: t, rnd });
    ok(!x.ok && x.err === 'swim' && !s.island, sex + ': half a swimsuit: still refused');
    ok(E.act(s, 'profile', { sex, outfit: swim }, { now: t, rnd }).ok, sex + ': swimwear on');
    x = E.act(s, 'ferry', { to: 'island' }, { now: t, rnd });
    ok(x.ok && s.island && s.coins === c0 - E.K.FERRY_FARE, sex + ': on the ferry for ' + E.K.FERRY_FARE + ' coins');
    ok(E.act(s, 'ferry', { to: 'island' }, { now: t, rnd }).ok && s.coins === c0 - E.K.FERRY_FARE, sex + ': asked twice: paid once');
    ok(E.view(s, t).island === true, sex + ': the game sees it is on the island');
    // the swimwear stays on
    x = E.act(s, 'profile', { sex, outfit: { ...swim, top: E.DATA.default_outfit[sex].top } }, { now: t, rnd });
    ok(!x.ok && x.err === 'swim' && s.player.outfit.top === top, sex + ': on the island the swimwear cannot come off');
    if (!s.owned.includes(top2)) { s.owned.push(top2); }
    ok(E.act(s, 'profile', { sex, outfit: { ...swim, top: top2 } }, { now: t, rnd }).ok, sex + ': one swim top for another is fine');
    ok(E.act(s, 'taxi', { to: 'downtown' }, { now: t + 5000, rnd }).err === 'island', sex + ': no taxi off the island');
    // the bar, the lounger, the board
    const c1 = s.coins, h1 = s.hunger, so1 = s.social;
    x = E.act(s, 'beach', { what: 'drink', id: 'drink_coconut' }, { now: t, rnd });
    ok(x.ok && s.coins === c1 - E.DATA.drinks.drink_coconut.price && s.hunger === h1 + E.DATA.drinks.drink_coconut.food, sex + ': a drink: paid, fuller at once');
    ok(E.act(s, 'beach', { what: 'drink', id: 'drink_coconut' }, { now: t + 500, rnd }).err === 'busy' && s.coins === c1 - E.DATA.drinks.drink_coconut.price, sex + ': drinks: one every 1.5 s, nothing paid when refused');
    ok(E.act(s, 'beach', { what: 'drink', id: 'drink_whisky' }, { now: t + 2000, rnd }).err === 'drink', sex + ': only the bar\'s drinks');
    const c2 = s.coins;
    // the loungers are free and give nothing (an older game still asks): yes, nothing paid, no charm, as often as asked
    for (let i = 0; i < 3; i++) ok(E.act(s, 'beach', { what: 'sunbed' }, { now: t + i * 100, rnd }).ok, sex + ': an older game asks for a lounger: yes');
    ok(s.coins === c2 && s.social === so1 && E.K.SUNBED_PRICE === undefined, sex + ': the loungers are free: nothing paid, no charm to farm');
    ok(E.act(s, 'beach', { what: 'surf' }, { now: t, rnd }).ok && s.coins === c2 - E.K.SURF_PRICE && s.social === so1 + E.K.BEACH_CHARM, sex + ': the surfboard: paid, a little charm');
    x = E.act(s, 'beach', { what: 'surf' }, { now: t + 12000, rnd });
    ok(!x.ok && x.err === 'busy' && s.coins === c2 - E.K.SURF_PRICE, sex + ': the board is rented for its time: a second rental in it is refused, nothing paid');
    t += E.K.SURF_SECS * 1000;
    ok(E.act(s, 'beach', { what: 'surf' }, { now: t, rnd }).ok && s.coins === c2 - 2 * E.K.SURF_PRICE, sex + ': after its time: the board again');
    const poor = { ...s, coins: 10, rl: {} };
    ok(E.act(poor, 'beach', { what: 'surf' }, { now: t + 60000, rnd }).err === 'coins' && !poor.rl.beach_surf, sex + ': too little money: refused, no wait set');
    // the sea fish off the pier
    s.storage = { rod: 1, bait: 30 };
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      t += 20000;
      ok(E.act(s, 'fish_cast', { sea: true }, { now: t, rnd }).ok || false, 'cast');
      const r = E.act(s, 'fish_pull', {}, { now: t + 9000, rnd });
      if (r.ok && r.fish) seen.add(r.fish);
      s.storage = { rod: 1, bait: 30 };
      if (seen.has('fish_tuna') && seen.has('fish_octopus')) break;
    }
    ok(seen.has('fish_grouper') || seen.has('fish_parrot') || seen.has('fish_octopus'), sex + ': off the island the sea fish bite');
    ok(![...seen].some(f => ['fish_goldfish', 'fish_tilapia', 'fish_catfish'].includes(f)), sex + ': no pond fish in the sea');
    // the way back is free
    const c3 = s.coins;
    ok(E.act(s, 'ferry', { to: 'port' }, { now: t, rnd }).ok && !s.island && s.coins === c3, sex + ': back to the port for free');
    x = E.act(s, 'beach', { what: 'drink', id: 'drink_orange' }, { now: t + 5000, rnd });
    ok(!x.ok && x.err === 'island', sex + ': no beach bar off the island');
    s.storage = { rod: 1, bait: 30 };
    E.act(s, 'fish_cast', { sea: true }, { now: t + 10000, rnd });
    ok(s.fish && !s.fish.sea, sex + ': not on the island: a cast is not at sea whatever the game says');
    ok(E.act(s, 'profile', { sex, outfit: { ...swim, top: E.DATA.default_outfit[sex].top } }, { now: t, rnd }).ok, sex + ': back at the port the clothes change again');
  }
  // a developer can take the ferry before the day; the cage takes you off the island
  const d = E.fresh(CBT, rnd);
  d.coins = 5000; d.onboarded = true;
  const [top, , bottom] = E.DATA.swim_shop.male;
  d.owned.push(top, bottom); E.giveSet(d, 'male');
  E.act(d, 'profile', { sex: 'male', outfit: { ...E.DATA.default_outfit.male, top, bottom } }, { now: CBT, rnd });
  ok(E.act(d, 'ferry', { to: 'island' }, { now: CBT, rnd, dev: true }).ok && d.island, 'a developer can take the ferry before it opens');
}

// the stock market (opens with the open beta): one price for everyone, trades only at the price the game showed,
// fees both ways, a cap per company; the prices are fair (bots that buy dips or chase rises lose)
{
  let seed = 11;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const CBT = Date.parse('2026-12-31T23:59:59+07:00'), OBT = Date.parse('2027-01-01T00:00:00+07:00');
  const market = E.newMarket(Math.floor(OBT / 300000), rnd, OBT);
  const px = market.px.FARM;
  const s = E.fresh(CBT, rnd);
  s.coins = 1000000;
  let x1 = E.act(s, 'stock_buy', { sym: 'FARM', n: 10, p: px }, { now: CBT, rnd, market });
  ok(!x1.ok && x1.err === 'closed' && s.coins === 1000000, 'closed beta: no trading');
  ok(E.act(s, 'stock_buy', { sym: 'FARM', n: 10, p: px }, { now: OBT, rnd }).err === 'market', 'no market read: no trade');
  const wrong = [
    { sym: 'FARM', n: 10, p: px + 1 }, { sym: 'FARM', n: 10 }, { sym: 'FARM', n: 10, p: String(px) + 'x' },
    { sym: 'NOPE', n: 10, p: px }, { sym: 'FARM', n: 0, p: px }, { sym: 'FARM', n: -5, p: px },
    { sym: 'FARM', n: E.K.STOCK_MAX + 1, p: px }, { sym: 'FARM', n: 'many', p: px }, { sym: '__proto__', n: 1, p: px }, { sym: 'toString', n: 1, p: px }];
  const wr = wrong.map(a => E.act(s, 'stock_buy', a, { now: OBT, rnd, market }));
  ok(wr.every(v => !v.ok) && s.coins === 1000000 && !Object.keys(s.stocks || {}).length, 'a price the market does not have, a fake company, silly amounts: refused, nothing paid');
  ok(wr[0].err === 'price' && wr[0].msg.includes('ราคา'), 'a changed price says so in Thai');
  x1 = E.act(s, 'stock_buy', { sym: 'FARM', n: 10, p: px }, { now: OBT, rnd, market });
  const cost = E.stockBuyCost(px, 10);
  ok(x1.ok && s.coins === 1000000 - cost && s.stocks.FARM.n === 10 && s.stocks.FARM.cost === cost && cost > px * 10 / 100,
    'buy 10 at ' + px + ' satang: pays ' + cost + ' coins (price + fee)');
  ok(E.act(s, 'stock_buy', { sym: 'FARM', n: E.K.STOCK_MAX - 9, p: px }, { now: OBT, rnd, market }).err === 'max', 'no more than ' + E.K.STOCK_MAX + ' shares of a company');
  ok(E.act(s, 'stock_sell', { sym: 'FARM', n: 11, p: px }, { now: OBT, rnd, market }).err === 'none', 'cannot sell shares you do not have');
  const c1 = s.coins;
  x1 = E.act(s, 'stock_sell', { sym: 'FARM', n: 4, p: px }, { now: OBT, rnd, market });
  ok(x1.ok && s.coins === c1 + E.stockSellGets(px, 4) && s.stocks.FARM.n === 6 && s.stocks.FARM.cost === Math.round(cost * 6 / 10), 'sell 4: gets price - fee, the rest keeps its share of the cost');
  x1 = E.act(s, 'stock_sell', { sym: 'FARM', n: 6, p: px }, { now: OBT, rnd, market });
  ok(x1.ok && !s.stocks.FARM && s.coins < 1000000, 'sold out: gone from the list, and a round trip at one price costs the fees');
  // no rounding trick earns: selling n always gets less than buying n costs, at any price
  let leak = 0;
  for (let k = 0; k < 20000; k++) { const p = 1 + Math.floor(rnd() * 100000), n = 1 + Math.floor(rnd() * E.K.STOCK_MAX); if (E.stockSellGets(p, n) >= E.stockBuyCost(p, n)) leak++; }
  ok(!leak, 'buying then selling at the same price never earns (20,000 prices and amounts)');
  // the market: prices stay in their bounds, the history and the news stay short
  const m = E.newMarket(0, rnd, 0);
  let inside = true, newsN = 0;
  for (let k = 1; k <= 20000; k++) {
    E.stepMarket(m, rnd, k * 300000);
    for (const c of Object.values(E.STOCKS)) { const p = m.px[c.sym]; if (!(Number.isInteger(p) && p >= c.base * E.MARKET.LO - 1 && p <= c.base * E.MARKET.HI + 1)) inside = false; }
    if (m.news[0] && m.news[0].at === k * 300000) newsN++;
  }
  ok(inside && Object.values(m.h).every(h => h.length === E.MARKET.HIST) && m.news.length <= 8 && newsN > 300 && newsN < 900,
    '20,000 ticks: whole-satang prices inside their bounds, ' + E.MARKET.HIST + ' kept for the charts, ' + newsN + ' pieces of news');
  ok(m.news.every(n => E.STOCKS[n.sym] && n.text.includes(E.STOCKS[n.sym].name) && !/[\u{1F300}-\u{1FAFF}]/u.test(n.text)), 'the news names its company in Thai');
  // a long quiet spell plays only the last two days
  const m2 = E.newMarket(0, rnd, 0);
  E.advanceMarket(m2, 1e6, rnd);
  ok(m2.t === 1e6 && m2.h.FARM.length === E.MARKET.HIST, 'a long quiet spell: caught up in at most ' + E.MARKET.CATCH_UP + ' steps');
  // bots against 120 days of market, 1000 shares each: buying dips, chasing rises, buying under the starting price
  const days = 120, out = { dip: 0, chase: 0, under: 0 };
  for (let run = 0; run < 6; run++) {
    const mm = E.newMarket(0, rnd, 0), held = {}, hist = {};
    for (let k = 0; k < days * 288; k++) {
      E.stepMarket(mm, rnd, k * 300000);
      for (const c of Object.values(E.STOCKS)) {
        const p = mm.px[c.sym], h = hist[c.sym] = hist[c.sym] || [];
        h.push(p); if (h.length > 288) h.shift();
        const avg = h.reduce((a, b) => a + b, 0) / h.length;
        const rule = { dip: [p < avg * 0.9, p > avg], chase: [h.length > 12 && p > h[h.length - 13] * 1.05, h.length > 12 && p < h[h.length - 13]], under: [p < c.base * 0.7, p > c.base * 0.95] };
        for (const b of Object.keys(rule)) {
          const key = b + c.sym;
          if (!held[key] && rule[b][0]) { out[b] -= E.stockBuyCost(p, 1000); held[key] = 1; }
          else if (held[key] && rule[b][1]) { out[b] += E.stockSellGets(p, 1000); held[key] = 0; }
        }
      }
    }
    for (const key of Object.keys(held)) if (held[key]) { const sym = key.replace(/^(dip|chase|under)/, ''); out[key.match(/^(dip|chase|under)/)[1]] += E.stockSellGets(mm.px[sym], 1000); }
  }
  const perDay = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v / 6 / days)]));
  ok(perDay.dip < 1500 && perDay.chase < 1500 && perDay.under < 4000, 'trading bots with all six companies earn little or lose (coins a day: buy dips ' + perDay.dip + ', chase rises ' + perDay.chase + ', buy under the starting price ' + perDay.under + ')');
}

// through the worker: the market lives in the database, the same for everyone, and moves by itself
{
  r = await call('A', 'GET', '/api/stocks');
  ok(r.code === 200 && r.d.open === false && r.d.opens === E.DATA.opens.stocks, 'closed beta: the market is not shown to players');
  x = await act('A', [['stock_buy', { sym: 'FARM', n: 1, p: 1 }], ['mine_open'], ['taxi', { to: 'mine' }]]);
  ok(x.res.every(v => !v.ok && v.err === 'closed'), 'closed beta: no trading, no mine, no taxi to the mine');
  r = await call('Dev', 'GET', '/api/stocks');
  ok(r.d.open && r.d.px.FARM > 0 && r.d.h.FARM.length === E.MARKET.HIST && r.d.next > r.d.now, 'a developer sees the market before it opens');
  const p = r.d.px.FARM, t0 = r.d.t;
  x = await act('Dev', [['stock_buy', { sym: 'FARM', n: 5, p: p + 1 }], ['stock_buy', { sym: 'FARM', n: 5, p }]]);
  ok(!x.res[0].ok && x.res[0].err === 'price' && x.res[1].ok && x.state.stocks.FARM.n === 5, 'trading through the worker: at the price it has, not another');
  // an hour without anyone looking: the next look moves it on; two looks at once agree
  const row = db.prepare("SELECT v FROM settings WHERE k = 'stocks'").get();
  const mk = JSON.parse(row.v); mk.t -= 12;
  db.prepare("UPDATE settings SET v = ? WHERE k = 'stocks'").run(JSON.stringify(mk));
  const [a1, a2] = await Promise.all([call('Dev', 'GET', '/api/stocks'), call('Dev', 'GET', '/api/stocks')]);
  ok(a1.d.t === t0 && a2.d.t === t0 && JSON.stringify(a1.d.px) === JSON.stringify(a2.d.px), 'an hour late: caught up once, both looks see the same prices');
  const saved = JSON.parse(db.prepare("SELECT v FROM settings WHERE k = 'stocks'").get().v);
  ok(saved.t === t0 && JSON.stringify(saved.px) === JSON.stringify(a1.d.px), 'the database keeps that one market');
  db.prepare("UPDATE settings SET v = 'not json' WHERE k = 'stocks'").run();
  r = await call('Dev', 'GET', '/api/stocks');
  ok(r.d.open && r.d.px.MINE > 0, 'a broken market row is started again, not a crash');
  x = await act('Dev', [['buy_item', { id: 'pickaxe' }], ['mine_open'], ['mine_hit', { i: 0 }]]);
  ok(x.res.every(v => v.ok) && x.state.mine.r.length === E.K.MINE_SLOTS && x.state.mine.wear === 1 && x.state.mine.tok === undefined, 'a developer can dig before the mine opens');
}

// flooding: past 300 requests a minute the actions are refused
let last;
for (let i = 0; i < 305; i++) last = await act('B', [['tick']]);
ok(last.res[0].err === 'busy', 'more than 300 requests a minute: refused');

// ------------------------------------------------ balance (owner, 22 Dec: "ราคาและรายได้ทั้งเกมให้สมดุล ไม่รวยไวหรือจนเกิน")
// 1 game hour = 1 real minute. Fed each time the trough runs dry (100 / 0.12 a game minute), every animal must pay
// back (pigs and cows lost money when their feed cost 60); every crop makes about the same per plot per real hour
{
  const D = E.DATA, trough = 100 / 0.12;
  for (const [k, a] of Object.entries(D.animals)) {
    if (k === 'dog') continue;
    const mins = a.days * 1440, feeds = Math.ceil(mins / trough) * D.items[a.feed].buy;
    const made = (a.per_hours > 0 ? Math.floor(mins / (a.per_hours * 60)) * D.items[a.product].sell : 0) + a.sell - a.buy;
    ok(made - feeds > 0, k + ' pays back when fed: +' + (made - feeds) + ' over ' + (mins / 60).toFixed(0) + ' real minutes (feed ' + feeds + ')');
  }
  const perHour = Object.entries(D.crops).map(([k, c]) => [k, (c.yield * D.items['crop_' + k].sell - D.items['seed_' + k].buy) / c.hours * 60]);
  ok(perHour.every(([, v]) => v >= 70 && v <= 130), 'every crop about 70-130 coins per plot per real hour ' + JSON.stringify(perHour.map(([k, v]) => k + ' ' + Math.round(v))));
}
console.log(bad ? 'ECONTEST FAIL ' + bad : 'ECONTEST PASS');
process.exit(bad ? 1 : 0);
