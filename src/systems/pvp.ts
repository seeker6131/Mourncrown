// ⚔ PvP battlefield rules (director 15 Nov): Lv40+, open at set hours (Bangkok), an entry fee in gold. Dying to a player
// drops only what was farmed on the battlefield this visit (the "war bag": its gold and items) — gear worn or brought
// in, VIP, diamonds, wings and mounts never drop. Damage between heroes is worked out by the map room (server).
import type { GameState } from '../core/state';

export const PVP_REQ = 20;   // (director 15 Nov: from Lv20 — was 40)
export const PVP_FEE = 5000;
/** open hours (Bangkok, [from, to)) */
export const PVP_HOURS: [number, number][] = [[13, 14], [20, 22]];
/** 🚫 (director 29 Nov: "close the team battlefield") the server refuses entry and the buttons are hidden — false brings it back */
export const PVP_GATE = { closed: true };
/** after a fall: back in after this long */
export const PVP_OUT_MS = 3 * 60000;
/** just arrived: nobody can hurt you for this long */
export const PVP_SHIELD_MS = 10000;
/** monsters here: gold x2 */
export const PVP_GOLD = 2;
/** monsters here are tough but hit softly (director: heroes carry lots of Legend gear — long fights, not deadly ones) */
export const PVP_MON_HP = 1.3, PVP_MON_ATK = 0.6;

const bkk = (now: number) => { const d = new Date(now + 7 * 3600000); return d.getUTCHours() + d.getUTCMinutes() / 60; };
export const pvpOpen = (now = Date.now()) => { const h = bkk(now); return PVP_HOURS.some(([a, b]) => h >= a && h < b); };
/** ms until the next opening (0 = open now) */
export function pvpNext(now = Date.now()) {
  if (pvpOpen(now)) return 0;
  const h = bkk(now); let best = 99;
  for (const [a] of PVP_HOURS) { const d = (a - h + 24) % 24; if (d < best) best = d; }
  return Math.round(best * 3600000);
}
export interface WarBag { gold: number; items: { id: string; qty: number; uid?: number }[] }
type PS = GameState & { warBag?: WarBag; pvpOut?: number };
export const warBag = (s: GameState): WarBag => ((s as PS).warBag ??= { gold: 0, items: [] });
export const clearWarBag = (s: GameState) => { (s as PS).warBag = { gold: 0, items: [] }; };
export const pvpOutLeft = (s: GameState, now = Date.now()) => Math.max(0, ((s as PS).pvpOut ?? 0) - now);
/** fell to a player: what was farmed here leaves the hero (what is still in the bag); returned for the ground */
export function loseWarBag(s: GameState, now = Date.now()): WarBag {
  const b = warBag(s), out: WarBag = { gold: Math.min(b.gold, s.gold), items: [] };
  s.gold -= out.gold;
  for (const it of b.items) {
    const i = it.uid !== undefined ? s.inventory.findIndex(q => q.uid === it.uid) : s.inventory.findIndex(q => q.id === it.id);
    if (i < 0) continue;
    const inv = s.inventory[i], take = Math.min(it.qty, inv.qty ?? 1);
    if (it.uid !== undefined || take >= (inv.qty ?? 1)) { s.inventory.splice(i, 1); out.items.push({ ...it, qty: take, ...(it.uid !== undefined ? { gear: inv } : {}) } as WarBag['items'][number]); }
    else { inv.qty -= take; out.items.push({ id: it.id, qty: take }); }
  }
  clearWarBag(s); (s as PS).pvpOut = now + PVP_OUT_MS;
  return out;
}

/** ⚔ a hero's fighting numbers for PvP (the hero's server object sends them — server/worker.ts /pvpstat; never from a game) */
export interface PvSkill { /** % power at its level (x form 5) */ p: number; /** hits on one hero */ n: number; /** uses MATK */ m: boolean; /** its cooldown, ms */ cd: number }
export interface PvStat { pw: number; atk: number; matk: number; def: number; hp: number; crit: number; iv: number; cls: string; lv?: number;
  critMul?: number; pierce?: number; hitMul?: number; /** 🏹 double-shot chance 0-1 */ dbl?: number; /** 🔁 skill echo chance 0-1 */ echo?: number; sk?: Record<string, PvSkill> }
