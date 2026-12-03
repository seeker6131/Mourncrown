// 🌑 Divine content (director 3 Dec 2026 — docs/DIVINE.md is the design): divine power (พลังเทพ), what it does to damage in
// the three divine maps and the sky dungeon, the monsters' numbers there, their drops, and the divine forge's recipes.
// Pure rules: the client shows them, the server runs them again (kills, drops, crafting) — nothing here is trusted from a client.
import type { GameState, InvItem } from '../core/state';
import { itemDef } from '../data/items';
import { activeTier, equippedItems } from './stats';
import { paraView } from './paragon';
import { countItem, removeItem, addItem } from './inventory';
import { invSize } from '../core/state';
import { makeGear } from './loot';
import { ITEMS } from '../data/items';
import { GEAR_SLOTS } from '../data/items';
import { titlesOf } from '../data/achievements';

// ── divine power ─────────────────────────────────────────────────────────────────────────────────────────────
export const DP_GOD = 50, DP_STAR = 1, DP_SET2 = 10, DP_SET3 = 25, DP_BLESS = 10, DP_BLESS_UPG = 2;
/** the god form = the fifth form (tier 4) worn right now */
export const isGodForm = (s: GameState) => activeTier(s) >= 4;
const rarOfIt = (it: InvItem) => it.rar ?? itemDef(it.id).rarity;
/** an SL piece the forge may bless */
export const canBless = (it: InvItem) => rarOfIt(it) >= 5 && !it.dv && !itemDef(it.id).god && ['weapon', 'armor', 'helmet', 'boots', 'accessory'].includes(itemDef(it.id).type);
/** what one blessed piece gives: 10, +2 per upgrade above +10 (the SL awakening +11…+15) */
export const blessDp = (it: InvItem) => it.dv && rarOfIt(it) >= 5 ? DP_BLESS + DP_BLESS_UPG * Math.max(0, (it.upg ?? 0) - 10) : 0;
export interface DpParts { god: number; stars: number; set: number; bless: number; total: number }
export function divineParts(s: GameState): DpParts {
  const eq = equippedItems(s), god = isGodForm(s);
  const nSet = eq.filter(i => i.set === 'divine').length;
  const set = (nSet >= 3 ? DP_SET3 : nSet >= 2 ? DP_SET2 : 0) * (god ? 2 : 1);
  const stars = paraView(s).lv * DP_STAR, bless = eq.reduce((a, i) => a + blessDp(i), 0), g = god ? DP_GOD : 0;
  return { god: g, stars, set, bless, total: g + stars + set + bless };
}
export const divinePower = (s: GameState) => divineParts(s).total;

/** damage dealt in divine content: 1 + dp/100 when the hero meets the requirement; far below it the hits fade to 5% */
export function divK(dp: number, req: number) {
  const base = 1 + Math.max(0, dp) / 100;
  if (dp >= req || req <= 0) return base;
  return base * Math.max(0.05, (Math.max(0, dp) / req) ** 2);
}
/** damage taken: up to ×2 below the requirement */
export const takeK = (dp: number, req: number) => dp >= req || req <= 0 ? 1 : 1 + Math.min(1, (req - Math.max(0, dp)) / req);

