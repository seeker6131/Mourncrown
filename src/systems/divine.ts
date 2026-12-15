// 🌑 Divine content (director 3 Dec 2026 — docs/DIVINE.md is the design): divine power (พลังเทพ), what it does to damage in
// the three divine maps and the sky dungeon, the monsters' numbers there, their drops, and the divine forge's recipes.
// Pure rules: the client shows them, the server runs them again (kills, drops, crafting) — nothing here is trusted from a client.
import type { GameState, InvItem } from '../core/state';
import { itemDef, awakeK } from '../data/items';
import { activeTier, equippedItems } from './stats';
import { paraView } from './paragon';
import { weekId } from './weekCount';
import { countItem, removeItem, removeUid, isEquipped } from './inventory';
import { makeGear } from './loot';
import { ITEMS } from '../data/items';
import { GEAR_SLOTS } from '../data/items';
import { titlesOf } from '../data/achievements';
import { itemDv, slotStage, setSlotStage, DV_MAX } from './dvSlots';
import type { EquipSlot } from '../data/items';
import { addMail } from './mail';
import { upgradeCost, upgradeChance } from '../data/items';

// ── divine power ─────────────────────────────────────────────────────────────────────────────────────────────
export const DP_GOD = 50, DP_STAR = 1, DP_SET2 = 10, DP_SET3 = 25, DP_BLESS_UPG = 2;
/** (director 3 Dec: "every level may enter, Lv90+ fights well") divine power from the level itself: Lv90 30 … Lv100 50 */
export const DP_LV0 = 90, dpOfLevel = (lv: number) => lv >= DP_LV0 ? 30 + 2 * (Math.min(100, lv) - DP_LV0) : 0;
/** the god form = the fifth form (tier 4) worn right now */
export const isGodForm = (s: GameState) => activeTier(s) >= 4;
const rarOfIt = (it: InvItem) => it.rar ?? itemDef(it.id).rarity;
// ── ✦ the divine awakening (director 3 Dec): the old SL / Legend pieces (set or not) stay worn at Lv100; the only way to make
//  them stronger is to awaken them — unlocked at Lv100, 5 stages, +10% of the piece's numbers each (on top of its upgrades),
//  paid with the divine maps' feathers and gold that climbs fast (a high level earns a lot of gold: here it goes)
export const AWAKE_LV = 100, AWAKE_MAX = 5, AWAKE_PCT = 10;   // (director 3 Dec: "it must be worth the SL it burns" — full = +50%, a GOD piece's ×1.5)
/** (director 3 Dec: "resources must stay needed") stages 3–5 also take stone 🪨 from the village's store */
export const AWAKE_COST: { mat_feather: number; mat_skylight: number; mat_godheart: number; gold: number; stone: number }[] = [
  { mat_feather: 20, mat_skylight: 0, mat_godheart: 0, gold: 500_000, stone: 0 },
  { mat_feather: 40, mat_skylight: 0, mat_godheart: 0, gold: 1_000_000, stone: 0 },
  { mat_feather: 60, mat_skylight: 5, mat_godheart: 0, gold: 2_000_000, stone: 1500 },
  { mat_feather: 80, mat_skylight: 10, mat_godheart: 1, gold: 3_000_000, stone: 3000 },
  { mat_feather: 100, mat_skylight: 20, mat_godheart: 2, gold: 5_000_000, stone: 6000 },
];
/** (director 3 Dec: "drops must have a sink — SL must never flood the market") each stage also burns pieces of the same
 *  rarity and slot: 1 / 1 / 2 / 2 / 3 (9 for a full awakening). Never a worn, awakened, set or GOD piece. */
export const AWAKE_FODDER = [1, 1, 2, 2, 3];
/** (4 Dec: the awakening moved to the character's slots) the pieces a slot's next stage burns: Legend or SL pieces of that
 *  slot — the cheaper first (Legend, then the lowest upgrade). Never a worn, GOD, SSL or old-awakened piece (set pieces: yes, after the plain ones — director 13 Dec). */
