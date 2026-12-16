import { fwOn } from './farewell';
import { energy, restoreEnergy, TONIC_DAY, TONIC_GATHER, TONIC_HUNT, GATHER_FULL, GATHER_TAIL } from './economy';
// Inventory / Equipment / Upgrade — pure functions over GameState.
import type { GameState, InvItem } from '../core/state';
import { dismantleYield, lootOpt, disMatch, sellMatch } from './lootOpt';
import { vipActive } from './premium';
import { invSize } from '../core/state';
import { baseTier, isGear } from './loot';
import { itemDef, MAX_UPGRADE, maxUpgrade, upgradeChanceOf, upgradeCost, type EquipSlot } from '../data/items';
import { derive } from './stats';
import { buffCap, buffFull, sameBuff, stackUntil, type Incoming } from './buffs';
import { GEAR_SLOTS, isGearType } from '../data/items';

export function countItem(s: GameState, id: string): number {
  return s.inventory.filter(i => i.id === id).reduce((a, b) => a + b.qty, 0);
}

export function addItem(s: GameState, id: string, qty = 1, upg = 0, gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string }): boolean {
  const d = itemDef(id);
  if (d.stack) {
    const ex = s.inventory.find(i => i.id === id);
    if (ex) { ex.qty += qty; return true; }
    if (s.inventory.length >= invSize(s)) return false;
    s.inventory.push({ uid: s.nextUid++, id, qty, upg: 0 });
    return true;
  }
  for (let n = 0; n < qty; n++) {
    if (s.inventory.length >= invSize(s)) return false;
    s.inventory.push({ uid: s.nextUid++, id, qty: 1, upg, ...(gear ?? {}) });
  }
  return true;
}

export function removeItem(s: GameState, id: string, qty = 1): boolean {
  if (countItem(s, id) < qty) return false;
  for (const it of [...s.inventory]) {
    if (it.id !== id || qty <= 0) continue;
    if (isEquipped(s, it.uid)) continue;
    const take = Math.min(qty, it.qty);
    it.qty -= take; qty -= take;
    if (it.qty <= 0) s.inventory.splice(s.inventory.indexOf(it), 1);
  }
  return qty <= 0;
}

export function removeUid(s: GameState, uid: number, qty = 1) {
  const it = s.inventory.find(i => i.uid === uid);
  if (!it) return;
  unequipUid(s, uid);
  it.qty -= qty;
  if (it.qty <= 0) s.inventory.splice(s.inventory.indexOf(it), 1);
}

export function isEquipped(s: GameState, uid: number): boolean {
  return GEAR_SLOTS.some(k => s.equip[k] === uid);   // (all 5 slots — 22 Nov)
}

export function equip(s: GameState, uid: number): boolean {
  const it = s.inventory.find(i => i.uid === uid);
  if (!it) return false;
  const d = itemDef(it.id);
  if (!isGearType(d.type)) return false;
  s.equip[d.type as EquipSlot] = uid;
  clampVitals(s);
  return true;
}

export function unequipUid(s: GameState, uid: number) {
  for (const k of GEAR_SLOTS) if (s.equip[k] === uid) s.equip[k] = null;
  clampVitals(s);
}

export function clampVitals(s: GameState) {
  const d = derive(s);
  s.hp = Math.min(s.hp, d.maxHp);
  s.mp = Math.min(s.mp, d.maxMp);
}

