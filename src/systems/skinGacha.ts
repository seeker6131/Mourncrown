// 💎 The skin gacha (director 24 Nov: "a skin machine with a button to choose the class — players only roll their own line;
// the machine must never feel locked: do what big games do so nobody complains, and they can see the way to the prize").
// Like the big games: the chances are shown, a guarantee counter is shown ("SL in at most N rolls"), the chance climbs near
// the end (soft pity), every roll gives a 🎟 skin ticket and tickets buy a skin outright (spark), a duplicate turns into
// tickets, the counters are per class and never reset by a new Limited round, and the last rolls are listed. The server
// rolls and spends the diamonds; the game only shows. Skins are looks only (no power).
import type { GameState } from '../core/state';
import type { ClassId } from '../data/classes';
import { SKINS, SKIN_BY_ID, skinsOf, boxSkins, type SkinTier } from '../data/skins';
import { addItem } from './inventory';

export const SG_PRICE = 30, SG_PRICE10 = 270;
/** the price of n chests (10 at once: the 10% bundle) */
export const sgCost = (n: number) => (n === 10 ? SG_PRICE10 : SG_PRICE * n);
/** base chance per roll, the roll where the chance starts to climb, how much it climbs each roll after it, the sure roll */
export const SG_RATE: Record<SkinTier, { base: number; soft: number; step: number; hard: number }> = {
  sl: { base: 0.02, soft: 25, step: 0.06, hard: 40 },   // (26 Nov, director: easier, quietly — was 1.2% / 35 / 50: ~1 in 23 now, was 1 in 32)
  lt: { base: 0.008, soft: 70, step: 0.035, hard: 100 },   // (was 0.5% / 90 / 120: ~1 in 57 now, was 1 in 76)
};
/** 🎄 the Christmas box (director 2 Dec): only the Christmas skin of the chosen class, sure within 30 boxes */
export const SG_RATE_XMAS = { base: 0.02, soft: 15, step: 0.08, hard: 30 };
const xmasNow = () => SKIN_EV?.theme === 'xmas';
/** the rate this box uses for a tier now */
export const sgRate = (tier: SkinTier) => (tier === 'lt' && xmasNow() ? SG_RATE_XMAS : SG_RATE[tier]);
/** tickets: one a roll; a duplicate skin gives these instead; a skin bought outright costs these */
export const SG_TICKET_DUP: Record<SkinTier, number> = { sl: 20, lt: 40 };
export const SG_SPARK: Record<SkinTier, number> = { sl: 80, lt: 150 };
/** the small prizes of a roll without a skin (never shown as rates beyond "the rest") */
const FILL: { w: number; give: (s: SG) => SGPrize }[] = [   // (director 25 Nov: "other prizes too — but not too salty")
  { w: 22, give: s => { s.stars = (s.stars ?? 0) + 5; return { stars: 5 }; } },
  { w: 20, give: s => { addItem(s, 'mana_shard', 6); return { item: { id: 'mana_shard', qty: 6 } }; } },
  { w: 14, give: s => { addItem(s, 'hp_potion_l', 5); return { item: { id: 'hp_potion_l', qty: 5 } }; } },
  { w: 14, give: s => { s.gold += 5000; return { gold: 5000 }; } },
  { w: 10, give: s => { addItem(s, 'tonic_exp', 1); return { item: { id: 'tonic_exp', qty: 1 } }; } },
  { w: 8, give: s => { addItem(s, 'tonic_stamina', 2); return { item: { id: 'tonic_stamina', qty: 2 } }; } },
  { w: 6, give: s => { addItem(s, 'scroll_return', 3); return { item: { id: 'scroll_return', qty: 3 } }; } },
  { w: 4, give: s => { s.stars = (s.stars ?? 0) + 15; return { stars: 15 }; } },
  { w: 2, give: s => { addItem(s, 'secret_box', 1); return { item: { id: 'secret_box', qty: 1 } }; } },
];