export function slotFodder(s: GameState, k: EquipSlot): InvItem[] {
  return s.inventory.filter(i => !isEquipped(s, i.uid) && !i.dv && !itemDef(i.id).god && itemDef(i.id).type === k && rarOfIt(i) >= 4 && rarOfIt(i) < 6)   // (🌈 an SSL is never burnt · director 13 Dec: set pieces may burn too — Prx)
    .sort((a, b) => rarOfIt(a) - rarOfIt(b) || (a.set ? 1 : 0) - (b.set ? 1 : 0) || a.upg - b.upg).slice(0, AWAKE_FODDER[slotStage(s, k)] ?? 0);
}
/** the stage of a piece (0 = not awakened) */
export const awakeOf = (it: InvItem) => Math.max(0, Math.min(AWAKE_MAX, Math.floor(it.dv ?? 0)));
/** what awakening multiplies the piece's numbers by */
export const awakeMult = (it: InvItem) => awakeK(it.dv);
/** a Legend / SL gear piece that can be awakened further (the GOD Set pieces are godly already: never) */
export const canBless = (it: InvItem) => rarOfIt(it) >= 4 && awakeOf(it) < AWAKE_MAX && !itemDef(it.id).god && ['weapon', 'armor', 'helmet', 'boots', 'accessory'].includes(itemDef(it.id).type);
/** divine power of one awakened piece: 6 per stage (Legend 4), +2 per upgrade above +10 */
export const blessDp = (it: InvItem, a = awakeOf(it)) => { return a && rarOfIt(it) >= 4 ? a * (rarOfIt(it) >= 5 ? 6 : 4) + DP_BLESS_UPG * Math.max(0, (it.upg ?? 0) - 10) : 0; };
/** ⚜ (director 4 Dec: "GOD upgraded past +10 gives divine power") a GOD Set piece: +2 per upgrade above +10 (+15 = +10; the 5 pieces full = +50) */
export const godUpDp = (it: InvItem) => itemDef(it.id).god ? DP_BLESS_UPG * Math.max(0, (it.upg ?? 0) - 10) : 0;
/** ⚜ (director 4 Dec: "a real system — any mix of pieces: GOD > SL set awakened > SL awakened > SL set > SL > Legend, all 5
 *  pieces, GOD +15 full kills in 2-3 s; nobody goes down; nothing below Lv100 changes") divine power PER PIECE worn, Lv100+:
 *  GOD 160, +20 a level up to +10, +40 a level +11..+15 (+15 = 560) · SL 10, +2 a level above +10, +10 if it is a set piece ·
 *  awakening 6 a stage (Legend 4; Legend pieces give nothing else) · all 5 pieces of one set: the gear's divine power ×1.5 */
/** 🌈 SSL (director 4 Dec): a piece 15, a set piece +15 more */
export const DPP_SSL = 15, DPP_SSL_SET = 15;
export const DPP_GOD = 160, DPP_GOD_UP = 20, DPP_GOD_UP2 = 40, DPP_SL = 10, DPP_SL_SET = 10, DPP_FULL = 1.5, DPP_LV = 100;
export function pieceDp(it: InvItem, dv = 0) {
  const d = itemDef(it.id), u = it.upg ?? 0;
  if (d.god) return DPP_GOD + DPP_GOD_UP * Math.min(10, u) + DPP_GOD_UP2 * Math.max(0, u - 10);
  if (rarOfIt(it) >= 6) return DPP_SSL + DP_BLESS_UPG * Math.max(0, u - 10) + (it.set && it.set !== 'divine' ? DPP_SSL_SET : 0);   // (🌈 SSL)
  if (rarOfIt(it) >= 5) return DPP_SL + DP_BLESS_UPG * Math.max(0, u - 10) + (it.set && it.set !== 'divine' ? DPP_SL_SET : 0);
  return dv > 0 && rarOfIt(it) >= 4 ? DP_BLESS_UPG * Math.max(0, u - 10) : 0;   // (Legend: only its +11..15 while its slot is awakened, as before)
}
/** ✦ (director 4 Dec, option "A": "the character itself has worth") every awakened slot stage gives 6 divine power on its own,
 *  whatever is worn there — even nothing; the +10% stats still need an L / SL piece in that slot */