/** (director 2 Dec: "the numbers shown must be the real ones" — players: "ATK 5000, the arrows still hit 500") one hit of A on B,
 *  from the same numbers as the character page and the same rule as hitting a monster:
 *  - ATK (a mage: MATK) x the skill's real % (a normal hit: 100%, x the attack-speed overflow) x 100 / (100 + B's DEF x 3, less
 *    A's armour pierce) x A's real critical damage on a crit;
 *  - then PVP_K for everyone (fights of ~5-7 s between the real Lv60+ heroes, not 1-2 s) and the class factor PVP_CLASS
 *    (measured on the real heroes: every class kills in about the same time);
 *  - one hit never above 1/PVP_MIN_HITS of B's HP nor under 1/PVP_MAX_HITS (no one-shots; a new hero still scratches);
 *    a skill's several hits on one hero each count, one cast at most PVP_CAST_MAX of B's HP;
 *  - 🏹 the archer's double shot and 🔁 the mage's echo roll as on monsters. */
export const PVP_K = 0.443;
export const PVP_CLASS: Record<string, number> = { sword: 1.05, archer: 1.45, mage: 0.7, cleric: 1.2, novice: 0.8 };
/** (director 2 Dec: "better gear must be felt, equal gear must be close") the caps only stop one-shots: a hit at most 1/4 of the
 *  HP, a cast 40% — gear +30% ATK kills ~16% sooner, +30% DEF dies ~30% later (measured on the real Lv60+ heroes) */
export const PVP_MIN_HITS = 4, PVP_MAX_HITS = 40, PVP_CAST_MAX = 0.4;
/** (as other MMOs do) a critical hurts a hero half as much extra as a monster: critical damage x1.8 → x1.4 */
export const PVP_CRIT_K = 0.5;
/** a skill the game did not name (an old game): about the hero's own skills */
const anySkill = (a: PvStat): PvSkill => { const v = Object.values(a.sk ?? {}); return v.length ? { p: v.reduce((x, y) => x + y.p, 0) / v.length, n: 1, m: a.cls === 'mage', cd: 0 } : { p: 2.5, n: 1, m: a.cls === 'mage', cd: 0 }; };
export const pvpCrit = (a: PvStat, rnd: () => number = Math.random) => rnd() < Math.min(1, a.crit);
export function pvpDamage(a: PvStat, b: Pick<PvStat, 'hp' | 'def'> & Partial<PvStat>, o: { skill?: string | boolean; crit: boolean; rnd?: () => number }) {
  const rnd = o.rnd ?? Math.random, sk = o.skill ? (typeof o.skill === 'string' && a.sk?.[o.skill]) || anySkill(a) : null;
  const stat = (sk ? sk.m : a.cls === 'mage') ? a.matk : a.atk;
  const one = stat * (sk ? sk.p : a.hitMul ?? 1) * 100 / (100 + b.def * 3 * (1 - (a.pierce ?? 0))) * (o.crit ? 1 + ((a.critMul ?? 1.8) - 1) * PVP_CRIT_K : 1) * PVP_K * (PVP_CLASS[a.cls] ?? 0.8);
  const per = Math.max(b.hp / PVP_MAX_HITS, Math.min(b.hp / PVP_MIN_HITS, one));
  const twice = sk ? rnd() < (a.echo ?? 0) : rnd() < (a.dbl ?? 0);   // (🔁 echo: the cast again / 🏹 double shot: a second arrow)
  const cast = Math.min(per * (sk ? sk.n : 1), sk ? b.hp * PVP_CAST_MAX : Infinity);
  return Math.max(1, Math.round(cast * (twice ? 2 : 1)));
}
/** what a cast hits one hero with (systems/skillCast.ts): a whirl's turns, straight multi-arrows; area / scattered: one */
export const pvpHitsOf = (kind: string, count?: number, spread?: number) => kind === 'spin' ? count ?? 1 : kind === 'shot' && !(spread ?? 0) ? count ?? 1 : 1;