/** 🎄 the Christmas box's other prizes (director 2 Dec: "gold 10k, good materials, a dungeon ticket") */
const FILL_XMAS: { w: number; give: (s: SG) => SGPrize }[] = [
  { w: 16, give: s => { s.gold += 10000; return { gold: 10000 }; } },
  { w: 14, give: s => { addItem(s, 'mana_shard', 10); return { item: { id: 'mana_shard', qty: 10 } }; } },
  { w: 10, give: s => { addItem(s, 'ancient_core', 2); return { item: { id: 'ancient_core', qty: 2 } }; } },
  { w: 12, give: s => { addItem(s, 'dng_ticket', 1); return { item: { id: 'dng_ticket', qty: 1 } }; } },
  { w: 12, give: s => { addItem(s, 'hp_potion_l', 5); return { item: { id: 'hp_potion_l', qty: 5 } }; } },
  { w: 10, give: s => { addItem(s, 'mp_potion_l', 5); return { item: { id: 'mp_potion_l', qty: 5 } }; } },
  { w: 10, give: s => { addItem(s, 'tonic_exp', 2); return { item: { id: 'tonic_exp', qty: 2 } }; } },
  { w: 10, give: s => { s.stars = (s.stars ?? 0) + 10; return { stars: 10 }; } },
  { w: 6, give: s => { addItem(s, 'secret_box', 1); return { item: { id: 'secret_box', qty: 1 } }; } },
];
export interface SGPrize { skin?: string; tier?: SkinTier; dup?: number; stars?: number; gold?: number; item?: { id: string; qty: number } }
type Pity = Record<SkinTier, number>;
export interface SGState { pity: Partial<Record<ClassId, Pity>>; tickets: number; hist: { id: string; t: number; cls: ClassId }[]; /** the event these counters / tickets belong to */ ev?: string }
type SG = GameState & { diamonds?: number; stars?: number; skins?: string[]; skinOn?: Partial<Record<ClassId, string>>; sg?: SGState };

export const sgOf = (s: GameState): SGState => ((s as SG).sg ??= { pity: {}, tickets: 0, hist: [] });
/** 🎁 the skin chest event (director 25 Nov: "only a 7-day event — when it ends the menu, the chest and the tickets are all
 *  gone"): the back office starts it (server kv 'skin_ev'); a new event starts the counters and tickets from zero */
export interface SkinEv { id: string; from: number; to: number; /** 🎄 'xmas': the Christmas box (its own Limited skins, its own chest) */ theme?: string }
/** 🎄 (director 30 Nov) the Christmas box runs to the end of 25 Dec, Bangkok */
export const XMAS_END = Date.parse('2026-12-26T00:00:00+07:00');
export let SKIN_EV: SkinEv | null = null;
export function setSkinEv(z: SkinEv | null) { SKIN_EV = z; }
export const skinEvOn = (z: SkinEv | null | undefined, now: number) => !!z && !!z.id && now >= z.from && now < z.to;
export const SG_EVENT_DAYS = 7;
/** the first event (director 25 Nov: "deploy so players can roll"): on by itself from this moment for 7 days, unless the back
 *  office started another one or stopped it (kv 'skin_ev' = 'off') */