export const DP_SLOT = 6;
export const slotDp = (s: GameState) => GEAR_SLOTS.reduce((a, k) => a + slotStage(s, k) * DP_SLOT, 0);
/** the 5 gear slots all of one set */
export const fullSet = (eq: InvItem[]) => eq.length >= GEAR_SLOTS.length && !!eq[0].set && eq.every(i => i.set === eq[0].set);
export interface DpParts { god: number; lv: number; stars: number; gear: number; full: number; total: number }
export function divineParts(s: GameState): DpParts {
  const eq = equippedItems(s), god = isGodForm(s);
  const stars = paraView(s).lv * DP_STAR, g = god ? DP_GOD : 0, lv = dpOfLevel(s.level);
  let gear: number, full = 0;
  if (s.level >= DPP_LV) { gear = eq.reduce((a, i) => a + pieceDp(i, itemDv(s, i)), 0) + slotDp(s); if (fullSet(eq)) full = Math.round(gear * (DPP_FULL - 1)); }
  else {   // (below Lv100: the old rules, untouched — the GOD set 2/3 pieces, awakening, GOD upgrades)
    const nSet = eq.filter(i => i.set === 'divine').length;
    gear = (nSet >= 3 ? DP_SET3 : nSet >= 2 ? DP_SET2 : 0) * (god ? 2 : 1) + eq.reduce((a, i) => a + blessDp(i, itemDv(s, i)) + godUpDp(i), 0);
  }
  return { god: g, lv, stars, gear, full, total: g + lv + stars + gear + full };
}
/** (director 4 Dec: "less EXP and feathers, balanced") the faster kills of high divine power pay less a kill on the divine
 *  maps: divine power up to ~350 pays in full; above it a kill pays (4.5 / damage K)^0.75 — GOD +15 farms ~2.5× its old rate an hour, not ×15 */
export const PAY_REF_K = 4.5, PAY_POW = 0.75;
/** (director 4 Dec: "damage as grand as the GOD days" — divK ×~3.5, see DIV_DIV) the kills come that much faster, so each one
 *  pays that much less: per HOUR a hero earns what he did before the change (old K / new K, ≤ 1) */
export function divSpeedK(dp: number, n: number) { const m = divMapOf(n); if (!m) return 1; return Math.min(1, divK(dp, m.req, OLD_DIV) / divK(dp, m.req)); }
export function divPayK(dp: number, n: number) { const m = divMapOf(n); if (!m) return 1; return Math.min(1, (PAY_REF_K / divK(dp, m.req, OLD_DIV)) ** PAY_POW) * divSpeedK(dp, n); }
export const divinePower = (s: GameState) => divineParts(s).total;

/** damage dealt in divine content: 1 + dp/DIV_DIV when the hero meets the requirement; far below it the hits fade to 5%
 *  (director 4 Dec, after the GOD pull-back: "keep the damage grand like the GOD days" — /100 → /25: the best SL hero ✦5 hits
 *  ×23 ≈ the old GOD +7 ×24.5; the sky stairs and the bosses' HP keep the old /100 — OLD_DIV) */
export const DIV_DIV = 25, OLD_DIV = 100;
export function divK(dp: number, req: number, div = DIV_DIV) {
  const base = 1 + Math.max(0, dp) / div;
  if (dp >= req || req <= 0) return base;
  return base * Math.max(0.05, (Math.max(0, dp) / req) ** 2);
}
/** damage taken: up to ×2 below the requirement */
export const takeK = (dp: number, req: number) => dp >= req || req <= 0 ? 1 : 1 + Math.min(1, (req - Math.max(0, dp)) / req);

// ── the three maps ───────────────────────────────────────────────────────────────────────────────────────────
export interface DivMap { n: number; req: number; lv: number; hp: number; atk: number; def: number; feather: number }
// (director 4 Dec: "swarmed, dead in a moment" — real Lv95+ heroes died in 2.5-5 s to 4 monsters on 530) attack −⅓, the boss ×1.8 → ×1.5
export const DIV_MAP: DivMap[] = [
  { n: 510, req: 40, lv: 115, hp: 160_000, atk: 3000, def: 104, feather: 0.04 },
  { n: 520, req: 120, lv: 125, hp: 320_000, atk: 4000, def: 113, feather: 0.06 },
  { n: 530, req: 200, lv: 135, hp: 650_000, atk: 5300, def: 122, feather: 0.08 },
  // 🌌 (director 10 Dec: "the three are too easy") the space station: the live top heroes have divine power ~290-460 — only the
  //  best few reach its need; HP ×2 and attack ×1.4 of 530; the most feathers
  { n: 540, req: 400, lv: 145, hp: 1_300_000, atk: 7400, def: 131, feather: 0.10 },
];
export const divMapOf = (n: number) => DIV_MAP.find(m => m.n === n);
/** a Lv100 hero's real damage per second (measured on the live game, mage/archer about 20-30k) — the bosses' HP is set from it
 *  (15 Dec: the class balance took the mage's Lv100 damage −19% (archer the same) — the reference follows: −10%, boss HP −10%) */
