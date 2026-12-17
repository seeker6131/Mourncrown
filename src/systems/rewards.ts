// Kill rewards for the top-down stages — pure (no Phaser), randomness comes in as rnd.
// When the game goes online this runs on the SERVER: the client only reports "I killed monster X in stage N",
// the server checks it and applies the result. Never trust reward numbers sent by the client.
import { fwK, FW_SSL } from './farewell';
import { weekEvGoldK } from './weekEv';   // (🎉 the weekend event)
import { RAID_EXP_MULT } from './townRaid';
import type { GameState } from '../core/state';
import { MONSTERS } from '../data/monsters';
import { itemDef } from '../data/items';
import { stageOf, scaleStats, WILD, DUNGEON, isDungeon, type StageMon, isRaid, isHeaven, isFpk, fpkTier, LANDS, isDivine, isSky } from '../world/stages';
import { DIV_EXP_K, GOD_DROP, GOD_OFF, godWeekTake, godPiece, godGear, divPayK, divSpeedK, divinePower, divUp } from './divine';
import { FPK_MULT, FPK_EXP_GOLD } from './fpk';
import { derive, gainExp } from './stats';
import { wkAdd } from './weekCount';
import { addItem } from './inventory';
import { pickBase, rollRarity, makeGear, isGear, SET_TOP, SSL } from './loot';
import { LAND_SET } from '../data/sets';
import { setBlocked } from './luckySet';

export interface KillResult {
  elite?: boolean;
  gold: number; exp: number; levels: number; wood: number; stone: number; food: number;
  mats: { id: string; qty: number }[];
  gear: { id: string; rar: number; set?: string }[];
  cleared: boolean;
}

/** ⚡ stamina tonic drop chances (director 23 Nov: brew / shop / monster drops) */
export const TONIC_DROP = 0.002, TONIC_DROP_ELITE = 0.03, TONIC_DROP_BOSS = 0.15;
/** 🐺 (26 Nov) maps hold 3x the monsters (world/stages.ts MON_DENSITY): a strong hero then kills ~1.7x as many an hour (walking
 *  time goes, fighting time stays — measured with AUTO), so an ordinary / golden monster of a farming map pays this share of
 *  its EXP, gold and drop chances: the hour stays about what it was (director: "the EXP as with fewer monsters"). Bosses,
 *  dungeons, the raid, the Fallen Heaven and the Deepwild are unchanged. */
export const KILL_PAY = 0.65;
/** 🧪 potion materials from every monster (the kitchen's recipes: data/alchemy.ts) — secret */
export const POT_MATS: [string, number][] = [['slime_gel', 0.03], ['wolf_pelt', 0.02], ['spore_cap', 0.025], ['wisp_essence', 0.01]];
export const payOf = (stageN: number, boss: boolean) => !boss && stageN >= 1 && stageN <= 50 ? KILL_PAY : !boss && isFpk(stageN) ? KILL_PAY * FPK_MULT : 1;   // (🩸 Free PK: more than a farming map of your level — systems/fpk.ts)
/** 📉 (director 1 Dec: "items harder to get in the whole game, every map — lower the %") gear from ordinary and golden monsters
 *  drops this share as often as before (bosses keep their sure drops). Never shown in the game. */
