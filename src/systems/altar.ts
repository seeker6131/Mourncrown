// 🔥 The altar of the gods (director 3 Dec): a 3-day event at the village elder. Players offer spare gear (Rare → SL) for
// offering points; the whole server's points fill one bar whose steps turn on an EXP bonus for everyone; the points buy EXP
// scrolls, a god tonic, a set box and potions at the elder's shop; the top offerers get a title. No diamonds anywhere.
// The server decides everything (server/worker.ts altar*): the points, the bar (D1 kv), the shop.
import type { GameState } from '../core/state';
import { itemDef, isGearType, GEAR_SLOTS } from '../data/items';
import { SETS, DROP_SETS } from '../data/sets';
import { isEquipped, addItem } from './inventory';
import { pickBase, makeGear } from './loot';
import { gainExp, expToNext } from './stats';
import { dayKey } from './daily';

/** the event's window (Bangkok 3 Dec 18:00 → 6 Dec 18:00); the back office can stop it early (kv 'altar_off') */
export const ALTAR_START = Date.UTC(2026, 11, 3, 11, 0), ALTAR_END = ALTAR_START + 3 * 864e5;
export const ALTAR_ID = ALTAR_START;
export const altarOpen = (now = Date.now()) => now >= ALTAR_START && now < ALTAR_END;
/** points for one piece, by rarity (Rare / Super Rare / Legend / SL); +10% for every + on it */
export const ALTAR_PTS: Record<number, number> = { 2: 1, 3: 5, 4: 30, 5: 200 };
/** the whole server's bar: points → EXP bonus for everyone, for so long (from when the step is reached) */
export const ALTAR_STEPS = [{ at: 8000, pct: 10, hrs: 12 }, { at: 20000, pct: 20, hrs: 12 }, { at: 35000, pct: 30, hrs: 24 }];
/** the bonus in force: the highest step whose time is still running (`when[i]` = when step i was reached) */
export function altarExp(when: (number | undefined)[], now = Date.now()) {
  let pct = 0, until = 0;
  ALTAR_STEPS.forEach((st, i) => { const t = when[i]; if (t && now < t + st.hrs * 3600000 && st.pct >= pct) { pct = st.pct; until = t + st.hrs * 3600000; } });
  return { pct, until };
}

export type AltarFail = 'item' | 'equipped' | 'set' | 'rarity' | 'none' | 'closed';
/** can this piece be offered: gear of Rare → SL, not worn, not a set piece */
export function altarOk(s: GameState, uid: number): AltarFail | null {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return 'item';
  const d = itemDef(it.id); if (!isGearType(d.type)) return 'item';
  if (isEquipped(s, uid)) return 'equipped';
  if (it.set) return 'set';
  return ALTAR_PTS[d.rarity] === undefined ? 'rarity' : null;
}
export const altarPtsOf = (s: GameState, uid: number) => { const it = s.inventory.find(i => i.uid === uid)!; return Math.round(ALTAR_PTS[itemDef(it.id).rarity] * (1 + 0.1 * (it.upg ?? 0))); };

export interface AltarMe { ev: number; pts: number; given: number; day: string; buys: Record<string, number>; ever: Record<string, number>; box?: boolean; /** the Top 10 title checked (once, after the event) */ tt?: boolean }
/** this hero's event state (a new event: a fresh one) */
export function altarMe(s: GameState, now = Date.now()): AltarMe {
  const v = s as GameState & { altar?: AltarMe }, day = dayKey(now);
  if (!v.altar || v.altar.ev !== ALTAR_ID) v.altar = { ev: ALTAR_ID, pts: 0, given: 0, day, buys: {}, ever: {} };
  if (v.altar.day !== day) { v.altar.day = day; v.altar.buys = {}; }
  return v.altar;
}