export const REF_DPS = 22_500;
export const ELITE_K = { hp: 3, atk: 1.5 };
/** a monster of a divine map (elite = the gold ones): HP / attack / defence the room spawns it with */
export function divMob(n: number, elite = false) {
  const m = divMapOf(n); if (!m) return null;
  return { hp: Math.round(m.hp * (elite ? ELITE_K.hp : 1)), atk: Math.round(m.atk * (elite ? ELITE_K.atk : 1)), def: m.def };
}
/** EXP and gold of a divine-map kill against a normal map of the same level (each kill takes ~5× longer) */
export const DIV_EXP_K = 4;
/** 🌑 (director 14 Dec, player Hizeds: "maps 2-4 clear half as many") HP doubles each map but the pay per kill barely grew —
 *  map 1 paid best per hour. EXP / gold / feathers per ordinary kill now grow with the map (a bit under its HP) */
export const DIV_PAY_UP: Record<number, number> = { 510: 1, 520: 1.8, 530: 3.2, 540: 5.5 };
export const divUp = (n: number) => DIV_PAY_UP[n] ?? 1;
/** the map boss: ONE fixed HP for each map (director 4 Dec: "the boss's HP must not jump with the heroes — fixed; the rewards
 *  follow the damage") — 150 s of heroes at the requirement × DIV_BOSS_K (= what 2 heroes got before) */
export const DIV_BOSS_EVERY = 15 * 60_000, DIV_SHIELD_AT = 0.5, DIV_ENRAGE_AT = 0.25, DIV_SHIELD_SECS = 15, DIV_SHIELD_FRAC = 0.1;
export const DIV_BOSS_K = 4.4;
export function divBoss(n: number, _heroes = 1) {   // (_heroes: no longer counts — kept for the old callers)
  const m = divMapOf(n); if (!m) return null;
  return { hp: Math.round(REF_DPS * divK(m.req, m.req, OLD_DIV) * 150 * DIV_BOSS_K), atk: Math.round(m.atk * 1.5), lv: m.lv };
}
/** the shield blast if the shield is not broken in time: 60% of a hero's max HP (no heal) */
export const SHIELD_BLAST = 0.6;
/** a share of the boss (damage done / its HP) that still earns a heart chance */
export const HEART_HELP_SHARE = 0.05, HEART_HELP_CHANCE = 0.25;
/** (director 4 Dec: "rewards and rates follow the damage") a divine boss pays by each hero's share of its HP, never by the last
 *  hit: ❤ heart chance = share × DIV_HEART_K (≤ 100%) · ⚜ GOD chance = GOD_DROP.boss × share · 🎁 boxes = 3 × share (the rest a
 *  chance) — a hero who did the whole boss alone gets what the one who struck it down got before */
export const DIV_PAY_MIN = 0.03, DIV_HEART_K = 1.5;

