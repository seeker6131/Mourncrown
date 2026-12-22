// Life City economy on the server: everything that has value (money, gold, bank, bag, clothes, farm,
// animals, lottery, jail, hunger) is decided here. The game only asks ("buy 10 bait", "harvest plot 3");
// this module checks the request against the rules and the player's state, and changes the state.
// The numbers come from the game's own tables (econ_data.js, made by tests/econexport.gd).
import D from './econ_data.js';

export const K = D.k;
export const DATA = D;
const ITEMS = D.items, CROPS = D.crops, ANIMALS = D.animals, CLOTHES = D.clothes;
const ROCKS = D.mine_rocks || [];
export const STOCKS = Object.fromEntries((D.stocks || []).map(c => [c.sym, c]));
// the clothes as the team set them in the back office (tier, where sold, price): the game's own table with the
// team's changes on top (setClothes, from settings 'clothes'). cur: coins (clothes shop / salon), gold (the VIP
// boutique, top-up money) or none (not sold). Buying and fashion points both go by this.
let CL = CLOTHES;
export const CUR = ['coins', 'gold', 'none'];
export function setClothes(over) {
  const out = {};
  for (const [id, c] of Object.entries(CLOTHES)) {
    const o = over && over[id];
    out[id] = Array.isArray(o) ? { ...c, tier: o[0], cur: o[1], amount: o[2], fashion: (D.tier_fashion || {})[o[0]] ?? c.fashion } : c;
  }
  CL = out;
}
export const clothesNow = () => CL;
const SCALES = [1, 10, 60];               // game minutes per real second (developers only change it)
const ONLINE_GAP = 600;                   // real seconds: a longer gap between requests = the game was closed
                                          // (long, so spacing requests out cannot dodge hunger)
const MAX_INT = 2000000000;

const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length) % arr.length];
const comma = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ---------------------------------------------------------------- a new player
export function newPlot() {
  return { crop: '', growth: 0, quality: 100, water: 100, pests: false, toxin: false, fert: false, stolen: 0 };
}

// The free pieces of the checkpoint, of which a player gets ONE set (owner, 2026-12-22: only the outfit chosen at the
// checkpoint): a hairstyle, a top, a bottom and shoes. The others are sold in the shops like everything else. Someone who
// changes sex gets the plain set of the other sex the first time, so there is something to wear.
export const FREE = [...new Set(['male', 'female'].flatMap(sex => [...Object.values(D.default_outfit[sex]), ...Object.values(D.starter_pieces[sex]).flat()]))];
const isFree = new Set(FREE);
const SET_SLOTS = D.slots.filter(x => !D.optional.includes(x));
const freeFor = (sex, slot, id) => isFree.has(id) && D.clothes[id].slot === slot && D.clothes[id].sex.includes(sex);
const setPiece = (s, sex, slot) => s.owned.find(id => freeFor(sex, slot, id)) || '';
// outfit: the look chosen at the checkpoint (its free pieces are theirs); without it only what is missing is filled in
export function giveSet(s, sex, outfit = null) {
  for (const slot of SET_SLOTS) {
    if (!outfit && setPiece(s, sex, slot)) continue;
    const id = outfit && freeFor(sex, slot, outfit[slot]) ? outfit[slot] : D.default_outfit[sex][slot];
    if (!s.owned.includes(id)) s.owned.push(id);
  }
}
// once per character from before that rule, when everyone owned all 17: down to the set they wear (a slot with something
// else on: the plain piece). What was bought or given stays
export function oneSet(s) {
  if (s.set1) return false;
  s.set1 = 1;
  const keep = new Set([...(Array.isArray(s.paid) ? s.paid : []), ...(Array.isArray(s.gift) ? s.gift : [])]);
  s.owned = s.owned.filter(id => !isFree.has(id) || keep.has(id));
  if (s.onboarded) giveSet(s, s.player && s.player.sex === 'female' ? 'female' : 'male', (s.player && s.player.outfit) || {});
  return true;
}

export function fresh(now, rnd = Math.random) {
  const d4 = () => String(Math.floor(rnd() * 10000)).padStart(4, '0');
  return {
    v: 1, t: 8 * 60, real: now, scale: 1,
    coins: 0, gold: 0, g2: 1, bank_c: 0, bank_g: 0, social: 0, owned: [], set1: 1, tints: [0], vip: false,
    friends: {}, acquaint: {}, storage: {}, plots: Array.from({ length: K.PLOTS_START }, newPlot),
    pen_dirt: 70, animals: [], next_id: 1, lotto: [], lotto_next: 0, lotto_last: -1,
    jailed: false, aggro: 0, bumps: 0, jail_fights: 0, hunger: 100, fainted: false, faint_until: 0, steal: {},
    player: { sex: 'male', outfit: { ...D.default_outfit.male }, name: 'ผู้เล่น', tint: 0, top_tint: 0 },
    log: [], citizen: { no: 'MC-' + d4() + '-' + d4(), day: 1 }, onboarded: false, dev_granted: false,
    gp_day: '', gp_used: 0, rl: {}, fish: null, ox: null, guide: {},
  };
}

// ---------------------------------------------------------------- the open beta starts clean
// Everything from the closed beta goes, except what real money bought: gold (in the wallet and the bank), the VIP
// card and the pieces bought with gold (s.paid). The name, sex and citizen card number stay; the player goes through
// the checkpoint again (look, free hair colour, the starter gift) like everyone new. The back office runs it once,
// while the server is closed (worker.js wipeCbt); s.cbt_wiped marks a state already done.
export function wipeCbt(s, now, rnd = Math.random) {
  const n = fresh(now, rnd);
  n.gold = Math.max(0, Math.floor(Number(s.gold) || 0));
  n.bank_g = Math.max(0, Math.floor(Number(s.bank_g) || 0));
  n.vip = !!s.vip;
  n.paid = [...new Set((Array.isArray(s.paid) ? s.paid : []).filter(id => CLOTHES[id]))];
  for (const id of n.paid) if (!n.owned.includes(id)) n.owned.push(id);
  // the gifts for the closed beta's players (the Christmas Secret set) stay too
  n.gift = [...new Set((Array.isArray(s.gift) ? s.gift : []).filter(id => CLOTHES[id]))];
  for (const id of n.gift) if (!n.owned.includes(id)) n.owned.push(id);
  if (s.gifts && typeof s.gifts === 'object') n.gifts = { ...s.gifts };
  const old = s.player && typeof s.player === 'object' ? s.player : {};
  const sex = old.sex === 'female' ? 'female' : 'male';
  n.player = { ...n.player, sex, name: String(old.name || n.player.name), outfit: { ...D.default_outfit[sex] } };
  if (s.citizen && s.citizen.no) n.citizen = { no: String(s.citizen.no), day: 1 };
  n.cbt_wiped = now;
  return n;
}

// ---------------------------------------------------------------- the roadmap
// a system of a later update is refused until its day, whatever the game asks: the closed beta has no lottery.
// econ_data.js opens: unix seconds, 0 = its update is not out yet; a system not listed is always open.
// The team (dev) may use a dated system before its day, to try it on the real server; an undated one stays shut.
export function isOpen(sys, now, dev = false) {
  const t = (D.opens || {})[sys];
  return t === undefined || (t > 0 && (now >= t * 1000 || !!dev));
}

