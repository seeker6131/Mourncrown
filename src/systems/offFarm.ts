// 🌙 Offline farming (director 22 Nov: "turn it on and close the game; everyone Lv15+ can, VIP gets the full system and more,
// both still less than playing with the screen on all day — and every kind of item can still drop, just a bit harder").
// The hero keeps hunting on one monster map while the game is closed. When the player comes back (or presses stop) the
// SERVER works out how long it was, how many monsters that is (fewer per minute than real play; VIP more and for longer),
// pays each kill with the normal kill rules (EXP, gold, materials, gear of every rarity — the same rolls, fewer kills), and
// eats the food the trip needs (no food = a slower hunt). Rates are never shown in the game.
import type { GameState } from '../core/state';
import { STAGES, scaleStats, mobFor } from '../world/stages';
import { MONSTERS } from '../data/monsters';
import { derive } from './stats';
import { applyKill } from './rewards';
import { vipActive } from './premium';
import { supplyPerHour } from './supplies';
import { addItem, sellPrice } from './inventory';
import { clampRes, energy, restoreEnergy, energyLeft, huntLeft, TONIC_DAY, TONIC_GATHER, TONIC_HUNT } from './economy';
import { itemDef } from '../data/items';
import { addLootMail, type MailLoot } from './mail';
import { isGear } from './loot';
import { lootOpt, disMatch, dismantleYield, lootSkip, sellMatch } from './lootOpt';

export const OFF_LV = 15;
/** monsters a minute while away (playing by hand is several times more) */
export const OFF_KPM = { free: 15, vip: 15 };   // (director 9 Dec: "full" — about the server's average real play a minute; secret)
/** the longest one trip counts */
export const OFF_HOURS = { free: 4, vip: 168 };   // (director 9 Dec: free 4 hours at full rate; VIP unlimited — a week is only the safety stop)
/** 🪵🪨🍖 what the hero gathers on the way, a minute (grows with the level; VIP x1.75) — far less than gathering by hand */
export const OFF_RES = { wood: 1.2, stone: 1, food: 0.8 };
/** ⚡ (director 23 Nov) tiredness counts on a trip too: wood / stone cost gather energy, meat hunt energy (units per point) */
export const OFF_GATHER_PER = 2, OFF_MEAT_PER = 3;
/** 👑 VIP: food that runs short on a trip is bought from the shop with gold (the ration's price) */
export const OFF_FOOD_PRICE = itemDef('ration').price / (itemDef('ration').food ?? 20);
/** at most this many kills worked out in one go (server time) */
export const OFF_MAX_KILLS = 160000;   // (a week at the full rate ≈ 1 s of server time)

/** armed = switched on, waiting for the player to leave; at = counting since (left the game); end = came back (to claim) */
export type OffTrip = { armed?: boolean; at?: number; n?: number; tonic?: boolean; end?: number; /** the map picked (0 = the highest open) */ pick?: number; /** the map it would have been, when lowered for safety */ want?: number };
type OS = GameState & { off?: OffTrip; tdUnlockAll?: boolean };
/** (24 Nov, director) away less than this (a blip, a tab switched for a moment) = not a trip: it waits for the next time */
export const OFF_MIN_AWAY = 60000;
export const offOn = (s: GameState) => !!(s as OS).off;
/** the map an offline trip would use: this one if it is a monster map the hero may enter, else the highest open one */
export function offMapFor(s: GameState, n: number) {
  const ok = (m: number) => m >= 1 && m <= STAGES.length && STAGES[m - 1].req <= s.level;
  if (ok(n)) return n;
  for (let m = STAGES.length; m >= 1; m--) if (ok(m)) return m;
  return 0;
}
/** (server) switch on (director 24 Nov): it starts when the player LEAVES the game (screen off, app closed, the device off)
 *  and hunts the highest monster map the hero may enter then */