// ── the sky dungeon ──────────────────────────────────────────────────────────────────────────────────────────
export const SKY_TIERS = 20, SKY_RUNS = 3, SKY_LV = 90, SKY_ENRAGE_MS = 180_000, SKY_ENRAGE_K = 3, SKY_WAVES = 3, SKY_WAVE_MOBS = 6;
/** the highest tier a hero may enter: one more every 10 stars */
export const skyMaxTier = (stars: number) => Math.max(1, Math.min(SKY_TIERS, Math.floor(Math.max(0, stars) / 10) + 1));
export const skyReq = (t: number) => 10 * (Math.max(1, t) - 1);
export function skyMob(t: number) {
  const k = Math.max(1, Math.min(SKY_TIERS, Math.floor(t)));
  return { hp: Math.round(60_000 * 1.15 ** (k - 1)), atk: Math.round(3500 * 1.08 ** (k - 1)), def: 100 + k * 2, exp: 6000 + k * 600, gold: [200 + k * 20, 400 + k * 40] as [number, number] };
}
export function skyBoss(t: number) {
  const m = skyMob(t); return { ...m, hp: m.hp * 20, atk: Math.round(m.atk * 1.6), exp: m.exp * 40, gold: [m.gold[0] * 20, m.gold[1] * 20] as [number, number] };
}
/** (server) what a cleared tier gives; rnd from the server */
export function skyLoot(t: number, rnd: () => number): Record<string, number> {
  const k = Math.max(1, Math.min(SKY_TIERS, Math.floor(t))), out: Record<string, number> = { mat_skylight: 2 + Math.floor(k / 2) };
  if (k >= 10 && rnd() < 0.15 + 0.01 * (k - 10)) out.mat_godheart = 1;
  if (k >= 15 && rnd() < 0.2) out.mat_crown = 1;
  return out;
}

// ── the divine forge ─────────────────────────────────────────────────────────────────────────────────────────
export const FORGE_CROWN = { mat_crown: 10 };
export const CROWN_TITLE = 'skycrown';

// ── ⚜ the GOD Set (director 3 Dec): its own pieces, dropped — rarely — by the divine maps' monsters, elites and bosses
export const GOD_WEAPON: Record<string, string> = { sword: 'god_sword', mage: 'god_staff', archer: 'god_bow', cleric: 'god_hammer', assassin: 'god_dagger' };
export const GOD_PIECE: Record<string, string> = { armor: 'god_armor', helmet: 'god_helm', boots: 'god_boots', accessory: 'god_amulet' };
/** chance of a GOD piece per kill: a plain monster, an elite, the map boss (the one who strikes it down / a helper with 5%+) */
export const GOD_DROP = { mob: 0.00005, elite: 0.001, boss: 0.025 };   // (boss: × the hero's share of the damage — 4 Dec)   // (director 4 Dec: half — ~10 a week server-wide)
/** (director 4 Dec: "must not inflate") at most this many GOD pieces a character a week (Monday 00:00 Bangkok) */
export const GOD_WEEK_MAX = 1;
/** (director 4 Dec evening, Discord drama: "pull GOD back, nobody but me has GOD; GOD comes back as plain non-set items")
 *  no GOD piece drops anywhere until the new non-set GOD is made */
export const GOD_OFF = true;
export const GOD_IDS = new Set([...Object.values(GOD_WEAPON), ...Object.values(GOD_PIECE)]);
type Bag = Record<string, unknown>;
/** (director 4 Dec) take every GOD piece off this account wherever it sits — bag, worn, the other characters (alts), the
 *  house chest, letters — and unequip what was worn; returns what went ("god_armor+6"), for the back office (the director
 *  pays the gold back by hand) */
/** (director 4 Dec: "pay the gold back, from the real data") per GOD piece taken: a base for the piece + the gold its upgrades
 *  were expected to cost (each step's price ÷ its chance) */