// ---------------------------------------------------------------- helpers on a state
const day = s => Math.floor(s.t / 1440) + 1;
const total = s => Object.values(s.storage).reduce((a, b) => a + b, 0);
const count = (s, id) => s.storage[id] || 0;
function addItem(s, id, n) {
  n = Math.min(n, K.STORAGE_MAX - total(s));
  if (n <= 0) return 0;
  s.storage[id] = count(s, id) + n;
  return n;
}
function useItem(s, id, n = 1) {
  if (count(s, id) < n) return false;
  s.storage[id] -= n;
  if (s.storage[id] <= 0) delete s.storage[id];
  return true;
}
// two moneys: coins (earned in the game) and gold (only from a checked top-up slip or the team, 1 baht = 1 gold)
function pay(s, cur, amount) {
  if (!(amount >= 0)) return false;
  if (cur === 'coins' && s.coins >= amount) { s.coins -= amount; return true; }
  if (cur === 'gold' && (s.gold || 0) >= amount) { s.gold -= amount; return true; }
  return false;
}
// a checked top-up (or the team): the only ways gold comes in. Never from anything the game asks for.
export function addGold(s, n) { s.gold = Math.max(0, Math.min(MAX_INT, (s.gold || 0) + n)); return s.gold; }
const earn = (s, c) => { s.coins = Math.min(MAX_INT, s.coins + c); };
function farmLog(s, ev, text) {
  const m = Math.floor(s.t) % 1440;
  s.log.unshift('[' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + '] ' + text);
  s.log.length = Math.min(s.log.length, 8);
  ev.push({ t: 'farm', text });
}
const toast = (ev, text) => ev.push({ t: 'toast', text });
const plotReady = p => p.crop !== '' && p.growth >= 100;
function plotYield(p) {
  if (!plotReady(p)) return 0;
  if (p.quality < K.QUALITY_MIN_FULL) return 1;
  return Math.max(1, Math.round(CROPS[p.crop].yield * (0.5 + 0.5 * p.quality / 100)) - p.stolen);
}
const slotsUsed = s => s.animals.reduce((a, x) => a + ANIMALS[x.kind].slots, 0);
const hasDog = s => s.animals.some(a => a.kind === 'dog');
export function animalPrice(a) {
  const d = ANIMALS[a.kind];
  const grown = clamp(a.age / (d.days * 1440) * 3, 0.3, 1);
  return Math.floor(d.sell * grown * (0.5 + a.health / 200));
}
export function fashion(s) {
  let f = 0;
  for (const id of Object.values(s.player.outfit || {})) if (CL[id]) f += CL[id].fashion;
  return f;
}
export const charm = s => fashion(s) + s.social + Object.keys(s.friends).length * 2;
// a per-action cooldown in real milliseconds: false = too soon
// fights in jail: each one makes the community service count for less and the bail dearer
export function trashStep(s) { return K.AGGRO_PER_TRASH / (1 + K.JAIL_FIGHT_SLOW * (s.jail_fights || 0)); }
export function bailCost(s) { return Math.min(K.BAIL_MAX, K.BAIL_COINS * (1 + (s.jail_fights || 0))); }
export function treatCost(s) { return Math.min(K.TREAT_MAX, K.TREAT_BASE + K.TREAT_STEP * Math.max(0, (s.bumps || 0) - 1)); }
// hit by another player in a fight: a lump, but no aggression (being hit is not a crime)
export function hitBy(s) { s.bumps = Math.min(K.BUMPS_MAX, (s.bumps || 0) + 1); }

function cool(s, key, ms, now) {
  if ((s.rl[key] || 0) > now) return false;
  s.rl[key] = now + ms;
  return true;
}

// ---------------------------------------------------------------- time
// bring the state up to "now": the game clock runs on the server's clock, not the browser's
export function catchUp(s, now, rnd = Math.random) {
  // gold came back as the top-up money (2026-12-21): whatever the earlier tests left is cleared once, never again
  if (!s.g2) { s.gold = 0; s.bank_g = 0; s.g2 = 1; }
  const ev = [];
  oneSet(s);
  if (s.onboarded && s.player) giveSet(s, s.player.sex === 'female' ? 'female' : 'male');      // never without a set to wear
  if (s.bumps === undefined) { s.bumps = 0; s.jail_fights = 0; }
  const gap = Math.max(0, (now - s.real) / 1000);
  s.real = now;
  const away = gap > ONLINE_GAP;
  let m = gap * (s.scale || 1);
  if (away) m = Math.min(m, 1440);           // a closed game catches up at most one game day (as before)
  if (s.fainted && now >= s.faint_until) wake(s, 'wait', ev);
  while (m > 0) {
    const step = Math.min(10, m);
    s.t += step;
    simulate(s, step, away, now, ev, rnd);
    m -= step;
  }
  return ev;
}

function simulate(s, m, away, now, ev, rnd) {
  if (!s.fainted && !away) s.hunger = Math.max(0, s.hunger - K.HUNGER_PER_DAY / 1440 * m);
  if (s.hunger <= 0 && !s.fainted && s.onboarded && !s.jailed && !away) {
    s.fainted = true;
    s.faint_until = now + K.FAINT_WAIT * 1000;
    toast(ev, 'หิวจนเป็นลม! รอเพื่อนเอาขนมมาให้ เรียกรถพยาบาล หรือรอ 5 นาที');
  }
  if (!s.jailed) s.aggro = Math.max(0, s.aggro - K.AGGRO_FADE_PER_HOUR / 60 * m);
  for (const p of s.plots) {
    if (p.crop === '' || p.growth >= 100) continue;
    p.water = Math.max(0, p.water - K.WATER_DRAIN * m);
    if (p.water > 0) p.growth = Math.min(100, p.growth + 100 / (CROPS[p.crop].hours * 60) * (p.fert ? 1.5 : 1) * m);
    else p.quality -= 0.05 * m;
    if (!p.pests && rnd() < K.PEST_CHANCE * m) p.pests = true;
    if (!p.toxin && rnd() < K.TOXIN_CHANCE * m) p.toxin = true;
    if (p.pests) p.quality -= 0.03 * m;
    if (p.toxin) p.quality -= 0.02 * m;
    p.quality = clamp(p.quality, 0, 100);
  }
  s.pen_dirt = Math.min(100, s.pen_dirt + 0.004 * slotsUsed(s) * m);
  for (const a of s.animals.slice()) {
    const d = ANIMALS[a.kind];
    a.age += m;
    a.food = Math.max(0, a.food - 0.12 * m);
    if (a.food <= 0) a.health -= 0.08 * m;
    if (!a.sick && rnd() < 0.0005 * m) { a.sick = true; farmLog(s, ev, d.name + 'ป่วย ต้องใช้ยารักษา'); }
    if (a.sick) a.health -= 0.06 * m;
    if (s.pen_dirt > 60) a.health -= 0.02 * m;
    a.health = clamp(a.health, 0, 100);
    if (d.per_hours > 0) a.product = Math.min(5, a.product + m / (d.per_hours * 60) * (a.health / 100));
    if (a.age >= d.days * 1440) {
      s.animals.splice(s.animals.indexOf(a), 1);
      farmLog(s, ev, d.name + 'หมดอายุขัยแล้ว (' + d.days + ' วัน)');
    }
  }
  const fr = Object.keys(s.friends);
  if (fr.length > 0 && rnd() < 0.004 * m) thief(s, pick(fr, rnd), ev, rnd);
  if (s.t >= s.lotto_next) {
    if (s.lotto_next > 0) drawLotto(s, ev, rnd);
    s.lotto_next = (Math.floor(s.t / K.LOTTO_EVERY) + 1) * K.LOTTO_EVERY;
  }
}