export function useItem(s: GameState, uid: number, now = Date.now()): { heal: number; mana: number; food?: number; buff?: string; recall?: boolean; left?: number; stacked?: boolean; full?: boolean; tired?: 'day' | 'full'; stamina?: number } | null {
  const it = s.inventory.find(i => i.uid === uid);
  if (!it) return null;
  const d = itemDef(it.id);
  if (d.type !== 'consumable' || d.pick !== undefined || d.sbox || d.promo) return null;   // (a selector chest opens with openPick; 🎁 a Secret Box with sboxOpen)
  // ⏳ a buff: the same one adds its time (up to 1 h, VIP 3 h); already full → nothing is used up
  if (d.stamina) {   // ⚡ the stamina tonic: a few a day, and only when tired
    const en = energy(s, now);
    if ((en.tonic ?? 0) >= TONIC_DAY) return { heal: 0, mana: 0, tired: 'day' };
    if (en.gather < 1 && en.hunt < 1) return { heal: 0, mana: 0, tired: 'full' };
    en.tonic = (en.tonic ?? 0) + 1; restoreEnergy(s, TONIC_GATHER, TONIC_HUNT, now); removeUid(s, uid, 1);
    return { heal: 0, mana: 0, buff: d.name, stamina: Math.floor(GATHER_FULL + GATHER_TAIL - en.gather) };
  }
  const inc: Incoming | null = d.buff ? { slot: 'buff', stat: d.buff.stat, pct: d.buff.pct } : d.elixir ? { slot: 'elixir', name: d.name } : null;
  if (inc && !d.heal && !d.mana && buffFull(s, inc, now)) return { heal: 0, mana: 0, buff: d.name, full: true };
  const same = !!inc && sameBuff(s, inc, now), cap = buffCap(s, now);
  const der = derive(s);
  const heal = Math.min((d.heal ?? 0) + Math.round(der.maxHp * (d.healPct ?? 0) / 100), der.maxHp - s.hp);
  const mana = Math.min((d.mana ?? 0) + Math.round(der.maxMp * (d.manaPct ?? 0) / 100), der.maxMp - s.mp);
  s.hp += heal; s.mp += mana;
  if (d.food) s.res.food += d.food;
  let left: number | undefined;
  if (d.buff) { const until = stackUntil(s.buff?.until, same, d.buff.mins * 60000, cap, now); s.buff = { stat: d.buff.stat, pct: d.buff.pct, until }; left = until - now; }
  if (d.elixir) { const { mins, ...fx } = d.elixir, e = s as GameState & { elixir?: { until: number } }, until = stackUntil(e.elixir?.until, same, mins * 60000, cap, now); e.elixir = { ...fx, until, name: d.name } as never; left = until - now; }
  removeUid(s, uid, 1);
  return { heal, mana, food: d.food, buff: d.buff || d.elixir ? d.name : undefined, recall: d.recall, ...(left !== undefined ? { left, stacked: same } : {}) };
}

export function equippedLook(s: GameState, slot: EquipSlot): number {
  const uid = s.equip[slot];
  if (uid == null) return -1;
  const it = s.inventory.find(i => i.uid === uid);
  return it ? itemDef(it.id).look ?? 0 : -1;
}

export type UpgradeResult = 'ok' | 'fail' | 'max' | 'no_gold' | 'no_shard' | 'no_abyss' | 'invalid';

export function tryUpgrade(s: GameState, uid: number, rnd: () => number = Math.random, bonus = 0): UpgradeResult {   // (bonus: points of chance from fusion — systems/fusion.ts)
  const it = s.inventory.find(i => i.uid === uid);
  if (!it) return 'invalid';
  const d = itemDef(it.id);
  if (!isGearType(d.type)) return 'invalid';
  if (it.upg >= maxUpgrade(d.rarity, s.level)) return 'max';
  const fw = fwOn(), cost = fw ? { gold: 0, shards: 0, abyss: 0 } : upgradeCost(it.upg, d), awake = it.upg >= MAX_UPGRADE;   // (💠 past +10: abyss crystals; a failure never lowers it)   // (🌅 the farewell: free, always succeeds)
  if (s.gold < cost.gold) return 'no_gold';
  if (countItem(s, 'mana_shard') < cost.shards) return 'no_shard';
  if (countItem(s, 'abyss_shard') < cost.abyss) return 'no_abyss';
  s.gold -= cost.gold;
  if (cost.shards) removeItem(s, 'mana_shard', cost.shards);
  if (cost.abyss) removeItem(s, 'abyss_shard', cost.abyss);
  if (fw || rnd() < upgradeChanceOf(it, bonus)) { it.upg++; delete it.fl; return 'ok'; }   // (fusion luck: not for awakening)
  it.fl = (it.fl ?? 0) + 1;   // (the next try at this + is easier)
  return 'fail';
}

export function sellPrice(it: InvItem): number {
  const d = itemDef(it.id);
  // NPCs pay little (director: no inflation) — good items are worth more on the player market
  return Math.max(1, Math.floor(d.price * 0.06 * (1 + it.upg * 0.15) * (1 + d.rarity * 0.8)));
}

/** Character level needed to equip an item (by base tier). */
/** no level requirement on gear any more (anyone can wear anything); kept for old callers */
export function reqLevel(_id: string): number { return 1; }

/** Break gear into upgrade materials. */
export function dismantle(s: GameState, uid: number): { shards: number; cores: number } | null {
  const it = s.inventory.find(i => i.uid === uid);
  if (!it || !isGear(itemDef(it.id)) || isEquipped(s, uid)) return null;
  const { shards, cores } = dismantleYield(itemDef(it.id).rarity, it.upg);
  removeUid(s, uid, 1);
  addItem(s, 'mana_shard', shards);
  if (cores) addItem(s, 'ancient_core', cores);
  return { shards, cores };
}