export const GOD_PULL_BASE = 1_000_000;
export function godRefund(id: string, upg: number) {
  const d = ITEMS[id]; let g = GOD_PULL_BASE;
  if (d) for (let i = 0; i < upg; i++) g += upgradeCost(i, d).gold / Math.max(0.1, upgradeChance(i));
  return Math.round(g);
}
/** (a letter holds at most 10M gold / stone and 999 of an item — mail.ts cleanGift) a big refund goes in as many letters as it needs */
const CAP = 10_000_000, QCAP = 999;
function mailBig(s: GameState, m: { title: string; text: string; from: string; gold?: number; stone?: number; items?: { id: string; qty: number }[] }, now: number) {
  let gold = m.gold ?? 0, stone = m.stone ?? 0; const items = (m.items ?? []).map(i => ({ ...i }));
  const parts: { gold: number; stone: number; items: { id: string; qty: number }[] }[] = [];
  while (gold > 0 || stone > 0 || items.some(i => i.qty > 0)) {
    const g = Math.min(CAP, gold), st = Math.min(CAP, stone), it = items.filter(i => i.qty > 0).map(i => ({ id: i.id, qty: Math.min(QCAP, i.qty) }));
    gold -= g; stone -= st; for (const i of items) i.qty -= Math.min(QCAP, Math.max(0, i.qty));
    parts.push({ gold: g, stone: st, items: it });
  }
  parts.forEach((p, i) => addMail(s, { title: parts.length > 1 ? `${m.title} (${i + 1}/${parts.length})` : m.title, text: m.text, from: m.from, gold: p.gold, ...(p.stone ? { stone: p.stone } : {}), ...(p.items.length ? { items: p.items } : {}) } as never, now + i));
}
/** pull GOD back and send the gold for it in a letter (the server, on load) */
export function pullGodPay(s: GameState, now = Date.now()): { gone: string[]; gold: number } {
  const gone = pullGod(s); if (!gone.length) return { gone, gold: 0 };
  const gold = gone.reduce((a, g) => { const [id, u] = g.split('+'); return a + godRefund(id, Number(u) || 0); }, 0);
  mailBig(s, { title: 'ชดเชย GOD Set', text: `ดึง GOD Set คืน: ${gone.map(g => g.replace('god_', 'GOD ')).join(', ')} — ชดเชยทองตามชิ้นและค่าตีบวก`, gold, from: 'ทีมงาน' }, now);
  return { gone, gold };
}
export function pullGod(s: GameState): string[] {
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) {
      for (let i = v.length - 1; i >= 0; i--) {
        const o = v[i] as { id?: unknown; upg?: number } | null;
        if (o && typeof o === 'object' && typeof o.id === 'string' && GOD_IDS.has(o.id)) { out.push(`${o.id}+${o.upg ?? 0}`); v.splice(i, 1); }
        else walk(o);
      }
    } else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk((v as Bag)[k]);
  };
  walk(s);
  if (out.length) {
    const fix = (b: Bag | undefined) => {
      const eq = b?.equip as Record<string, number | null> | undefined, inv = b?.inventory as { uid: number }[] | undefined;
      if (eq && Array.isArray(inv)) for (const k of Object.keys(eq)) if (eq[k] != null && !inv.some(i => i.uid === eq[k])) eq[k] = null;
    };
    fix(s as unknown as Bag); for (const a of Object.values(((s as unknown as Bag).alts ?? {}) as Record<string, Bag>)) fix(a);
  }
  return out;
}
type GW = GameState & { godWk?: { w: number; n: number } };
export const godWeekLeft = (s: GameState, now = Date.now()) => { const g = (s as GW).godWk; return GOD_WEEK_MAX - (g && g.w === weekId(now) ? g.n : 0); };
/** (server) count a GOD piece given this week; false = this week's piece is already taken */
export function godWeekTake(s: GameState, now = Date.now()) { if (godWeekLeft(s, now) <= 0) return false; const w = weekId(now), g = (s as GW).godWk; (s as GW).godWk = { w, n: (g && g.w === w ? g.n : 0) + 1 }; return true; }
/** a GOD piece for this hero: one of the five slots at random, the weapon of the hero's own class line */
export function godPiece(s: GameState, rnd: () => number): string {
  const slot = GEAR_SLOTS[Math.floor(rnd() * GEAR_SLOTS.length) % GEAR_SLOTS.length];
  return slot === 'weapon' ? GOD_WEAPON[s.cls] ?? GOD_WEAPON[(['sword', 'mage', 'archer', 'cleric', 'assassin'] as const)[Math.floor(rnd() * 5) % 5]] : GOD_PIECE[slot];
}
/** the gear a GOD piece is handed out with */
export const godGear = (rnd: () => number, id: string) => ({ ...makeGear(rnd, ITEMS[id].id), set: 'divine' });

