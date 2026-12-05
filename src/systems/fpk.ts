// 🩸 Free PK — ดินแดนไร้กฎ (director 1 Dec; the map: world/stages.ts FPK). The numbers, shared by the game and the server.
// - Any level, open all the time, no entry fee. Everyone may strike everyone: no party, no teams (director: kill freely, no mercy).
// - The monsters are tougher (FPK_MON) and pay FPK_PAY times a farming map of the hero's level (EXP, gold, drop chances).
// - Falling to a hero: what was farmed here this visit (the war bag, systems/pvp.ts) falls on the ground for anyone to take;
//   worn / brought gear, diamonds, wings and mounts never drop. Falling to a monster: nothing is lost (as on any map).
// - Leaving alive (the gate): what was farmed is safe. The return scroll does not work here — walk to the gate.
// - Other heroes are not shown on the minimap (director: no dots — you have to look).
// - Every hero's skills show here at full strength, with their sound (director: "everyone's effects, with sound, never faint").
/** 🧪 (director 2 Dec: "Free PK: take every reward out — keep it for testing the damage") true = its monsters and its boss pay
 *  nothing at all (no EXP, gold, drops, golden monsters, Secret Boxes, mounts, quest / daily / pass counts); so nothing is at
 *  stake either. on: false brings the rewards below back */
export const FPK_NO_PAY = { on: true };
/** 🚫 (director 2 Dec: "close the Free PK map") the server refuses entry, the buttons are hidden, a hero still inside is sent home — false opens it again */
export const FPK_GATE = { closed: true };
/** a farming map of the hero's level pays KILL_PAY (systems/rewards.ts); here it pays this many times that */
export const FPK_MULT = 1.5;
/** EXP and gold per kill (director 1 Dec: "EXP must be more than the Fallen Heaven — gold too"): the Fallen Heaven pays 1 per kill;
 *  here a kill pays this much EXP and gold (its gear chances stay at FPK_MULT) */
export const FPK_EXP_GOLD = 1.35;
/** the monsters here: more HP, harder hits (tanks and healers matter — players 1 Dec) */
export const FPK_MON = { hp: 3.5, atk: 2, chip: 0.025, bossChip: 0.06, hits: 10 };   // (director 2 Dec: "SL heroes kill too easily — tougher, and hit hard enough that potions get used": every hit takes at least `chip` of the hero's max HP, the boss `bossChip`, however strong the armour)
/** (director 2 Dec: "still too soft — watch the dev account (SL) hit them") a monster here has at least `hits` times the hero's
 *  own average blow (gear, criticals, attack speed bonus) — an SL hero needs ~10 hits, a plain one keeps the level's HP x hp */
export function fpkMonHp(levelHp: number, h: { atk: number; matk: number; crit: number; critMul: number; hitMul?: number; pierce?: number }, magic: boolean, def: number) {
  const blow = (magic ? h.matk : h.atk) * (h.hitMul ?? 1) * 100 / (100 + def * (1 - (h.pierce ?? 0)) * 3) * (1 + Math.min(1, h.crit) * (h.critMul - 1));
  return Math.round(Math.max(levelHp * FPK_MON.hp, blow * FPK_MON.hits));
}
/** just arrived: nobody can hurt you, and you cannot strike, for this long */
export const FPK_SHIELD_MS = 10000;
/** the same hero felled by the same hero more than this many times in FPK_REPEAT_MS: their bag no longer drops (no farming a friend's alt) */
export const FPK_REPEAT = 3, FPK_REPEAT_MS = 10 * 60000;
/** a fallen hero's loot stays on the ground this long */
export const FPK_DROP_MS = 60000;
/** 👹 the boss (director 1 Dec: "a boss every 10 minutes, rock hard — its HP must never grow"): on every 10th minute of the
 *  clock, one fixed level, HP = a lone hero's roaming boss of that level x hp — the same however many come or how strong they are */
export const FPK_BOSS = { lv: 90, hp: 12, atk: 1.6 };
/** its loot (director 2 Dec: "Free PK must be better — set pieces must drop"): the one who strikes it down a set piece now and then
 *  (`setKill`; its own land's set, Super Rare and up), helpers with 5%+ of the damage `setHelp`; every gear roll SL `sl` /
 *  Legend `l` (a roaming boss elsewhere: 1% / 6%); mounts and the Secret Box twice as likely. Never shown in the game. */
export const FPK_BOSS_LOOT = { sl: 0.04, l: 0.12, setKill: 0.25, setHelp: 0.08,   // (director 2 Dec: "not 100% — just better odds than elsewhere")
  mount: { L: 0.06, SL: 0.01 }, sbox: 0.5 };
/** set while the map is on screen (world/others.ts: every skill effect + sound at full strength) */
export const fpkFlag = { on: false };
/** counts a kill of `victim` by `killer` (the room's memory); true = this fall drops the bag */
export function fpkRepeatOk(log: Map<string, number[]>, killer: string, victim: string, now: number) {
  const k = killer + '>' + victim, t = (log.get(k) ?? []).filter(x => now - x < FPK_REPEAT_MS);
  t.push(now); log.set(k, t);
  if (log.size > 2000) { for (const [kk, v] of log) if (!v.some(x => now - x < FPK_REPEAT_MS)) log.delete(kk); }
  return t.length <= FPK_REPEAT;
}