// ── the three maps ───────────────────────────────────────────────────────────────────────────────────────────
export interface DivMap { n: number; req: number; lv: number; hp: number; atk: number; def: number; feather: number }
export const DIV_MAP: DivMap[] = [
  { n: 510, req: 40, lv: 115, hp: 160_000, atk: 4500, def: 104, feather: 0.04 },
  { n: 520, req: 120, lv: 125, hp: 320_000, atk: 6000, def: 113, feather: 0.06 },
  { n: 530, req: 200, lv: 135, hp: 650_000, atk: 8000, def: 122, feather: 0.08 },
];
export const divMapOf = (n: number) => DIV_MAP.find(m => m.n === n);
/** a Lv100 hero's real damage per second (measured on the live game, mage/archer about 20-30k) — the bosses' HP is set from it */
export const REF_DPS = 25_000;
export const ELITE_K = { hp: 3, atk: 1.5 };
/** a monster of a divine map (elite = the gold ones): HP / attack / defence the room spawns it with */
export function divMob(n: number, elite = false) {
  const m = divMapOf(n); if (!m) return null;
  return { hp: Math.round(m.hp * (elite ? ELITE_K.hp : 1)), atk: Math.round(m.atk * (elite ? ELITE_K.atk : 1)), def: m.def };
}
/** EXP and gold of a divine-map kill against a normal map of the same level (each kill takes ~5× longer) */
export const DIV_EXP_K = 4;
/** the map boss: HP fixed when it appears (never grows mid-fight) — about 150 s of heroes at the requirement: 3 + 0.7 per hero in the room (≤ 8) */
export const DIV_BOSS_EVERY = 15 * 60_000, DIV_SHIELD_AT = 0.5, DIV_ENRAGE_AT = 0.25, DIV_SHIELD_SECS = 15, DIV_SHIELD_FRAC = 0.1;
export function divBoss(n: number, heroes: number) {
  const m = divMapOf(n); if (!m) return null;
  const h = Math.max(1, Math.min(8, Math.floor(heroes) || 1));
  return { hp: Math.round(REF_DPS * divK(m.req, m.req) * 150 * (3 + 0.7 * h)), atk: Math.round(m.atk * 1.8), lv: m.lv };
}
/** the shield blast if the shield is not broken in time: 60% of a hero's max HP (no heal) */
export const SHIELD_BLAST = 0.6;
/** a share of the boss (damage done / its HP) that still earns a heart chance */
export const HEART_HELP_SHARE = 0.05, HEART_HELP_CHANCE = 0.25;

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
export const FORGE_SET = { mat_feather: 100, mat_skylight: 30, gold: 1_000_000 };   // (⚜ a GOD piece is above SL: it costs like one)
export const FORGE_BLESS = { mat_godheart: 3, gold: 500_000 };
export const FORGE_CROWN = { mat_crown: 10 };
export const CROWN_TITLE = 'skycrown';

/** (server) forge one divine set piece of the chosen slot (Legend; a weapon of the hero's own class) */
/** ⚜ the GOD Set piece of each slot / class line */
export const GOD_WEAPON: Record<string, string> = { sword: 'god_sword', mage: 'god_staff', archer: 'god_bow', cleric: 'god_hammer' };
export const GOD_PIECE: Record<string, string> = { armor: 'god_armor', helmet: 'god_helm', boots: 'god_boots', accessory: 'god_amulet' };
export function forgeSet(s: GameState, slot: string, rnd: () => number): { ok: true; id: string } | { refused: string } {
  if (!(GEAR_SLOTS as readonly string[]).includes(slot)) return { refused: 'slot' };
  if (s.level < SKY_LV) return { refused: 'level' };
  if (countItem(s, 'mat_feather') < FORGE_SET.mat_feather || countItem(s, 'mat_skylight') < FORGE_SET.mat_skylight) return { refused: 'mats' };
  if (s.gold < FORGE_SET.gold) return { refused: 'gold' };
  if (s.inventory.length >= invSize(s)) return { refused: 'full' };
  // (⚜ director 3 Dec: GOD Set pieces have their own items and pictures — the class weapon, or the slot's piece)
  const gid = slot === 'weapon' ? GOD_WEAPON[s.cls] ?? 'god_sword' : GOD_PIECE[slot];
  const b = ITEMS[gid];
  removeItem(s, 'mat_feather', FORGE_SET.mat_feather); removeItem(s, 'mat_skylight', FORGE_SET.mat_skylight); s.gold -= FORGE_SET.gold;
  addItem(s, b.id, 1, 0, { ...makeGear(rnd, b.id), set: 'divine' });
  return { ok: true, id: b.id };
}
/** (server) bless one SL piece with god hearts: it gives divine power for ever (it stays on the piece if traded) */
export function forgeBless(s: GameState, uid: number): { ok: true } | { refused: string } {
  const it = s.inventory.find(i => i.uid === uid); if (!it) return { refused: 'item' };
  if (!canBless(it)) return { refused: 'sl' };
  if (countItem(s, 'mat_godheart') < FORGE_BLESS.mat_godheart) return { refused: 'mats' };
  if (s.gold < FORGE_BLESS.gold) return { refused: 'gold' };
  removeItem(s, 'mat_godheart', FORGE_BLESS.mat_godheart); s.gold -= FORGE_BLESS.gold; it.dv = 1;
  return { ok: true };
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