/** (server, 4 Dec) awaken one slot of the character a stage further (Lv100+): feathers, gold, stone and the pieces it burns */
export function forgeSlot(s: GameState, k: string): { ok: true; dv: number } | { refused: string } {
  if (!(GEAR_SLOTS as string[]).includes(k)) return { refused: 'slot' };
  const slot = k as EquipSlot, a = slotStage(s, slot);
  if (s.level < AWAKE_LV) return { refused: 'level' };
  if (a >= DV_MAX) return { refused: 'max' };
  const c = AWAKE_COST[a];
  if (countItem(s, 'mat_feather') < c.mat_feather || countItem(s, 'mat_skylight') < c.mat_skylight || countItem(s, 'mat_godheart') < c.mat_godheart) return { refused: 'mats' };
  if (s.gold < c.gold) return { refused: 'gold' };
  if ((s.res?.stone ?? 0) < c.stone) return { refused: 'stone' };
  const fod = slotFodder(s, slot); if (fod.length < AWAKE_FODDER[a]) return { refused: 'fodder' };
  for (const f of fod) removeUid(s, f.uid);
  for (const m of ['mat_feather', 'mat_skylight', 'mat_godheart'] as const) if (c[m]) removeItem(s, m, c[m]);
  s.gold -= c.gold; s.res.stone -= c.stone; setSlotStage(s, slot, a + 1);
  return { ok: true, dv: a + 1 };
}
/** what stages 1..n cost (feathers, crystals, hearts, gold, stone — not the burnt pieces) */
export function awakeSpent(n: number) {
  const o = { mat_feather: 0, mat_skylight: 0, mat_godheart: 0, gold: 0, stone: 0 };
  for (let i = 0; i < Math.min(n, AWAKE_COST.length); i++) for (const k of Object.keys(o) as (keyof typeof o)[]) o[k] += AWAKE_COST[i][k];
  return o;
}
/** (4 Dec, once per save — the server runs it on load; director, as told in the game: "stages reset to 0, paid back")
 *  every old per-item awakening (every character + the house chest) is removed and paid back — its feathers, crystals,
 *  hearts, gold and stone — in one letter; the character slots start at 0. Returns the stages refunded. */
export function dvToSlots(s: GameState, now = Date.now()): number {
  const back = { mat_feather: 0, mat_skylight: 0, mat_godheart: 0, gold: 0, stone: 0 }; let n = 0;
  const pay = (dv: number) => { const c = awakeSpent(dv); for (const k of Object.keys(back) as (keyof typeof back)[]) back[k] += c[k]; n += dv; };
  const one = (b: Bag) => {   // (director 4 Dec, told in the game: "every stage back to 0, paid back instead")
    for (const i of (b.inventory ?? []) as InvItem[]) if ((i.dv ?? 0) > 0) pay(awakeOf(i));
    for (const i of (b.inventory ?? []) as InvItem[]) delete i.dv;
  };
  if (!JSON.stringify(s).includes('"dv":')) return 0;
  one(s as unknown as Bag);
  for (const a of Object.values(((s as unknown as Bag).alts ?? {}) as Record<string, Bag>)) one(a);
  const stash = ((s as unknown as { home?: { stash?: InvItem[] } }).home?.stash ?? []);
  for (const i of stash) if ((i.dv ?? 0) > 0) { pay(awakeOf(i)); delete i.dv; }
  if (n) {
    const items = (['mat_feather', 'mat_skylight', 'mat_godheart'] as const).filter(k => back[k] > 0).map(k => ({ id: k, qty: back[k] }));
    mailBig(s, { title: 'คืนวัตถุดิบปลุกเทพ', text: 'ระบบทำขั้นย้ายไปอยู่ที่ช่องตัวละคร และรีเซ็ตเป็น 0 ทุกคน — ทอง หิน และวัตถุดิบที่ใช้ทำขั้นไป คืนให้ตามนี้ (ไม่รวมชิ้นที่เผาไป)', gold: back.gold, stone: back.stone, items, from: 'ระบบ' }, now);
  }
  return n;
}
/** (server) 10 crown shards → the title */
export function forgeCrown(s: GameState): { ok: true } | { refused: string } {
  const ts = titlesOf(s); if (ts.includes(CROWN_TITLE)) return { refused: 'owned' };
  if (countItem(s, 'mat_crown') < FORGE_CROWN.mat_crown) return { refused: 'mats' };
  removeItem(s, 'mat_crown', FORGE_CROWN.mat_crown); ts.push(CROWN_TITLE);
  return { ok: true };
}