export function offStart(s: GameState, pick: number, now: number, tonic = true): { ok: true; n: number; hours: number } | { refused: string } {
  if (s.level < OFF_LV) return { refused: 'level' };
  if (offOn(s)) return { refused: 'on' };
  const p = Math.max(0, Math.floor(Number(pick) || 0)), m = offMapFor(s, p || 999); if (!m) return { refused: 'map' };
  (s as OS).off = { armed: true, tonic: !!tonic, pick: p ? m : 0 };
  return { ok: true, n: m, hours: vipActive(s, now) ? OFF_HOURS.vip : OFF_HOURS.free };
}
/** (server) switch off before leaving (only while it waits) */
export function offCancel(s: GameState): { ok: true } | { refused: string } {
  const o = (s as OS).off; if (!o) return { refused: 'off' };
  if (o.at) return { refused: 'running' };
  delete (s as OS).off; return { ok: true };
}
/** (server) the player left: an armed trip starts counting, on the highest map open now. true = changed */
export function offAway(s: GameState, now: number) {
  const o = (s as OS).off; if (!o || o.at || o.end) return false;
  const m = offMapSafe(s, o.pick ?? 0), want = offMapFor(s, o.pick || 999); if (!m) return false;
  o.at = now; o.n = m; if (want > m) o.want = want; return true;
}
/** (server) the player is back: a trip that counted long enough stops (to claim); a blip goes back to waiting. true = changed */
export function offBack(s: GameState, now: number) {
  const o = (s as OS).off; if (!o || !o.at || o.end) return false;
  if (now - o.at < OFF_MIN_AWAY && o.armed) { delete o.at; delete o.n; delete o.want; } else o.end = now;
  return true;
}
/** 🛡 (director 24 Nov: "if the hero would die there, farm a lower map by itself") can the hero hunt map n alone, for hours?
 *  The map's toughest normal monster, two at a time: what they take off the hero while one is killed must stay under
 *  OFF_SAFE_HP of the hero's HP (regen and potions cover the rest). */