export const DROP_K = 1.25;   // (players Hizeds 15 Dec: "nothing drops, nobody crafts" — director: do as asked; was 0.85)
/** guaranteed SL after this many gear drops without one */
export const SL_PITY = 7500;   // (director 5 Dec: halved with SL_K ×2)
const between = (rnd: () => number, a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

/** Apply the rewards for killing `mon` in stage `stageN`. `lastOfStage` = it was the last monster alive. */
/** elite = a golden monster (5x HP): 5x gold, 3x EXP, a sure gear drop one rarity higher, 15% chance it is a set piece */
/** give = where loot goes (default: straight into the bag; the server drops it on the ground instead) */
export type Give = (id: string, qty: number, gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string }) => boolean;
/** 💰 how often an ordinary monster drops gold (director 4 Dec: 0.6 → 0.75) */
export const GOLD_CHANCE = 0.75;
/** 🌑 extra gold in the divine lands / sky stairs (director 4 Dec: the awakening costs millions) */
export const DIV_GOLD_K = 1.5;
export function applyKill(s: GameState, stageN: number, mon: StageMon, boss: boolean, lastOfStage: boolean, rnd: () => number = Math.random, elite = false, give: Give = (id, q, g) => addItem(s, id, q, 0, g), lvOver = 0): KillResult {
  const st0 = stageOf(stageN, s.level), st = lvOver ? { ...st0, level: lvOver } : st0, base = MONSTERS[mon.kind], sc = scaleStats(base, st.level, boss), d = derive(s);   // (lvOver: 🪽 the heaven room's level)
  const animal = !!base.animal, fw = fwK();   // (🌅 the farewell: drop chances x10 — systems/farewell.ts)
  const vip = ((s as GameState & { vipUntil?: number }).vipUntil ?? 0) > Date.now(), dsk = !animal && !boss && isDivine(stageN) ? divSpeedK(divinePower(s), stageN) : 1, pay = (animal ? 1 : payOf(stageN, boss)) * dsk;   // (🌑 dsk: the faster divine kills pay drops / gold per hour as before)
  const eg = !animal && !boss && isFpk(stageN) ? FPK_EXP_GOLD : !animal && !boss && (isDivine(stageN) || isSky(stageN)) ? DIV_EXP_K : pay;   // (🌑 divine maps: each kill is long — systems/divine.ts)   // (🩸 Free PK: more EXP and gold than the Fallen Heaven)
  // (💰 director 4 Dec "gold burns too fast — the new systems cost a lot": ordinary monsters drop gold 75% of the time (was 60%),
  //  and the divine lands / sky stairs pay ×1.5 more gold on top — where the awakening's gold is earned)
  const gk = !animal && !boss && (isDivine(stageN) || isSky(stageN)) ? DIV_GOLD_K * (isDivine(stageN) ? divUp(stageN) : 1) : 1;   // (🌑 divUp: the harder divine maps pay more per kill)
  const gold = animal || (!boss && !elite && rnd() >= GOLD_CHANCE) ? 0 : Math.round(between(rnd, sc.gold[0], sc.gold[1]) * (vip ? 1.3 : 1) * (d.goldBonus ?? 1) * (elite ? 5 : 1) * eg * gk * dsk * weekEvGoldK()), exp = Math.round(sc.exp * d.expBonus * (base.animal ? 0.5 : 1) * (elite ? 3 : 1) * eg * (!animal && !boss && isDivine(stageN) ? divPayK(divinePower(s), stageN) * divUp(stageN) : 1));   // (⚜ 4 Dec: high divine power kills fast — each kill pays less EXP)
  s.gold += gold;
  (s as GameState & { tdKills?: number }).tdKills = ((s as GameState & { tdKills?: number }).tdKills ?? 0) + 1;
  wkAdd(s, 'kills', 1);   // (🏆 the weekly board)
  const got = isRaid(stageN) ? Math.round(exp * RAID_EXP_MULT) : exp, levels = gainExp(s, got);   // (⚔ the raid: a quarter of the EXP)
  const effN = isDungeon(stageN) ? Math.max(1, Math.min(50, Math.round(s.level / 2.05))) :   // (🕳 9 Dec: the dungeon's loot follows the hero's level, like the raid — was the land's middle map)
     stageN === WILD ? 1 : isRaid(stageN) ? Math.max(1, Math.min(50, Math.round(s.level / 2.05))) : isHeaven(stageN) || isDivine(stageN) || isSky(stageN) ? Math.max(1, Math.min(50, Math.round(st.level / 2.05))) : isFpk(stageN) ? fpkTier(s.level) : stageN;   // (🩸 Free PK: loot like the map of your level)   // (🪽 Fallen Heaven: loot like the last map)   // (the raid: like a map of your level)   // map tier for drop rates
  const k = stageN === WILD ? 1 + s.level / 25 : 1 + effN / 12;
  // monsters ≠ resources: wood / stone / meat come only from the Deepwild (animals + gathering); monsters give EXP, gold and items
  const wood = 0, stone = 0;
  const food = animal ? Math.round(between(rnd, base.meat?.[0] ?? 2, base.meat?.[1] ?? 6) * k * 0.8) : 0;
  s.res.wood += wood; s.res.stone += stone; s.res.food += food;
  // crafting materials from the monster's drop table
  const mats: KillResult['mats'] = [];
  if (animal && rnd() < 0.35 * fw && give('wolf_pelt', 1)) mats.push({ id: 'wolf_pelt', qty: 1 });   // hides for building upgrades
  // ⚡ the stamina tonic now and then from any monster (a golden one / a boss more often) — never shown as a rate
  if (!animal && rnd() < (boss ? TONIC_DROP_BOSS : elite ? TONIC_DROP_ELITE : TONIC_DROP) * pay * fw && give('tonic_stamina', 1)) mats.push({ id: 'tonic_stamina', qty: 1 });
  // 🧪 (player report 28 Nov: "not enough potions — the later maps drop nothing to brew them") potion materials now and
  //  then from any monster that does not drop them itself (rates never shown)
  if (!animal) for (const [id, ch] of POT_MATS) if (!base.drops.some(dr => dr.id === id) && rnd() < ch * pay * fw && give(id, 1)) mats.push({ id, qty: 1 });
  for (const dr of base.drops) {
    if (isGear(itemDef(dr.id)) || rnd() >= dr.chance * pay * fw) continue;
    const qty = dr.min ? between(rnd, dr.min, dr.max ?? dr.min) : 1;
    if (give(dr.id, qty)) mats.push({ id: dr.id, qty });
  }
  // gear: rarity floor and magic find grow with the stage
  const gear: KillResult['gear'] = [];
  const n = animal ? 0 : boss ? 3 : elite ? (rnd() < pay * DROP_K * fw ? 1 : 0) : rnd() < (0.04 + effN * 0.0006) * pay * DROP_K * fw ? 1 : 0;
  const lsets = Object.values(LAND_SET), setId = setBlocked(s, Date.now()) ? undefined : isDivine(stageN) ? lsets[Math.floor(rnd() * lsets.length) % lsets.length] : LAND_SET[isFpk(stageN) ? LANDS[Math.floor((effN - 1) / 10)].id : st.land.id];   // (🌑 divine maps: any of the old land sets)   // (🩸 Free PK: the set of your level's land)   // (🍀 resting after a lucky set: no set pieces — never told)
  for (let i = 0; i < n; i++) {
    const set = (boss && i === 0) || (elite && rnd() < 0.2) ? setId : undefined;   // (decided first: a set piece rolls Legend / SL more often)
    let rar = Math.min(5, rollRarity(rnd, st.mf + d.mf, boss ? Math.max(st.minRar, 2) : elite ? st.minRar + 1 : st.minRar, set && boss ? SET_TOP : 1));   // (director 27 Nov: golden monsters' set pieces keep the plain odds — on the last maps they start at Super Rare)
    // SL pity: no SL in SL_PITY gear drops -> the next one is SL
    const pv = s as GameState & { slPity?: number }; pv.slPity = rar === 5 ? 0 : (pv.slPity ?? 0) + 1;
    if (pv.slPity >= SL_PITY) { rar = 5; pv.slPity = 0; }
    // 🌅 (director 17 Dec, the farewell: "SSL everywhere, 99.99% — set and plain") nearly every gear drop is SSL, half of them set pieces
    const fwSsl = fw > 1 && rnd() < FW_SSL, fset = fwSsl ? (rnd() < 0.5 ? setId : undefined) : set;
    if (fwSsl) rar = SSL;
    const b = pickBase(rnd, Math.min(5, rar), s.cls);
    if (give(b.id, 1, { ...makeGear(rnd, b.id, rar), ...(fset ? { set: fset } : {}) })) gear.push({ id: b.id, rar, set: fset });
  }
  // ⚜ (director 3 Dec) a GOD Set piece now and then — plain monsters, elites (the map bosses: server/handlers.ts)
  if (!GOD_OFF && isDivine(stageN) && !animal && rnd() < (elite ? GOD_DROP.elite : GOD_DROP.mob) && godWeekTake(s)) { const id = godPiece(s, rnd), g = godGear(rnd, id); if (give(id, 1, g)) gear.push({ id, rar: 5, set: 'divine' }); }
  if (boss) s.bossDefeated = (s.bossDefeated ?? 0) + 1;
  let cleared = false;
  if (lastOfStage && !isRaid(stageN)) { const sv = s as unknown as { tdCleared?: number }; cleared = true; sv.tdCleared = Math.max(sv.tdCleared ?? 0, stageN); }
  return { elite, gold, exp: got, levels, wood, stone, food, mats, gear, cleared };
}
