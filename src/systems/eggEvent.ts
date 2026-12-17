// 🥚 The egg event (director 7 Dec — a player's idea, Hizeds: "farm eggs from every monster, trade them for things" + "a melt
// for L / SL"): 5 days. Every monster may drop eggs (bosses more); spare Legend / SL pieces melt into eggs at the village
// elder; the eggs buy an SSL (inside the server's weekly SSL total), SL pieces, the egg aura, EXP tonics and gold.
// The server decides everything: the drops (src/server/handlers.ts kill / wbKill), the melt and the shop (server/worker.ts
// eggDo). The drop odds are never shown to players.
import type { GameState, InvItem } from '../core/state';
import { itemDef, isGearType, GEAR_SLOTS } from '../data/items';
import { DROP_SETS } from '../data/sets';
import { isEquipped, addItem } from './inventory';
import { pickBase, makeGear, rarOf } from './loot';
import { GOD_IDS } from './divine';
import { grantFAura, fauraUntil } from './fashionAura';
import { dayKey } from './daily';

/** the event's window: 5 days from EGG_START (Bangkok time in the comment); the back office can stop it early (kv 'egg_off') */
export const EGG_START = Date.UTC(2026, 11, 7, 15, 0), EGG_DAYS = 5, EGG_END = EGG_START + EGG_DAYS * 864e5;   // (the day it went up: 7 Dec 22:00 Bangkok → 12 Dec 22:00)
export const EGG_ID = EGG_START;
/** set by the server from the back office's switch (server/worker.ts eggState) */
export const EGG_SW = { off: false };
export const eggOpen = (now = Date.now()) => now >= EGG_START && now < EGG_END && !EGG_SW.off;

// ── drops (server only) ─────────────────────────────────────────────────────────────────────────────────────────────
/** 🌈 SSL from the egg shop for the WHOLE server, the whole event (director 7 Dec: "2 are enough") — first come, first served;
 *  each one is still counted in the server's weekly SSL total (divine.ts) */
export const EGG_SSL_MAX = 2;
/** a common monster: this chance of 1 egg; a golden (elite) one: EGG_ELITE eggs; a map boss: EGG_BOSS */
export const EGG_KILL = 0.05, EGG_ELITE = 2, EGG_BOSS = 6;
/** a roaming / divine boss: the one who strikes it down, a helper with a real share */
export const EGG_WB_KILLER = 40, EGG_WB_HELP = 12;
/** eggs from monsters a day, at most (bots and all-day farmers alike) — melting has no such cap */
export const EGG_DAY_CAP = 1e9;   // (director 8 Dec: "no limit — whoever farms more gets more"; was 4000)

export interface EggMe { ev: number; n: number; got: number; melted: number; day: string; dayDrop: number; buys: Record<string, number>; ever: Record<string, number> }
/** this hero's event state (a new event: a fresh one) */
export function eggMe(s: GameState, now = Date.now()): EggMe {
  const v = s as GameState & { eggEv?: EggMe }, day = dayKey(now);
  if (!v.eggEv || v.eggEv.ev !== EGG_ID) v.eggEv = { ev: EGG_ID, n: 0, got: 0, melted: 0, day, dayDrop: 0, buys: {}, ever: {} };
  if (v.eggEv.day !== day) { v.eggEv.day = day; v.eggEv.dayDrop = 0; v.eggEv.buys = {}; }
  return v.eggEv;
}
/** (server) a kill: eggs for this hero (0 = none) — `w` = how many it would be before the day's cap */
export function eggDrop(s: GameState, want: number, now = Date.now()): number {
  if (!eggOpen(now) || want <= 0) return 0;
  const me = eggMe(s, now), n = Math.max(0, Math.min(Math.floor(want), EGG_DAY_CAP - me.dayDrop));
  if (!n) return 0;
  me.n += n; me.got += n; me.dayDrop += n; return n;
}
/** how many eggs a common kill is worth (before the cap) */
export const eggKillWant = (rnd: () => number, boss: boolean, elite: boolean) => boss ? EGG_BOSS : elite ? EGG_ELITE : rnd() < EGG_KILL ? 1 : 0;
/** how many eggs a roaming boss is worth for this hero */
export const eggWbWant = (killer: boolean, share: number) => killer ? EGG_WB_KILLER : share >= 0.05 ? EGG_WB_HELP : 0;