function thief(s, who, ev, rnd) {
  if (hasDog(s)) { farmLog(s, ev, 'สุนัขเฝ้าฟาร์มไล่' + who + 'ออกไปแล้ว!'); return; }
  const ready = s.plots.filter(p => plotReady(p) && plotYield(p) > 1);
  if (ready.length) {
    const p = pick(ready, rnd);
    const n = Math.max(1, Math.floor(plotYield(p) / 4));
    p.stolen += n;
    farmLog(s, ev, who + 'แอบขโมย' + CROPS[p.crop].name + ' ' + n + ' (ซื้อสุนัขไว้เฝ้าสิ)');
    return;
  }
  for (const a of s.animals) if (a.product >= 1) {
    a.product -= 1;
    farmLog(s, ev, who + 'แอบเก็บ' + ITEMS[ANIMALS[a.kind].product].name + 'ไป 1 (ซื้อสุนัขไว้เฝ้าสิ)');
    return;
  }
}

function drawLotto(s, ev, rnd) {
  s.lotto_last = Math.floor(rnd() * 100);
  let won = 0;
  for (const t of s.lotto) won += t === s.lotto_last ? K.LOTTO_PRIZE_2 : (t % 10 === s.lotto_last % 10 ? K.LOTTO_PRIZE_1 : 0);
  const two = String(s.lotto_last).padStart(2, '0');
  if (s.lotto.length) {
    if (won > 0) { earn(s, won); ev.push({ t: 'lotto', won, text: 'หวยออก ' + two + ' ถูกรางวัล ' + won + ' เหรียญ!' }); }
    else toast(ev, 'หวยออก ' + two + ' ไม่ถูกรางวัล');
  }
  s.lotto = [];
}

// ---------------------------------------------------------------- the mine
// six rocks at the rock face; the server rolls every rock (a new one where one was broken), so what a rock holds
// is never the game's word. [kind, hits left]
export function rollRock(rnd) {
  const tot = ROCKS.reduce((a, r) => a + r[2], 0);
  let x = Math.floor(rnd() * tot);
  for (const r of ROCKS) { x -= r[2]; if (x < 0) return [r[0], r[1]]; }
  return [ROCKS[0][0], ROCKS[0][1]];
}
function ensureMine(s, rnd) {
  const m = s.mine;
  if (m && Array.isArray(m.r) && m.r.length === K.MINE_SLOTS) return m;
  s.mine = { r: Array.from({ length: K.MINE_SLOTS }, () => rollRock(rnd)), wear: m && m.wear > 0 ? m.wear : 0, n: m && m.n || 0 };
  return s.mine;
}

// ---------------------------------------------------------------- the stock market
// One market for everyone, kept by the worker in the database (settings 'stocks') and moved only here: every
// STOCK_TICK seconds each price takes a random step that is fair on average (nobody can earn by a rule like "buy
// after a fall", tools/econtest.mjs plays such bots against it), drawn back toward its company's starting price only
// over weeks; now and then a piece of news moves one company more, up or down alike. Prices are whole satang.
// m = { t: tick, px: {sym: satang}, h: {sym: [last HIST prices]}, news: [{at, sym, up, text}] }
export const MARKET = { HIST: 96, KAPPA: 0.00005, NEWS: 0.03, LO: 0.15, HI: 6, CATCH_UP: 576 };
const NEWS = {
  up: ['{n} กำไรดีเกินคาด', '{n} ได้ลูกค้ารายใหญ่', 'คนในเมืองแห่ใช้บริการ{n}'],
  down: ['{n} ยอดขายตก', 'ข่าวลือไม่ดีเรื่อง{n}', '{n} ต้นทุนพุ่ง กำไรหด'],
  FARM: [['ฝนดี ผักงาม {n}ยิ้มรับ'], ['แมลงลงไร่ {n}เจ็บหนัก']],
  FISH: [['ปลาทูเข้าฝั่งเพียบ {n}จับได้เต็มลำ'], ['คลื่นลมแรง เรือของ{n}ออกไม่ได้']],
  STYLE: [['ชุดใหม่ของ{n}ขายหมดเกลี้ยง'], ['คอลเลกชันใหม่ของ{n}ไม่ปัง']],
  TAXI: [['รถติดหนัก คนหันมาเรียก{n}'], ['ราคาน้ำมันขึ้น {n}ต้นทุนพุ่ง']],
  FOOD: [['เมนูใหม่ของ{n}ดังทั่วเมือง'], ['วัตถุดิบแพง {n}กำไรหด']],
  MINE: [['{n}ขุดเจอสายแร่ทองคำ'], ['อุโมงค์ของ{n}ปิดซ่อม']],
};
function gauss(rnd) {
  let u = 0;
  while (u <= 1e-12) u = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
}
const pxClamp = (c, v) => Math.round(clamp(v, c.base * MARKET.LO, c.base * MARKET.HI));
export function newMarket(t, rnd, now = 0) {
  const m = { t, px: {}, h: {}, news: [] };
  for (const c of Object.values(STOCKS)) { m.px[c.sym] = c.base; m.h[c.sym] = []; }
  // the first day starts with eight hours behind it, so the charts are not flat lines
  for (let i = 0; i < MARKET.HIST; i++) stepMarket(m, rnd, now - (MARKET.HIST - i) * K.STOCK_TICK * 1000, false);
  return m;
}
// one tick of the market (at = its time, ms; news = may a piece of news come)
export function stepMarket(m, rnd, at, news = true) {
  for (const c of Object.values(STOCKS)) {
    const k = c.sym;
    if (!(m.px[k] > 0)) { m.px[k] = c.base; m.h[k] = []; }
    const x = Math.log(m.px[k]);
    m.px[k] = pxClamp(c, Math.exp(x + MARKET.KAPPA * (Math.log(c.base) - x) + c.vol * gauss(rnd) - c.vol * c.vol / 2));
  }
  if (news && rnd() < MARKET.NEWS) {
    const syms = Object.keys(STOCKS);
    const k = syms[Math.floor(rnd() * syms.length) % syms.length], c = STOCKS[k];
    const up = rnd() < 0.5, size = 0.06 + rnd() * 0.1;
    m.px[k] = pxClamp(c, m.px[k] * (up ? 1 + size : 1 - size));
    const lines = [...NEWS[up ? 'up' : 'down'], ...((NEWS[k] || [[], []])[up ? 0 : 1])];
    m.news.unshift({ at, sym: k, up, text: pick(lines, rnd).replace('{n}', c.name) });
    m.news.length = Math.min(m.news.length, 8);
  }
  for (const k of Object.keys(STOCKS)) {
    if (!Array.isArray(m.h[k])) m.h[k] = [];
    m.h[k].push(m.px[k]);
    if (m.h[k].length > MARKET.HIST) m.h[k].splice(0, m.h[k].length - MARKET.HIST);
  }
}
// bring the market up to tick `cur` (a long quiet spell only plays its last two days: the older steps would not show)
export function advanceMarket(m, cur, rnd) {
  const tickMs = K.STOCK_TICK * 1000;
  if (cur - m.t > MARKET.CATCH_UP) m.t = cur - MARKET.CATCH_UP;
  while (m.t < cur) { m.t += 1; stepMarket(m, rnd, m.t * tickMs); }
  return m;
}
// coins for n shares at px satang: the same sums as the game's (whole numbers only)
export const stockFee = g => Math.max(1, Math.floor((g * K.STOCK_FEE_PCT + 9999) / 10000));
export const stockBuyCost = (px, n) => Math.floor((px * n + 99) / 100) + stockFee(px * n);
export const stockSellGets = (px, n) => Math.max(0, Math.floor(px * n / 100) - stockFee(px * n));