// ── the sky dungeon's runs (kept on the character; the server counts them) ──────────────────────────────────
export const SKY_SECS = 300, SKY_MIN_MS = 40_000;
/** monsters a cleared tier must have seen die: the waves and the boss */
export const SKY_NEED = SKY_WAVES * SKY_WAVE_MOBS + 1;
export interface SkyRec { day: string; used: number; best: number; run?: { t: number; at: number } }
const dayOf = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10);   // (Thai day)
export function skyOf(s: GameState, now: number): SkyRec {
  const p = s as GameState & { sky?: SkyRec }; p.sky ??= { day: dayOf(now), used: 0, best: 0 };
  if (p.sky.day !== dayOf(now)) { p.sky.day = dayOf(now); p.sky.used = 0; }
  return p.sky;
}
/** (server) a cleared tier's gold */
export const skyGold = (t: number) => 20_000 + Math.max(1, Math.min(SKY_TIERS, t)) * 5_000;

// ── 🌈 SSL (director 4 Dec: "the rarest thing in the game — 2-3 pieces a week for the WHOLE server") ─────────────────────
// only from the divine maps' bosses, for a hero with a real share of the fight (DIV_PAY_MIN+): a small chance by the map ×
// the share; then the Player object asks D1 for one of the week's pieces (server/worker.ts sslGrant) — at most
// SSL_SERVER_WEEK for the whole server a week, spread over the week (sslAllowed), and one a character a week.
// The odds are never shown to players.
// (director 5 Dec, never announced: 5-7 pieces a week for the whole server, plain and set pieces mixed half and half)
// (director 9 Dec, never announced: "better SSL drops, even during events" — the odds ×2, the week's pieces open sooner,
//  the egg shop's SSL out of this count: server/worker.ts eggDo)
export const SSL_DROP: Record<number, number> = { 510: 0.005, 520: 0.008, 530: 0.011, 540: 0.015 };
export const SSL_SERVER_WEEK = 12, SSL_WEEK_MIN = 12,   // (director 9 Dec: 12 a week for the whole server, never announced)
  SSL_WEEK_MAX = 1, SSL_SET = 0.5;
/** this week's server total (12 since 9 Dec) */
export const sslWeekCap = (now = Date.now()) => SSL_WEEK_MIN + (weekId(now) * 7919) % (SSL_SERVER_WEEK - SSL_WEEK_MIN + 1);
/** pieces the whole server may have had so far this week (Monday 00:00 Bangkok): three days' worth at once, then a day's worth a day */
export const sslAllowed = (now = Date.now()) => { const d = (new Date(now + 7 * 3600_000).getUTCDay() + 6) % 7; return Math.min(sslWeekCap(now), Math.ceil(sslWeekCap(now) * (d + 3) / 7)); };   // (9 Dec: 3 days' worth on Monday, the rest by Friday)
type SS = GameState & { sslWk?: { w: number; n: number } };
export const sslWeekLeft = (s: GameState, now = Date.now()) => { const g = (s as SS).sslWk; return SSL_WEEK_MAX - (g && g.w === weekId(now) ? g.n : 0); };
/** (server) a divine boss fell with this hero's share: may an SSL come (D1 decides after — sslGrant)? */
export const sslWant = (s: GameState, n: number, share: number, rnd: () => number, now = Date.now()) => !!SSL_DROP[n] && sslWeekLeft(s, now) > 0 && rnd() < SSL_DROP[n] * Math.max(0, Math.min(1, share));
/** (director 11 Dec, never announced: "SSL may drop from common monsters") a tiny chance on any common monster kill —
 *  the same weekly caps (1 a hero, the server's week total shared with the divine bosses) decide after (server/worker.ts sslGrant) */
export const SSL_MOB = 1 / 1_500_000;
export const sslMobWant = (s: GameState, rnd: () => number, now = Date.now()) => sslWeekLeft(s, now) > 0 && rnd() < SSL_MOB;
/** (server) count this character's SSL for the week */
export function sslTake(s: GameState, now = Date.now()) { const w = weekId(now), g = (s as SS).sslWk; (s as SS).sslWk = { w, n: (g && g.w === w ? g.n : 0) + 1 }; }