/** 👑 (VIP) what "dismantle the bag by my settings" would take: unequipped, not upgraded gear whose rarity is set to dismantle
 *  (set pieces only when "set pieces too" is on; SL never) — director 29 Nov: players woke to a bag full of SR they never ticked */
export function disBagList(s: GameState, now = Date.now()) {
  if (!vipActive(s, now)) return [];
  const o = lootOpt(s);
  return s.inventory.filter(it => { const d = itemDef(it.id); return isGear(d) && !isEquipped(s, it.uid) && !(it.upg ?? 0) && (!it.set || o.disSet) && disMatch(o.dis, it.rar ?? d.rarity); });
}
/** 🛡 (Prx 29 Nov, again: "set to dismantle White/Green/Blue and sets — a Green set staff stayed") the server's safety net:
 *  gear that came into the bag DURING an action (uid >= fromUid) and matches the VIP dismantle setting is dismantled right
 *  there, whatever path brought it. The caller skips actions where the player chose the item (market buy, mail, trade, chest…). */
export const DIS_NET_SKIP = new Set(['lootSet', 'marketBuy', 'marketCancel', 'mailClaim', 'stashTake', 'trophyTake', 'charSwitch', 'charGive', 'charCreate', 'equip', 'unequip', 'openPick', 'craft', 'adminForm', 'dev', 'devTest', 'cbtClaim', 'starTrade', 'guildShop', 'useItem', 'skinWear', 'classTicket', 'upgMove', 'wpnConvert']);
export function disNet(s: GameState, fromUid: number, now = Date.now()) {
  let n = 0, shards = 0, cores = 0;
  for (const it of disBagList(s, now)) { if ((it.uid ?? 0) < fromUid) continue; const r = dismantle(s, it.uid); if (r) { n++; shards += r.shards; cores += r.cores; } }
  return { n, shards, cores };
}
/** 👑 (VIP, director 13 Dec) what "sell the bag by my settings" would take: like disBagList, for rarities set to 💰 sell */
export function sellBagList(s: GameState, now = Date.now()) {
  if (!vipActive(s, now)) return [];
  const o = lootOpt(s);
  return s.inventory.filter(it => { const d = itemDef(it.id); return isGear(d) && !isEquipped(s, it.uid) && !(it.upg ?? 0) && (!it.set || o.disSet) && sellMatch(o.sell, it.rar ?? d.rarity); });
}
/** sell all of sellBagList (from uid `fromUid` on: the safety net for gear that came in during an action) */
export function sellBag(s: GameState, now = Date.now(), fromUid = 0) {
  let n = 0, gold = 0;
  for (const it of sellBagList(s, now)) { if ((it.uid ?? 0) < fromUid) continue; const g = sellUid(s, it.uid, it.qty); if (g) { n++; gold += g; } }
  return { n, gold };
}
/** dismantle all of disBagList at once (server-checked) */
export function disBag(s: GameState, now = Date.now()) {
  let n = 0, shards = 0, cores = 0;
  for (const it of disBagList(s, now)) { const r = dismantle(s, it.uid); if (r) { n++; shards += r.shards; cores += r.cores; } }
  return { n, shards, cores };
}

/** Sell `qty` of a stack to an NPC. Equipped items cannot be sold. Returns the gold received (0 = nothing sold). */
export function sellUid(s: GameState, uid: number, qty = 1): number {
  const it = s.inventory.find(i => i.uid === uid);
  if (!it || isEquipped(s, uid)) return 0;
  const q = Math.floor(Number(qty)), n = Math.max(1, Math.min(Number.isFinite(q) ? q : 1, it.qty));   // (🛡 a junk number from a hacked game = 1)
  const gold = sellPrice(it) * n;
  removeUid(s, uid, n); s.gold += gold;
  return gold;
}
/** Sell every unequipped gear piece at or below `maxRar`. Returns { count, gold }. */
export function sellJunk(s: GameState, maxRar: number) {
  let count = 0, gold = 0;
  for (const it of [...s.inventory]) {
    const d = itemDef(it.id);
    if (!isGearType(d.type) || isEquipped(s, it.uid) || d.rarity > maxRar) continue;
    gold += sellUid(s, it.uid, it.qty); count++;
  }
  return { count, gold };
}