function wake(s, how, ev) {
  if (how === 'ambulance') { s.hunger = Math.max(s.hunger, K.AMBULANCE_HUNGER); toast(ev, 'รถพยาบาลมารับแล้ว ฟื้นแล้ว!'); }
  else if (how === 'friend') { /* hunger set by the caller */ }
  else { s.hunger = Math.max(s.hunger, K.FAINT_WAKE_HUNGER); toast(ev, 'ฟื้นแล้ว แต่ยังหิวอยู่ รีบหาอะไรกินนะ'); }
  s.fainted = false;
  s.faint_until = 0;
}

// fed by another player while fainted (the giver's food was taken from their own bag on the server)
export function fedBy(s, food, who, ev) {
  if (!s.fainted) return false;
  s.hunger = Math.min(100, Math.max(s.hunger, 0) + Math.max(food, 20));
  wake(s, 'friend', ev);
  toast(ev, (who ? who : 'มีคน') + 'เอาของกินมาให้ ฟื้นแล้ว!');
  return true;
}

// ---------------------------------------------------------------- gifts
// The Christmas Secret set (owner, 2026-12-21): never sold, given once to everyone who applied for the closed beta
// (an application or the whitelist, before the open beta opened: worker.js account() works that out). Both sexes'
// pieces, so a player who changes sex later still has theirs. Kept through the closed-beta wipe (s.gift).
export const GIFTS = D.gifts || {};
export function giftCbt(s, now, ev) {
  if (!s.gifts || typeof s.gifts !== 'object') s.gifts = {};
  if (s.gifts.xmas) return false;
  const ids = (GIFTS.xmas || []).filter(id => CLOTHES[id]);
  if (!ids.length) return false;
  s.gifts.xmas = now;
  s.gift = [...new Set([...(Array.isArray(s.gift) ? s.gift : []), ...ids])];
  for (const id of ids) if (!s.owned.includes(id)) s.owned.push(id);
  if (ev) toast(ev, 'ของขวัญสำหรับผู้สมัคร CBT: ชุด Secret คริสต์มาส อยู่ในตู้เสื้อผ้าแล้ว');
  return true;
}

// the gift's window was shown to the player (hud.gd offer_gift): once per character, on whichever device
export function giftSeen(s, now) {
  if (!s.gifts || typeof s.gifts !== 'object' || !s.gifts.xmas) return false;
  if (!s.gifts.seen) s.gifts.seen = now;
  return true;
}

// ---------------------------------------------------------------- developer accounts
export function grantDev(s) {
  if (!s.dev_granted) { s.coins = K.DEV_MONEY; s.dev_granted = true; }
  for (const id of Object.keys(CLOTHES)) if (!s.owned.includes(id)) s.owned.push(id);
  s.tints = Array.from({ length: D.hair_tints }, (_, i) => i);
  s.vip = true;
  if (count(s, 'rod') <= 0) addItem(s, 'rod', 1);
  if (count(s, 'bait') < 50) addItem(s, 'bait', 50 - count(s, 'bait'));
}

// ---------------------------------------------------------------- the outfit worn
function cleanPlayer(s, a) {
  const sex = a && a.sex === 'female' ? 'female' : 'male';
  const free = new Set([...Object.values(D.default_outfit[sex]), ...Object.values(D.starter_pieces[sex]).flat()]);
  const outfit = {};
  const src = a && typeof a.outfit === 'object' && a.outfit ? a.outfit : {};
  for (const slot of D.slots) {
    const id = String(src[slot] || '');
    if (!id) continue;
    const c = CLOTHES[id];
    if (!c || c.slot !== slot || !c.sex.includes(sex)) return null;
    if (!s.owned.includes(id) && (s.onboarded || !free.has(id))) return null;      // free to try on only at the checkpoint
    outfit[slot] = id;
  }
  for (const slot of D.slots) if (!D.optional.includes(slot) && !outfit[slot]) outfit[slot] = setPiece(s, sex, slot) || D.default_outfit[sex][slot];
  const tint = int(a.tint ?? 0, 0, D.hair_tints - 1);
  const top = int(a.top_tint ?? 0, 0, D.top_tints - 1);
  if (tint === null || top === null) return null;
  // a hair colour must be bought, except the one chosen at the checkpoint before finishing it
  if (!s.tints.includes(tint) && s.onboarded) return null;
  if (!s.tints.includes(tint)) s.tints.push(tint);
  const name = String(a.name ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16) || 'ผู้เล่น';
  return { sex, outfit, name, tint, top_tint: top };
}

// swimwear on for the island: a swim top and a swim bottom (both sexes)
const swimOk = o => !!o && (D.swim_wear || []).includes(o.top) && (D.swim_wear || []).includes(o.bottom);
const SWIM_SHOP = new Set(Object.values(D.swim_shop || {}).flat());

// ---------------------------------------------------------------- O-X against the house
// withdrawal fee: 1% of coins (at least 1)
export const bankFee = (c, g) => ({ c: c > 0 ? Math.max(1, Math.ceil(c / 100)) : 0, g: Math.floor(g / 100) });