// ── the melt (Legend / SL only: director 7 Dec "drain L / SL") ───────────────────────────────────────────────────────
/** eggs for one piece, by rarity (Legend / SL); +10% for every + on it */
export const EGG_MELT: Record<number, number> = { 4: 40, 5: 400 };
export type EggFail = 'item' | 'equipped' | 'rarity' | 'blessed' | 'none' | 'closed';
/** can this piece be melted: Legend or SL gear (set pieces too), not worn, not SSL / GOD, not blessed with god hearts */
export function eggMeltOk(s: GameState, uid: number): EggFail | null {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return 'item';
  const d = itemDef(it.id); if (!isGearType(d.type) || GOD_IDS.has(it.id)) return 'item';
  if (isEquipped(s, uid)) return 'equipped';
  if ((it.dv ?? 0) > 0) return 'blessed';
  return EGG_MELT[rarOf(it)] === undefined ? 'rarity' : null;
}
export const eggMeltOf = (it: InvItem) => Math.round(EGG_MELT[rarOf(it)] * (1 + 0.1 * (it.upg ?? 0)));
/** (server) melt these pieces: they are gone, the eggs are the hero's */
export function eggMelt(s: GameState, uidsIn: unknown, now = Date.now()) {
  if (!eggOpen(now)) return { refused: 'closed' as EggFail };
  const uids = Array.isArray(uidsIn) ? [...new Set(uidsIn.map(Number))].slice(0, 200) : [];
  if (!uids.length) return { refused: 'none' as EggFail };
  for (const u of uids) { const f = eggMeltOk(s, u); if (f) return { refused: f }; }
  const by: Record<number, number> = {}; let eggs = 0;
  for (const u of uids) { const it = s.inventory.find(i => i.uid === u)!, r = rarOf(it); eggs += eggMeltOf(it); by[r] = (by[r] ?? 0) + 1; }
  s.inventory = s.inventory.filter(i => !uids.includes(i.uid));
  const me = eggMe(s, now); me.n += eggs; me.melted += eggs;
  return { ok: true as const, eggs, n: uids.length, mine: me.n, by };
}

// ── the shop (director 7 Dec: Hizeds' list; gold 5 a day, not 10) ────────────────────────────────────────────────────
export const EGG_SHOP: { id: string; name: string; cost: number; day?: number; ever?: number; desc: string }[] = [
  { id: 'ssl', name: '🌈 SSL สุ่มชิ้น', cost: 10000, ever: 1, desc: 'ทั้งเซิร์ฟมีแค่ 2 ชิ้น ใครแลกก่อนได้ก่อน • สุ่มช่อง (อาจได้ชิ้นเซ็ต) ส่งเข้าจดหมาย' },
  { id: 'sl', name: '✦ SL สุ่มชิ้น สุ่มเซ็ต', cost: 5000, ever: 2, desc: 'ชิ้นเซ็ต SL ตามสายอาชีพ สุ่มช่อง สุ่มเซ็ต ส่งเข้าจดหมาย' },
  { id: 'aura', name: '⚡ ออร่าอัสนีทมิฬ', cost: 3000, ever: 1, desc: 'สายฟ้าดำม่วงช็อตรอบตัว ออร่าแฟชั่นถาวร (ไม่เพิ่มพลัง) • มีแค่ในงานนี้' },
  { id: 'tonic', name: '🧪 ยา EXP +30%', cost: 500, day: 5, desc: 'EXP +30% นาน 1 ชม.' },
  { id: 'gold', name: '💰 ทอง 30,000', cost: 100, day: 5, desc: 'ทองเข้ากระเป๋าทันที' },
];
export type EggBuyFail = 'item' | 'closed' | 'eggs' | 'day' | 'ever' | 'bag' | 'owned';
/** (server) what the shop would refuse before anything is taken ('ssl' also needs the server's weekly total: worker.ts) */
export function eggBuyCheck(s: GameState, id: string, now = Date.now()): EggBuyFail | null {
  const e = EGG_SHOP.find(x => x.id === id); if (!e) return 'item';
  if (!eggOpen(now)) return 'closed';
  const me = eggMe(s, now);
  if (me.n < e.cost) return 'eggs';
  if (e.day && (me.buys[id] ?? 0) >= e.day) return 'day';
  if (e.ever && (me.ever[id] ?? 0) >= e.ever) return 'ever';
  if (id === 'aura' && fauraUntil(s, 'darkbolt') === 0) return 'owned';
  return null;
}
/** (server) pay for one thing (after eggBuyCheck — and for 'ssl', after the server's weekly total said yes) */
export function eggPay(s: GameState, id: string, now = Date.now()) {
  const e = EGG_SHOP.find(x => x.id === id)!, me = eggMe(s, now);
  me.n -= e.cost; me.buys[id] = (me.buys[id] ?? 0) + 1; me.ever[id] = (me.ever[id] ?? 0) + 1;
  return me.n;
}
/** (server) the things that need no mail: the aura, tonics, gold — false = no room in the bag (nothing taken) */
export function eggGive(s: GameState, id: string): Record<string, unknown> | false {
  if (id === 'aura') { grantFAura(s, 'darkbolt'); (s as GameState & { fauraOn?: string }).fauraOn = 'darkbolt'; return { aura: 'darkbolt' }; }   // (worn at once: the prize shows)
  if (id === 'tonic') return addItem(s, 'tonic_exp_god', 1) ? { item: 'tonic_exp_god', qty: 1 } : false;
  if (id === 'gold') { s.gold += 30000; return { gold: 30000 }; }
  return false;
}
/** an SL set piece for this hero's class line: a random slot and a random set */
export function eggSlPiece(s: GameState, rnd: () => number) {
  const slot = GEAR_SLOTS[Math.floor(rnd() * GEAR_SLOTS.length) % GEAR_SLOTS.length], b = pickBase(rnd, 5, s.cls, slot), g = makeGear(rnd, b.id, 5);
  const set = DROP_SETS[Math.floor(rnd() * DROP_SETS.length) % DROP_SETS.length];
  return { base: b, loot: { id: b.id, qty: 1, rar: g.rar, aff: g.aff, set } };
}