/** 🎄 (director 2 Dec: "put the Christmas box in the game — until 25 Dec") on by itself when the back office has set nothing */
export const SKIN_EV_XMAS: SkinEv = { id: 'x1202', from: Date.parse('2026-12-02T12:00:00+07:00'), to: XMAS_END, theme: 'xmas' };
export const SKIN_EV_FIRST: SkinEv = { id: 'e1', from: Date.parse('2026-11-25T06:45:00+07:00'), to: Date.parse('2026-12-02T07:00:00+07:00') };
/** the counters / tickets of this event (an older event's are dropped) */
export function sgSync(s: GameState, evId: string) { const g = sgOf(s); if (g.ev !== evId) { g.ev = evId; g.pity = {}; g.tickets = 0; } return g; }
const pityOf = (s: GameState, cls: ClassId): Pity => (sgOf(s).pity[cls] ??= { sl: 0, lt: 0 });
export const ownsSkin = (s: GameState, id: string) => !!(s as SG).skins?.includes(id);
/** the chance of this roll for a tier, after `n` rolls without it (what the window shows as "now") */
export function sgChance(tier: SkinTier, n: number) {
  const r = sgRate(tier); if (n + 1 >= r.hard) return 1;
  return Math.min(1, r.base + Math.max(0, n + 1 - r.soft) * r.step);
}
/** what the window shows: per class, rolls until each guarantee, the chances now, the tickets */
export function sgView(s: GameState, cls: ClassId) {
  const p = pityOf(s, cls), g = sgOf(s);
  return { tickets: g.tickets, sl: { left: Math.max(1, sgRate('sl').hard - p.sl), now: sgChance('sl', p.sl) }, lt: { left: Math.max(1, sgRate('lt').hard - Math.min(p.lt, sgRate('lt').hard - 1)), now: sgChance('lt', p.lt) }, hist: g.hist.slice(-50).reverse(), owned: (s as SG).skins ?? [] };
}
function giveSkin(s: GameState, cls: ClassId, tier: SkinTier): SGPrize {
  const def = boxSkins(cls, SKIN_EV?.theme).find(k => k.tier === tier); if (!def) return {};
  const g = sgOf(s); g.hist.push({ id: def.id, t: Date.now(), cls }); if (g.hist.length > 60) g.hist.splice(0, g.hist.length - 60);
  if (ownsSkin(s, def.id)) { g.tickets += SG_TICKET_DUP[tier]; return { skin: def.id, tier, dup: SG_TICKET_DUP[tier] }; }
  ((s as SG).skins ??= []).push(def.id); return { skin: def.id, tier };
}
/** (server) roll 1 or 10 times for a class */
export function sgRoll(s: GameState, cls: ClassId, n: number, rnd: () => number): 'n' | 'cls' | 'diamonds' | { prizes: SGPrize[]; cost: number; tickets: number } {
  if (!Number.isInteger(n) || n < 1 || n > 10) return 'n';   // (1-10 chests at a time — director 25 Nov)
  if (!boxSkins(cls, SKIN_EV?.theme).length) return 'cls';   // (🗡 10 Dec audit: a class with no skin in the box — the assassin's only skin is its free gift — is refused BEFORE any diamond is taken)
  const p = s as SG, cost = sgCost(n);
  if ((p.diamonds ?? 0) < cost) return 'diamonds';
  p.diamonds = (p.diamonds ?? 0) - cost;
  const pity = pityOf(s, cls), g = sgOf(s), prizes: SGPrize[] = [];
  for (let i = 0; i < n; i++) {
    g.tickets += 1;
    const r = rnd(), lt = sgChance('lt', pity.lt), sl = sgChance('sl', pity.sl);
    if (r < lt) { pity.lt = 0; prizes.push(giveSkin(s, cls, 'lt')); continue; }   // (the Limited first: its counter never waits on the SL)
    pity.lt++;
    if (!xmasNow()) { if (r < lt + sl * (1 - lt) || sl >= 1) { pity.sl = 0; prizes.push(giveSkin(s, cls, 'sl')); continue; } pity.sl++; }   // (🎄 no SL in the Christmas box)
    const F = xmasNow() ? FILL_XMAS : FILL; let x = rnd() * F.reduce((a, f) => a + f.w, 0); const f = F.find(q => (x -= q.w) < 0) ?? F[0]; prizes.push(f.give(p));
  }
  return { prizes, cost, tickets: g.tickets };
}
/** (server) buy a skin outright with tickets */
export function sgSpark(s: GameState, id: string): 'skin' | 'owned' | 'tickets' | { ok: true; skin: string } {
  const def = SKIN_BY_ID[id]; if (!def) return 'skin';
  if (def.ev && def.ev !== SKIN_EV?.theme) return 'skin';   // (🎄 an event skin: only while its event runs)
  if (ownsSkin(s, id)) return 'owned';
  const g = sgOf(s), cost = SG_SPARK[def.tier]; if (g.tickets < cost) return 'tickets';
  g.tickets -= cost; ((s as SG).skins ??= []).push(id); g.hist.push({ id, t: Date.now(), cls: def.cls });
  return { ok: true, skin: id };
}
/** wear an owned skin for its class, or none (null) */
export function skinWear(s: GameState, cls: ClassId, id: string | null): 'skin' | 'owned' | true {
  const on = ((s as SG).skinOn ??= {});
  if (!id) { delete on[cls]; return true; }
  const def = SKIN_BY_ID[id]; if (!def || def.cls !== cls) return 'skin';
  if (!ownsSkin(s, id)) return 'owned';
  on[cls] = id; return true;
}
/** the skin this hero shows now (its class's worn one, if still owned) */
export function skinOn(s: GameState): string | null {
  const id = (s as SG).skinOn?.[s.cls]; return id && ownsSkin(s, id) && SKIN_BY_ID[id]?.cls === s.cls ? id : null;
}
export const ALL_SKINS = SKINS.map(k => k.id);
/** 🧪 (director 25 Nov: "a test room for every skin's moves and effects") the admin's try-on: shown on this device only, any skin,
 *  not owned, not saved; the room never shows it to others (server/worker.ts checks the worn skin) */
let tryId: string | null = null;
export const skinTry = (id: string | null) => { tryId = id && SKIN_BY_ID[id] ? id : null; };
export const skinTrying = () => tryId;
/** the skin this device shows on its own hero: the try-on of its class, else the worn one */
export const skinShown = (s: GameState): string | null => (tryId && SKIN_BY_ID[tryId]?.cls === s.cls ? tryId : skinOn(s));
/** 💎 the gacha is open to players (false: the admin only — the director tests first) */
export const SKIN_OPEN = false;