export const OFF_SAFE_HP = 0.5;
export function offSafe(s: GameState, n: number) {
  const st = STAGES[n - 1]; if (!st) return false;
  const d = derive(s), hit = Math.max(d.atk, d.matk), perSec = 1000 / Math.max(200, d.attackInterval);
  return st.land.mobs.every(m => {
    const b = MONSTERS[m.kind]; if (!b || b.animal) return true;
    const mon = scaleStats(b, st.level, false), cd = (b.attackCooldown ?? 1400) / 1000;
    const ttk = mon.hp / Math.max(1, hit * 100 / (100 + mon.def * 3) * (1 + d.crit * 0.8) * perSec);
    const taken = 2 * (mon.atk * 100 / (100 + d.def * 3)) * (1 - d.evade) / cd * ttk;
    return taken <= d.maxHp * OFF_SAFE_HP;
  });
}
/** the map a trip hunts: the one picked (0 = the highest open), lowered until the hero can hold it */
export function offMapSafe(s: GameState, pick: number) {
  let m = offMapFor(s, pick || 999);
  while (m > 1 && !offSafe(s, m)) m--;
  return m;
}
/** a trip that is counting or stopped (not only waiting) */
export const offRan = (s: GameState) => !!(s as OS).off?.at;
export interface OffResult { /** the map picked, when it was lowered for safety */ want?: number; /** the bag was full: sent to the mailbox */ mailItems?: { id: string; qty: number; rar: number }[]; mins: number; kills: number; n: number; vip: boolean; exp: number; gold: number; levels: number; wood: number; stone: number; meat: number; food: number; hungry: boolean; bought: number; boughtGold: number; tonics: number; tired: boolean; items: { id: string; qty: number; rar: number }[]; sold: number; soldGold: number; /** 👑 gear pieces auto-dismantled */ dis?: number; /** 👑 gear left behind (rarity not ticked to pick up) */ left?: number }
/** (server) back: pay the trip and stop (null = no trip running) */
export function offSettle(s: GameState, now: number, rnd: () => number = Math.random): OffResult | null {
  const o = (s as OS).off; if (!o || !o.at || !o.n) return null;
  delete (s as OS).off;
  const vip = vipActive(s, now), st = STAGES[o.n - 1], end = Math.min(o.end ?? now, now);
  const mins = Math.max(0, Math.min(end - o.at, (vip ? OFF_HOURS.vip : OFF_HOURS.free) * 3600000)) / 60000;
  const res: OffResult = { ...(o.want ? { want: o.want } : {}), mins: Math.floor(mins), kills: 0, n: o.n, vip, exp: 0, gold: 0, levels: 0, wood: 0, stone: 0, meat: 0, food: 0, hungry: false, bought: 0, boughtGold: 0, tonics: 0, tired: false, items: [], sold: 0, soldGold: 0 };
  if (!st || mins < 1) return res;
  // the trip's food (the same rule as hunting on that map); not enough = only part of the trip was hunted
  const need = supplyPerHour(s, o.n, now) * mins / 60;
  if (vip && need > s.res.food) {   // 👑 VIP: the shortfall is bought with gold, as far as the gold goes
    const buy = Math.min(Math.ceil(need - s.res.food), Math.floor(s.gold / OFF_FOOD_PRICE)), cost = Math.ceil(buy * OFF_FOOD_PRICE);
    if (buy > 0) { s.gold -= cost; s.res.food += buy; res.bought = buy; res.boughtGold = cost; }
  }
  const eat = Math.min(s.res.food, Math.ceil(need));
  s.res.food -= eat; res.food = eat; const part = need > 0 ? Math.min(1, Math.max(0.25, eat / need)) : 1; res.hungry = part < 1;   // (rounding the food up never counts as more than the trip)
  const kills = Math.min(OFF_MAX_KILLS, Math.floor(mins * (vip ? OFF_KPM.vip : OFF_KPM.free) * part));
  const got: { id: string; qty: number; gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string } }[] = [];
  const give = (id: string, qty: number, gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string }) => { got.push({ id, qty, gear }); return true; };
  for (let i = 0; i < kills; i++) {
    const mon = mobFor(st, rnd());
    const r = applyKill(s, o.n, mon, false, false, rnd, false, give);
    res.exp += r.exp; res.gold += r.gold; res.levels += r.levels;
  }
  res.kills = kills;
  { // 🪵🪨🍖 gathered on the way (the warehouse's room still limits it)
    const k = mins * (1 + s.level / 50) * (vip ? 1.75 : 1), w0 = s.res.wood, s0 = s.res.stone, f0 = s.res.food;
    let wood = Math.floor(OFF_RES.wood * k), stone = Math.floor(OFF_RES.stone * k), meat = Math.floor(OFF_RES.food * k);
    // ⚡ tiredness (energy() has already given back what the hours away restored): a stamina tonic from the bag is drunk
    //  when the energy runs short (if the player allowed it; the daily limit holds) — a tonic gives far more than resting
    const gNeed = () => (wood + stone) / OFF_GATHER_PER, hNeed = () => meat / OFF_MEAT_PER;
    const en = energy(s, now);
    while (o.tonic !== false && (gNeed() > energyLeft(s, now) || hNeed() > huntLeft(s, now)) && (en.tonic ?? 0) < TONIC_DAY) {
      const t = s.inventory.find(i => i.id === 'tonic_stamina'); if (!t) break;
      t.qty -= 1; if (t.qty <= 0) s.inventory.splice(s.inventory.indexOf(t), 1);
      en.tonic = (en.tonic ?? 0) + 1; restoreEnergy(s, TONIC_GATHER, TONIC_HUNT, now); res.tonics++;
    }
    const gl = energyLeft(s, now), hl = huntLeft(s, now);
    if (gNeed() > gl) { const f = gl / gNeed(); wood = Math.floor(wood * f); stone = Math.floor(stone * f); res.tired = true; }
    if (hNeed() > hl) { meat = Math.floor(meat * hl / hNeed()); res.tired = true; }
    en.gather += (wood + stone) / OFF_GATHER_PER; en.hunt += meat / OFF_MEAT_PER;
    s.res.wood += wood; s.res.stone += stone; s.res.food += meat; clampRes(s);
    res.wood = s.res.wood - w0; res.stone = s.res.stone - s0; res.meat = s.res.food - f0;
  }
  if (vip) {   // 👑 the VIP auto-dismantle setting holds here too (player report 25 Nov: "I set dismantle and it still doesn't" — the trip put every Common in the bag)
    const lo = lootOpt(s); let shards = 0, cores = 0, n = 0, left = 0;
    if (lo.dis.length) for (let i = got.length - 1; i >= 0; i--) {
      const g = got[i], d = itemDef(g.id); if (!isGear(d) || (g.gear?.set && !lo.disSet) || !disMatch(lo.dis, g.gear?.rar ?? d.rarity)) continue;
      const y = dismantleYield(d.rarity); shards += y.shards * g.qty; cores += y.cores * g.qty; n += g.qty; got.splice(i, 1);
    }
    let sold = 0;
    if (lo.sell.length) for (let i = got.length - 1; i >= 0; i--) {   // 💰 the VIP sell setting (director 13 Dec): the shop price, straight to gold
      const g = got[i], d = itemDef(g.id); if (!isGear(d) || (g.gear?.set && !lo.disSet) || !sellMatch(lo.sell, g.gear?.rar ?? d.rarity)) continue;
      const p = sellPrice({ id: g.id, qty: g.qty, uid: 0, upg: 0 }) * g.qty; s.gold += p; res.soldGold += p; sold += g.qty; got.splice(i, 1);
    }
    if (sold) res.sold = sold;
    if (lo.keep.length) for (let i = got.length - 1; i >= 0; i--) {   // ⛏ the "pick up" setting too: gear of an unticked rarity is left behind (as on the map)
      const g = got[i], d = itemDef(g.id), rar = g.gear?.rar ?? d.rarity; if (!isGear(d) || !lootSkip(s, true, rar, now, !!g.gear?.set)) continue;
      left += g.qty; got.splice(i, 1);
    }
    if (left) res.left = left;
    if (shards) got.push({ id: 'mana_shard', qty: shards });
    if (cores) got.push({ id: 'ancient_core', qty: cores });
    if (n) res.dis = n;
  }
  // into the bag — what joins a stack already there first (no new slot), then gear from the rarest down, then new stacks; what does
  // not fit goes to a letter (24 Nov: a full bag sold every sword / bow / helmet unseen — director: never sell, mail it)
  const had = new Set(s.inventory.map(i => i.id)), rank = (g: (typeof got)[number]) => g.gear ? 1 : itemDef(g.id).stack && had.has(g.id) ? 0 : 2;
  got.sort((a, b) => rank(a) - rank(b) || (b.gear?.rar ?? 0) - (a.gear?.rar ?? 0));   // (a stack already in the bag, then gear, then new stacks)
  const loot: MailLoot[] = [];
  const sum = new Map<string, { id: string; qty: number; rar: number }>(), gone = new Map<string, { id: string; qty: number; rar: number }>();
  const note = (m: typeof sum, g: (typeof got)[number]) => { const k = g.id + ':' + (g.gear?.rar ?? ''); const e = m.get(k) ?? { id: g.id, qty: 0, rar: g.gear?.rar ?? -1 }; e.qty += g.qty; m.set(k, e); };
  for (const g of got) {
    if (addItem(s, g.id, g.qty, 0, g.gear)) note(sum, g);
    else { note(gone, g); const l = loot.find(q => !g.gear && !q.rar && q.id === g.id); if (l) l.qty += g.qty; else loot.push({ id: g.id, qty: g.qty, ...(g.gear ?? {}) }); }
  }
  // (9 Dec: long full-rate trips) a bag-full overflow of thousands of plain gear would swell the save: past 300 letters' worth,
  //  gear below Super Rare that did not fit is broken down into shards / cores (never sold; set pieces kept)
  if (loot.filter(l => itemDef(l.id) && isGear(itemDef(l.id))).length > 300) {
    let shards = 0, cores = 0, n = 0;
    for (let i = loot.length - 1; i >= 0; i--) { const l = loot[i], d = itemDef(l.id), rar = l.rar ?? d.rarity;
      if (!isGear(d) || rar >= 3 || l.set) continue; const y = dismantleYield(d.rarity); shards += y.shards * l.qty; cores += y.cores * l.qty; n += l.qty; loot.splice(i, 1); }
    if (shards) loot.push({ id: 'mana_shard', qty: shards }); if (cores) loot.push({ id: 'ancient_core', qty: cores }); if (n) res.dis = (res.dis ?? 0) + n;
    gone.clear(); for (const l of loot) note(gone, { id: l.id, qty: l.qty, ...(isGear(itemDef(l.id)) ? { gear: { rar: l.rar ?? itemDef(l.id).rarity } } : {}) });   // (the letter's list as it now is)
  }
  if (gone.size) {   // 📬 (director 24 Nov) never sold: into a letter, claimed bit by bit as the bag has room
    res.mailItems = [...gone.values()].sort((a, b) => b.rar - a.rar || b.qty - a.qty);
    addLootMail(s, { from: 'ฟาร์มออฟไลน์', title: '📬 ของจากฟาร์มออฟไลน์', text: 'กระเป๋าเต็มระหว่างฟาร์ม ของที่เหลืออยู่ในจดหมายนี้ — กดรับได้เรื่อยๆ ตามช่องว่างในกระเป๋าจนกว่าจะหมด' }, loot, now);
  }
  res.items = [...sum.values()].sort((a, b) => b.rar - a.rar || b.qty - a.qty);
  return res;
}