/** (server) offer these pieces: they are gone, the points are the hero's (and the server's bar's) */
export function altarOffer(s: GameState, uidsIn: unknown, now = Date.now()) {
  if (!altarOpen(now)) return { refused: 'closed' as AltarFail };
  const uids = Array.isArray(uidsIn) ? [...new Set(uidsIn.map(Number))].slice(0, 200) : [];
  if (!uids.length) return { refused: 'none' as AltarFail };
  for (const u of uids) { const f = altarOk(s, u); if (f) return { refused: f }; }
  const pts = uids.reduce((a, u) => a + altarPtsOf(s, u), 0);
  const by: Record<number, number> = {}; for (const u of uids) { const r = itemDef(s.inventory.find(i => i.uid === u)!.id).rarity; by[r] = (by[r] ?? 0) + 1; }   // (back office only: pieces by rarity)
  s.inventory = s.inventory.filter(i => !uids.includes(i.uid));
  const me = altarMe(s, now); me.pts += pts; me.given += pts;
  return { ok: true as const, pts, n: uids.length, mine: me.pts, given: me.given, by };
}

/** the elder's shop: cost in points, a daily limit, a whole-event limit */
export const ALTAR_SHOP: { id: string; name: string; cost: number; day?: number; ever?: number; desc: string }[] = [
  { id: 'scroll', name: '📜 คัมภีร์ปัญญาเทพ', cost: 60, day: 5, desc: 'EXP ทันที 12% ของหลอดเลเวล' },
  { id: 'tonic', name: '🧪 ยาปัญญาเทพ', cost: 30, desc: 'EXP +30% นาน 1 ชม.' },
  { id: 'setbox', name: '⚜ กล่องเซ็ต Legend', cost: 450, ever: 3, desc: 'เลือกเซ็ตได้ ช่องสุ่ม' },
  { id: 'stamina', name: '⚡ ยาฟื้นแรง', cost: 10, day: 3, desc: 'แรงเก็บของเต็ม' },
  { id: 'shard', name: '💠 ผลึกมานา x10', cost: 5, desc: 'ใช้ตีบวก' },
  { id: 'god', name: '⚗ ยาสุดยอดมงกุฎกลวง', cost: 40, day: 2, desc: 'ทุกค่าพลัง +40%' },
];
export const SCROLL_PCT = 12;
/** 🏆 the Top 10 offerers' title (given by the server once the event is over) */
export const ALTAR_TITLE = 'altar1', ALTAR_TOP_N = 10;
/** (server) buy one thing from the elder's shop */
export function altarBuy(s: GameState, id: string, setIn: unknown, rnd: () => number, now = Date.now()) {
  const e = ALTAR_SHOP.find(x => x.id === id); if (!e) return { refused: 'item' };
  if (!altarOpen(now)) return { refused: 'closed' };
  const me = altarMe(s, now);
  if (me.pts < e.cost) return { refused: 'pts' };
  if (e.day && (me.buys[id] ?? 0) >= e.day) return { refused: 'day' };
  if (e.ever && (me.ever[id] ?? 0) >= e.ever) return { refused: 'ever' };
  let got: Record<string, unknown> = {};
  if (id === 'scroll') { const exp = Math.round(expToNext(s.level) * SCROLL_PCT / 100), lv = gainExp(s, exp); got = { exp, levels: lv }; }
  else if (id === 'setbox') {
    const set = String(setIn ?? ''); if (!SETS[set] || !DROP_SETS.includes(set)) return { refused: 'set' };
    const slot = GEAR_SLOTS[Math.floor(rnd() * GEAR_SLOTS.length)], b = pickBase(rnd, 4, s.cls, slot);
    if (!addItem(s, b.id, 1, 0, { ...makeGear(rnd, b.id, 4), set })) return { refused: 'bag' };
    got = { item: b.id, set, uid: s.inventory[s.inventory.length - 1].uid };
  } else {
    const [item, qty] = ({ tonic: ['tonic_exp_god', 1], stamina: ['tonic_stamina', 1], shard: ['mana_shard', 10], god: ['elix_god', 1] } as Record<string, [string, number]>)[id];
    if (!addItem(s, item, qty)) return { refused: 'bag' };
    got = { item, qty };
  }
  me.pts -= e.cost; me.buys[id] = (me.buys[id] ?? 0) + 1; me.ever[id] = (me.ever[id] ?? 0) + 1;
  return { ok: true as const, id, ...got, mine: me.pts };
}