// ---------------------------------------------------------------- the actions
// returns {ok:true, ...extra} or {ok:false, err:'code', msg:'Thai text for the player'}
const no = (err, msg) => ({ ok: false, err, msg });
// first steps in the city (D.guide): a step is marked done (1) here when the player really does it; its reward
// is paid once when claimed (2). Steps that happen outside the state (zone, friends, likes) are marked by the worker
export const GUIDE = D.guide || [];
export function guideMark(s, k) {
  if (!s.guide || typeof s.guide !== 'object') s.guide = {};
  if (!s.guide[k] && GUIDE.some(g => g.id === k)) { s.guide[k] = 1; return true; }
  return false;
}
export const FISH_MIN_MS = 6000;      // the client waits 8-18 s; 2 s of slack for a cast that left late on a slow phone
// a new player's first fish at the pier (owner, 2026-12-22): it bites after 3-4.5 s and is always a real fish, until
// the first one is in the bag (the first-steps mark, kept by the server: once per character)
export const FISH_FIRST_MS = 1000;
export const firstFish = s => !(s.guide && s.guide.fish);
export function act(s, op, a, ctx) {
  a = a && typeof a === 'object' ? a : {};
  const { now, dev = false, ev = [], rnd = Math.random } = ctx;
  switch (op) {
    case 'tick': return { ok: true };

    // ------------------------------------------------ shop and bag
    case 'buy_item': {
      const id = String(a.id || ''), n = int(a.n ?? 1, 1, 999);
      const it = ITEMS[id];
      if (!it || !it.buy || n === null) return no('item', 'ซื้อไม่ได้');
      if (id === 'pickaxe' && !isOpen('mine', now, dev)) return no('closed', 'เหมืองเปิด 1 ม.ค. 2027');
      const room = K.STORAGE_MAX - total(s);
      const got = Math.min(n, room);
      if (got <= 0) return no('full', 'โกดังเต็มแล้ว (' + K.STORAGE_MAX + ' ชิ้น)');
      if (!pay(s, 'coins', it.buy * got)) return no('coins', 'เหรียญไม่พอ');
      addItem(s, id, got);
      return { ok: true, got };
    }
    case 'sell_item': {
      const id = String(a.id || ''), n0 = int(a.n ?? 1, 1, K.STORAGE_MAX);
      if (!ITEMS[id] || n0 === null) return no('item', 'ขายไม่ได้');
      const n = Math.min(n0, count(s, id));
      if (n <= 0) return no('none', 'ไม่มีของชิ้นนี้');
      useItem(s, id, n);
      const price = (ITEMS[id].sell || 0) * n;
      earn(s, price);
      guideMark(s, 'sell');
      return { ok: true, n, price };
    }
    case 'eat': {
      const id = String(a.id || '');
      const f = (ITEMS[id] || {}).food || 0;
      if (s.fainted) return no('fainted', 'เป็นลมอยู่');
      if (f <= 0 || !useItem(s, id)) return no('none', 'ไม่มีของกิน');
      s.hunger = Math.min(100, s.hunger + f);
      guideMark(s, 'eat');
      return { ok: true, hunger: s.hunger };
    }

    // ------------------------------------------------ clothes, hair colour, passes, gold
    case 'buy_clothes': {
      const id = String(a.id || ''), c = CL[id];
      if (!c) return no('item', 'ไม่มีชุดนี้');
      if (s.owned.includes(id)) return { ok: true };
      if (c.cur === 'none') return no('off', 'ชุดนี้ไม่ได้ขายแล้ว');
      // swimwear: the port's swim shop opens with the island
      if (SWIM_SHOP.has(id) && !isOpen('island', now, dev)) return no('closed', 'ร้านชุดว่ายน้ำเปิด 1 ม.ค. 2027');
      // the price the player saw: if the team changed it meanwhile, nothing is charged and the game shows the new one
      if (a.c !== undefined && (String(a.c) !== c.cur || Number(a.p) !== c.amount)) return no('price', 'ราคาชุดนี้เพิ่งเปลี่ยน ดูราคาใหม่แล้วกดซื้ออีกครั้ง');
      // top-up pieces are sold only in the VIP boutique: only a VIP card holder gets in there
      if (c.cur === 'gold' && !s.vip) return no('vip', 'ชุดนี้ขายในย่าน VIP ต้องมีบัตร VIP ก่อน');
      if (!pay(s, c.cur, c.amount)) return no(c.cur, c.cur === 'coins' ? 'เหรียญไม่พอ' : 'โกลด์ไม่พอ เติมโกลด์ก่อนนะ');
      s.owned.push(id);
      // bought with real money: kept when the closed beta is wiped (wipeCbt), whatever the piece costs later
      if (c.cur === 'gold') (s.paid = s.paid || []).push(id);
      guideMark(s, 'clothes');
      return { ok: true };
    }
    case 'buy_tint': {
      const i = int(a.i, 0, D.hair_tints - 1);
      if (i === null) return no('tint', 'ไม่มีสีนี้');
      if (s.tints.includes(i)) return { ok: true };
      if (!pay(s, 'coins', K.TINT_PRICE)) return no('coins', 'เหรียญไม่พอ');
      s.tints.push(i);
      return { ok: true };
    }
    case 'vip_pass': {
      if (s.vip) return { ok: true };
      if (!pay(s, 'gold', K.VIP_PASS_GOLD)) return no('gold', 'โกลด์ไม่พอ บัตร VIP ' + K.VIP_PASS_GOLD + ' โกลด์ เติมโกลด์ก่อนนะ');
      s.vip = true;
      return { ok: true };
    }
    case 'taxi': {
      if (!cool(s, 'taxi', 1500, now)) return no('busy', 'รอสักครู่');
      const fare = K.TAXI_FARES[a.to];
      if (!fare) return no('zone', 'ไม่มีที่นี้');
      if (a.to === 'mine' && !isOpen('mine', now, dev)) return no('closed', 'เหมืองเปิด 1 ม.ค. 2027');
      if (a.to === 'port' && !isOpen('island', now, dev)) return no('closed', 'ท่าเรือเปิด 1 ม.ค. 2027');
      // the island has no road: the way off it is the ferry (the game offers no taxi there)
      if (s.island) return no('island', 'อยู่บนเกาะ นั่งเรือกลับท่าเรือก่อนนะ');
      if (!pay(s, 'coins', fare)) return no('coins', 'เหรียญไม่พอ');
      return { ok: true };
    }
    case 'profile': {
      const sx = a.sex === 'female' ? 'female' : 'male';
      if (s.onboarded && s.player && s.player.sex !== sx) giveSet(s, sx);
      const p = cleanPlayer(s, a);
      if (!p) return no('outfit', 'ชุดนี้ยังไม่ได้ซื้อ');
      // on the island the swimwear stays on: only one swim piece for another
      if (s.island && !swimOk(p.outfit)) return no('swim', 'อยู่บนเกาะต้องใส่ชุดว่ายน้ำ');
      s.player = p;
      return { ok: true };
    }

    // ------------------------------------------------ new player
    case 'starter': {
      const st = D.starters[String(a.kind || '')];
      if (!st) return no('kind', 'ไม่มีของขวัญนี้');
      if (s.onboarded) return no('done', 'รับของขวัญไปแล้ว');
      for (const [id, n] of Object.entries(st.items)) addItem(s, id, n);
      s.onboarded = true;
      giveSet(s, s.player.sex === 'female' ? 'female' : 'male', s.player.outfit || {});      // the look chosen just before
      return { ok: true };
    }

    case 'gift_seen':
      return giftSeen(s, now) ? { ok: true } : no('gift', 'ไม่มีของขวัญ');

    // ------------------------------------------------ farm plots
    case 'buy_plot': {
      if (s.plots.length >= K.PLOTS_MAX) return no('max', 'ครบ ' + K.PLOTS_MAX + ' แปลงแล้ว');
      if (!pay(s, 'coins', K.PLOT_BASE + (s.plots.length - K.PLOTS_START) * K.PLOT_STEP)) return no('coins', 'เหรียญไม่พอ');
      s.plots.push(newPlot());
      return { ok: true };
    }
    case 'plant': case 'water': case 'spray': case 'clean': case 'fert': case 'harvest': case 'clear': {
      const i = int(a.i, 0, s.plots.length - 1);
      if (i === null) return no('plot', 'ไม่มีแปลงนี้');
      const p = s.plots[i];
      if (op === 'plant') {
        const crop = String(a.crop || '');
        if (!CROPS[crop] || p.crop !== '') return no('plot', 'ปลูกไม่ได้');
        if (!useItem(s, 'seed_' + crop)) return no('seed', 'ไม่มีเมล็ด');
        s.plots[i] = { ...newPlot(), crop };
        guideMark(s, 'plant');
      } else if (op === 'water') {
        if (p.crop === '') return no('plot', 'ยังไม่ได้ปลูก');
        p.water = 100;
      } else if (op === 'spray') {
        if (!p.pests) return no('plot', 'ไม่มีแมลง');
        if (!useItem(s, 'pesticide')) return no('item', 'ไม่มียาฆ่าแมลง');
        p.pests = false;
      } else if (op === 'clean') {
        if (!p.toxin) return no('plot', 'ไม่มีสารพิษ');
        if (!useItem(s, 'cleaner')) return no('item', 'ไม่มีน้ำยา');
        p.toxin = false;
      } else if (op === 'fert') {
        if (p.crop === '' || p.fert || plotReady(p)) return no('plot', 'ใส่ปุ๋ยไม่ได้');
        if (!useItem(s, 'fertilizer')) return no('item', 'ไม่มีปุ๋ย');
        p.fert = true;
      } else if (op === 'harvest') {
        if (!plotReady(p)) return no('plot', 'ยังไม่โต');
        const n = addItem(s, 'crop_' + p.crop, plotYield(p));
        if (n <= 0) return no('full', 'โกดังเต็มแล้ว');
        s.plots[i] = newPlot();
        return { ok: true, n };
      } else s.plots[i] = newPlot();
      return { ok: true };
    }

    // ------------------------------------------------ animals
    case 'buy_animal': {
      const kind = String(a.kind || ''), d = ANIMALS[kind];
      if (!d) return no('kind', 'ไม่มีสัตว์นี้');
      if (s.pen_dirt >= 30) return no('dirty', 'ต้องทำความสะอาดคอกก่อน');
      if (kind === 'dog' && hasDog(s)) return no('dog', 'มีสุนัขเฝ้าฟาร์มได้ 1 ตัว');
      const used = slotsUsed(s);
      if (!(used + d.slots <= K.PEN_SLOTS || used === K.PEN_SLOTS - 1)) return no('full', 'คอกเต็ม');
      if (!pay(s, 'coins', d.buy)) return no('coins', 'เหรียญไม่พอ');
      s.animals.push({ kind, age: 0, health: 100, food: 100, sick: false, product: 0, id: s.next_id++ });
      farmLog(s, ev, 'ได้' + d.name + 'ตัวใหม่');
      return { ok: true };
    }
    case 'clean_pen': {
      if (s.pen_dirt < 5) return no('clean', 'คอกสะอาดอยู่แล้ว');
      if (!useItem(s, 'cleaner')) return no('item', 'ไม่มีน้ำยา');
      s.pen_dirt = 0;
      return { ok: true };
    }
    case 'feed': case 'cure': case 'collect': case 'sell_animal': {
      const an = s.animals.find(x => x.id === int(a.id, 0, MAX_INT));
      if (!an) return no('animal', 'ไม่พบสัตว์ตัวนี้');
      const d = ANIMALS[an.kind];
      if (op === 'feed') { if (!useItem(s, d.feed)) return no('item', 'ไม่มีอาหาร'); an.food = 100; }
      else if (op === 'cure') { if (!an.sick) return no('ok', 'ไม่ได้ป่วย'); if (!useItem(s, 'medicine')) return no('item', 'ไม่มียา'); an.sick = false; }
      else if (op === 'collect') {
        const n = Math.floor(an.product);
        if (!d.product || n <= 0) return no('none', 'ยังไม่มีผลผลิต');
        const got = addItem(s, d.product, n);
        an.product -= got;
        return { ok: true, n: got };
      } else {
        const price = animalPrice(an);
        s.animals.splice(s.animals.indexOf(an), 1);
        earn(s, price);
        return { ok: true, price };
      }
      return { ok: true };
    }

    // ------------------------------------------------ fishing: the server rolls the fish
    case 'fish_cast': {
      if (count(s, 'rod') <= 0) return no('rod', 'ต้องมีเบ็ดก่อน');
      if (s.fish && now - s.fish.at < 1500) return no('busy', 'รอสักครู่');
      if (!useItem(s, 'bait')) return no('bait', 'เหยื่อหมด');
      // off the island's pier the sea fish (the game says where it casts, the server knows who is on the island)
      s.fish = { at: now, sea: !!(a.sea && s.island && isOpen('island', now, dev)) };
      return { ok: true };
    }
    case 'fish_pull': {
      const f = s.fish;
      s.fish = null;
      const first = !!f && !f.sea && firstFish(s);
      // a bite comes 8-18 s after the cast; pulling sooner than 6 s is not a catch
      if (!f || now - f.at < (first ? FISH_FIRST_MS : FISH_MIN_MS) || now - f.at > 40000) return no('miss', 'ปลาหลุดไปแล้ว');
      const all = f.sea ? D.fish_sea : D.fish;
      const table = first ? all.filter(r => !r[0].startsWith('_') && !r[0].startsWith('fish_junk')) : all;
      const tot = table.reduce((x, r) => x + r[1], 0);
      let r = Math.floor(rnd() * tot), id = table[0][0];
      for (const row of table) { r -= row[1]; if (r < 0) { id = row[0]; break; } }
      if (id.startsWith('_')) return { ok: true, fish: '', miss: id.slice(1) };   // the line broke / the fish got away
      if (addItem(s, id, 1) <= 0) return no('full', 'โกดังเต็มแล้ว');
      if (D.items[id] && String(id).startsWith('fish_') && !String(id).startsWith('fish_junk')) guideMark(s, 'fish');
      return { ok: true, fish: id };
    }

    // ------------------------------------------------ the port and the island (the open beta)
    case 'ferry': {
      if (a.to === 'port') { s.island = false; return { ok: true }; }       // the way back is free
      if (a.to !== 'island') return no('to', 'ไม่มีที่นี้');
      if (!isOpen('island', now, dev)) return no('closed', 'เกาะเปิด 1 ม.ค. 2027');
      if (s.island) return { ok: true };
      if (s.jailed) return no('jail', 'ติดกรงอยู่');
      if (!swimOk(s.player.outfit)) return no('swim', 'ต้องใส่ชุดว่ายน้ำ (เสื้อและท่อนล่าง) ก่อนขึ้นเรือ');
      if (!pay(s, 'coins', K.FERRY_FARE)) return no('coins', 'เหรียญไม่พอ');
      s.island = true;
      return { ok: true };
    }
    case 'beach': {
      // paid fun on the island: a drink at the bar (fuller at once) or a surfboard (a little charm)
      if (!isOpen('island', now, dev)) return no('closed', 'เกาะเปิด 1 ม.ค. 2027');
      if (!s.island) return no('island', 'ต้องอยู่บนเกาะ');
      if (s.fainted) return no('fainted', 'เป็นลมอยู่');
      const what = String(a.what || '');
      if (what === 'drink') {
        const d = (D.drinks || {})[String(a.id || '')];
        if (!d) return no('drink', 'ไม่มีเครื่องดื่มนี้');
        if (s.coins < d.price) return no('coins', 'เหรียญไม่พอ');
        if (!cool(s, 'drink', 1500, now)) return no('busy', 'รอสักครู่');
        pay(s, 'coins', d.price);
        s.hunger = Math.min(100, s.hunger + d.food);
        return { ok: true, hunger: s.hunger };
      }
      // the sun loungers are free (owner, 22 Dec): the game no longer asks; an older game still does: yes, nothing
      // paid, no charm (lying idle must not farm it)
      if (what === 'sunbed') return { ok: true };
      if (what !== 'surf') return no('what', '');
      // a board is rented for its time (off it and back on in that time costs nothing, the game does not ask
      // again); a new rental only once the last has had its time
      if (s.coins < K.SURF_PRICE) return no('coins', 'เหรียญไม่พอ');
      if (!cool(s, 'beach_surf', K.SURF_SECS * 1000 - 2000, now)) return no('busy', 'ยังเช่าอยู่');
      pay(s, 'coins', K.SURF_PRICE);
      s.social += K.BEACH_CHARM;
      return { ok: true };
    }

    // ------------------------------------------------ lottery
    case 'lotto': {
      if (!isOpen('lotto', now, dev)) return no('closed', 'ร้านหวยเปิด 1 ม.ค. 2027');
      const n = int(a.n, 0, 99);
      if (n === null) return no('n', 'เลขไม่ถูกต้อง');
      if (s.lotto.length >= K.LOTTO_MAX_TICKETS) return no('max', 'ซื้อได้งวดละ ' + K.LOTTO_MAX_TICKETS + ' ใบ');
      if (!pay(s, 'coins', K.LOTTO_PRICE)) return no('coins', 'เหรียญไม่พอ');
      s.lotto.push(n);
      return { ok: true };
    }

    // ------------------------------------------------ the mine: one swing at a time, the server rolls the rocks
    case 'mine_open': {
      if (!isOpen('mine', now, dev)) return no('closed', 'เหมืองเปิด 1 ม.ค. 2027');
      const m = ensureMine(s, rnd);
      return { ok: true, r: m.r, wear: m.wear || 0 };
    }
    case 'mine_hit': {
      if (!isOpen('mine', now, dev)) return no('closed', 'เหมืองเปิด 1 ม.ค. 2027');
      const m = ensureMine(s, rnd);
      const i = int(a.i, 0, K.MINE_SLOTS - 1);
      if (i === null) return no('rock', '');
      if (s.fainted) return no('fainted', 'เป็นลมอยู่');
      if (count(s, 'pickaxe') <= 0) return no('pickaxe', 'ต้องมีอีเต้อก่อน ซื้อได้ที่ร้านอุปกรณ์เหมือง');
      if (s.hunger < K.MINE_MIN_HUNGER) return no('hungry', 'หิวจนไม่มีแรงขุด กินอะไรก่อนนะ');
      if (total(s) >= K.STORAGE_MAX) return no('full', 'โกดังเต็มแล้ว (' + K.STORAGE_MAX + ' ชิ้น) ขายของก่อนนะ');
      // a swing every MINE_HIT_MS at most; a few may wait (a batch from a slow connection)
      m.tok = Math.min(K.MINE_TOKENS, (m.tok ?? K.MINE_TOKENS) + Math.max(0, now - (m.at || 0)) / K.MINE_HIT_MS);
      m.at = now;
      if (m.tok < 1) return no('busy', '');
      m.tok -= 1;
      const rock = m.r[i];
      rock[1] -= 1;
      s.hunger = Math.max(0, s.hunger - K.MINE_HUNGER);
      m.wear = (m.wear || 0) + 1;
      let worn = false;
      if (m.wear >= K.PICK_HITS) { m.wear = 0; useItem(s, 'pickaxe'); worn = true; }
      if (rock[1] > 0) return { ok: true, hp: rock[1], worn };
      const ore = 'ore_' + rock[0];
      addItem(s, ore, 1);
      m.r[i] = rollRock(rnd);
      m.n = (m.n || 0) + 1;
      return { ok: true, hp: 0, got: ore, rock: m.r[i], worn };
    }

    // ------------------------------------------------ stocks: at the price the market has now, the one the game showed
    case 'stock_buy': case 'stock_sell': {
      if (!isOpen('stocks', now, dev)) return no('closed', 'ตลาดหุ้นเปิด 1 ม.ค. 2027');
      const mk = ctx.market;
      if (!mk || !mk.px) return no('market', 'ตลาดหุ้นยังไม่พร้อม ลองใหม่อีกครั้ง');
      const sym = String(a.sym || ''), px = mk.px[sym];
      if (!STOCKS[sym] || !(px > 0)) return no('sym', 'ไม่มีหุ้นตัวนี้');
      const n = int(a.n, 1, K.STOCK_MAX);
      if (n === null) return no('n', 'จำนวนไม่ถูกต้อง');
      if (Number(a.p) !== px) return no('price', 'ราคาเพิ่งเปลี่ยน ดูราคาใหม่แล้วกดอีกครั้ง');
      if (!s.stocks || typeof s.stocks !== 'object') s.stocks = {};
      const h = s.stocks[sym] || { n: 0, cost: 0 };
      if (op === 'stock_buy') {
        if (h.n + n > K.STOCK_MAX) return no('max', 'ถือหุ้นตัวหนึ่งได้ไม่เกิน ' + comma(K.STOCK_MAX) + ' หุ้น');
        const cost = stockBuyCost(px, n);
        if (!pay(s, 'coins', cost)) return no('coins', 'เหรียญไม่พอ');
        s.stocks[sym] = { n: h.n + n, cost: h.cost + cost };
        return { ok: true, n, paid: cost, px };
      }
      if (h.n < n) return no('none', 'มีหุ้นไม่พอ');
      const got = stockSellGets(px, n);
      earn(s, got);
      const left = h.n - n;
      if (left > 0) s.stocks[sym] = { n: left, cost: Math.round(h.cost * left / h.n) };
      else delete s.stocks[sym];
      return { ok: true, n, got, px };
    }

    // ------------------------------------------------ O-X: the board lives here, the house plays O
    case 'ox_move': case 'ox_reset':      // O-X is played between two players now (the zone server), never against the house
      return no('gone', 'เกม OX เล่นกับผู้เล่นคนอื่นเท่านั้น');

    // ------------------------------------------------ friends and charm
    case 'talk': case 'add_friend': case 'steal': {
      const npc = String(a.npc || '');
      if (!D.npcs[npc]) return no('npc', 'ไม่รู้จักคนนี้');
      if (op === 'talk') {
        if (!cool(s, 'talk', 1500, now)) return no('busy', '');
        if (s.friends[npc] !== undefined) s.friends[npc] += 1;
        else s.acquaint[npc] = (s.acquaint[npc] || 0) + 1;
        guideMark(s, 'talk');
        return { ok: true };
      }
      if (op === 'add_friend') {
        if (s.friends[npc] !== undefined) return { ok: true };
        if ((s.acquaint[npc] || 0) < K.FRIEND_AT) return no('early', 'คุยกันอีกหน่อยนะ');
        s.friends[npc] = s.acquaint[npc];
        delete s.acquaint[npc];
        return { ok: true };
      }
      if (s.friends[npc] === undefined) return no('friend', 'ต้องเป็นเพื่อนกันก่อน');
      if ((s.steal[npc] || 0) > s.t) return no('wait', 'ผักของ' + npc + 'ยังไม่โต รออีก ' + Math.ceil(s.steal[npc] - s.t) + ' นาที');
      s.steal[npc] = s.t + 180;
      if (D.npcs[npc].dog && rnd() < 0.5) return { ok: true, dog: true, msg: 'โดนหมาของ' + npc + 'ไล่กัด! วิ่งหนีมือเปล่า' };
      const c = pick(Object.keys(CROPS), rnd);
      const n = addItem(s, 'crop_' + c, 1 + Math.floor(rnd() * 4));
      return { ok: true, crop: c, n, msg: 'แอบเก็บ' + CROPS[c].name + 'จากไร่' + npc + 'ได้ ' + n };
    }
    case 'guide_claim': {
      if (!s.guide || typeof s.guide !== 'object') s.guide = {};
      const k = String(a.k || '');
      if (k === 'all') {
        if (s.guide.all) return no('done', 'รับไปแล้ว');
        if (!GUIDE.every(g => s.guide[g.id] === 2)) return no('early', 'ทำให้ครบทุกข้อก่อนนะ');
        s.guide.all = 2;
        earn(s, D.guide_bonus || 0);
        return { ok: true, got: D.guide_bonus || 0 };
      }
      const g = GUIDE.find(x => x.id === k);
      if (!g) return no('step', 'ไม่มีขั้นนี้');
      if (s.guide[k] === 2) return no('done', 'รับไปแล้ว');
      if (s.guide[k] !== 1) return no('early', 'ยังทำไม่สำเร็จ');
      s.guide[k] = 2;
      earn(s, g.reward);
      return { ok: true, got: g.reward };
    }
    case 'social': {
      // chatting near someone (every 8 s) or an NPC liking your outfit (every 20 s): +1 charm
      const why = a.why === 'compliment' ? 'compliment' : 'chat';
      if (!cool(s, 'soc_' + why, why === 'chat' ? 7500 : 19000, now)) return no('busy', '');
      s.social += 1;
      return { ok: true };
    }

    // ------------------------------------------------ fights, jail, hunger
    case 'brawl': {
      // both fighters get a lump on the head (the other one through hitBy); fighting in jail is allowed but
      // makes the stay worse: each piece of trash counts for less and bail costs more
      if (!cool(s, 'brawl', 1500, now)) return no('busy', '');
      s.bumps = Math.min(K.BUMPS_MAX, s.bumps + 1);
      s.aggro = Math.min(K.AGGRO_JAIL, s.aggro + K.AGGRO_PER_FIGHT);
      if (s.jailed) { s.jail_fights += 1; return { ok: true, jailed: true }; }
      if (s.aggro >= K.AGGRO_JAIL) { s.jailed = true; s.jail_fights = 0; s.island = false; }
      return { ok: true, jailed: s.jailed };
    }
    case 'treat': {
      // only the doctor takes the lumps away
      if (s.bumps <= 0) return no('none', 'ไม่มีอาการอะไร');
      if (!pay(s, 'coins', treatCost(s))) return no('coins', 'เหรียญไม่พอ');
      s.bumps = 0;
      return { ok: true };
    }
    case 'trash': {
      if (!s.jailed) return no('free', '');
      if (!cool(s, 'trash', 700, now)) return no('busy', '');
      s.aggro = Math.max(0, s.aggro - trashStep(s));
      return { ok: true };
    }
    case 'release': {
      if (!s.jailed) return { ok: true };
      if (s.aggro > K.AGGRO_RELEASE) return no('early', 'ยังบำเพ็ญประโยชน์ไม่ครบ');
      s.jailed = false;
      s.jail_fights = 0;
      return { ok: true };
    }
    case 'bail': {
      if (!s.jailed) return { ok: true };
      if (!pay(s, 'coins', bailCost(s))) return no('coins', 'เหรียญไม่พอ');
      s.jailed = false;
      s.jail_fights = 0;
      s.aggro = K.AGGRO_RELEASE;
      return { ok: true };
    }
    case 'ambulance': {
      if (!s.fainted) return { ok: true };
      if (!pay(s, 'coins', K.AMBULANCE_PRICE)) return no('coins', 'เหรียญไม่พอ');
      wake(s, 'ambulance', ev);
      return { ok: true };
    }
    case 'wake': {
      if (!s.fainted) return { ok: true };
      if (now < s.faint_until - 1500) return no('early', 'ยังฟื้นไม่ได้');
      wake(s, 'wait', ev);
      return { ok: true };
    }

    // ------------------------------------------------ bank: the wallet and the balance change together
    case 'bank_in': case 'bank_out': {
      const c = int(a.c ?? 0, 1, MAX_INT), g = 0;      // coins only (no gold in the game)
      if (c === null) return no('amount', 'จำนวนไม่ถูกต้อง');
      if (op === 'bank_in') {
        if (s.coins < c || s.gold < g) return no('wallet', 'ในกระเป๋าไม่พอ');
        s.coins -= c; s.gold -= g;
        s.bank_c = Math.min(MAX_INT, s.bank_c + c); s.bank_g = Math.min(MAX_INT, s.bank_g + g);
        return { ok: true, log: { kind: 'in', coins: c, gold: g, fee_coins: 0, fee_gold: 0 } };
      }
      if (s.bank_c < c || s.bank_g < g) return no('bank', 'ยอดในธนาคารไม่พอ');
      const fee = bankFee(c, g);
      s.bank_c -= c; s.bank_g -= g;
      earn(s, c - fee.c); s.gold = Math.min(MAX_INT, s.gold + g - fee.g);
      return { ok: true, got: { coins: c - fee.c, gold: g - fee.g, fee_coins: fee.c, fee_gold: fee.g },
        log: { kind: 'out', coins: c - fee.c, gold: g - fee.g, fee_coins: fee.c, fee_gold: fee.g } };
    }

    // ------------------------------------------------ developers only
    case 'scale': {
      if (!dev) return no('dev', 'เฉพาะทีมงาน');
      const v = Number(a.v);
      if (!SCALES.includes(v)) return no('scale', '');
      s.scale = v;
      return { ok: true };
    }
    case 'dev_grant': {
      if (!dev) return no('dev', 'เฉพาะทีมงาน');
      grantDev(s);
      return { ok: true };
    }
  }
  return no('op', 'ไม่รู้จักคำสั่งนี้');
}

// what the game gets back (everything except the server's own bookkeeping)
export function view(s, now) {
  const { rl, fish, gp_day, gp_used, next_id, faint_until, rid, rres, rq_w, rq_n, mine, ...rest } = s;
  const out = { ...rest, faint_left: s.fainted ? Math.max(0, (faint_until - now) / 1000) : 0 };
  if (mine) out.mine = { r: mine.r, wear: mine.wear || 0 };      // not the swing clock
  return out;
}

export { day, comma };
