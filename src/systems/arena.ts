// ⚔ The Golden Temple free-for-all (director 29 Nov): open all the time, every class, every level. A round lasts 10 minutes on
// the clock; anyone can walk in any time. Fall → back in 5 s at a random spot away from the others. When the round ends the
// most knock-outs wins the crown (a tie: fewer falls); the pot of 1,000,000 gold is shared out equally by everyone who took
// part in the round (stayed at least a minute — no walk-in / walk-out sharing). The room (server/worker.ts) keeps the score.
/** (director 29 Nov, take 2) the admin opens it from the back office: 5 minutes to get ready (no hits), 5 minutes of fighting,
 *  then the score, the pay by mail, everyone sent home — and it is closed again until the next opening */
export const ARENA_PREP_MS = 5 * 60000;
export const ARENA_FIGHT_MS = 5 * 60000;
export const ARENA_RESPAWN_MS = 5000;
/** just (re)spawned: nobody can hurt you, and you cannot strike, for this long */
export const ARENA_SHIELD_MS = 3000;
export const ARENA_POT = 1_000_000;
/** in the session at least this long (or a knock-out) to share the pot */
export const ARENA_MIN_STAY_MS = 60000;
/** an opening (its start time, from the back office) */
export interface ArenaSession { start: number; /** the prize gold (the back office sets it; 0 = a test round: no prizes) */ pot?: number }
export const arenaFightAt = (a: ArenaSession) => a.start + ARENA_PREP_MS;
export const arenaEnds = (a: ArenaSession) => a.start + ARENA_PREP_MS + ARENA_FIGHT_MS;
export type ArenaPhase = 'closed' | 'prep' | 'fight';
export const arenaPhase = (a: ArenaSession | null | undefined, now: number): ArenaPhase => !a || now < a.start || now >= arenaEnds(a) ? 'closed' : now < arenaFightAt(a) ? 'prep' : 'fight';
export interface ArenaScore { kills: Record<string, number>; deaths: Record<string, number>; names: Record<string, string>; first: Record<string, number>; last: Record<string, number> }
/** the table, best first: most knock-outs, then fewest falls, then whoever came first */
export function arenaRows(a: ArenaScore) {
  return Object.keys(a.names).map(id => ({ id, name: a.names[id], k: a.kills[id] ?? 0, d: a.deaths[id] ?? 0, t: a.first[id] ?? 0 }))
    .sort((x, y) => y.k - x.k || x.d - y.d || x.t - y.t);
}
/** the end: the champion (needs at least one knock-out) and the pot shared BY RANK (director 29 Nov: "1st gets the most, then
 *  down the table, all of it adding up to exactly 1M") — weights n, n-1 … 1 over the table of those who took part (a minute in,
 *  or a knock-out); the odd gold from rounding goes to the 1st */
export function arenaResult(a: ArenaScore, pot = ARENA_POT) {
  const rows = arenaRows(a), champ = rows[0] && rows[0].k > 0 ? rows[0] : null;
  const ok = new Set(Object.keys(a.names).filter(id => (a.last[id] ?? 0) - (a.first[id] ?? 0) >= ARENA_MIN_STAY_MS || (a.kills[id] ?? 0) > 0));
  const payees = rows.filter(r => ok.has(r.id)).map(r => r.id), n = payees.length, W = n * (n + 1) / 2;
  const pay: Record<string, number> = {}; let given = 0;
  payees.forEach((id, i) => { pay[id] = Math.floor(pot * (n - i) / W); given += pay[id]; });
  if (n && pot > 0) pay[payees[0]] += pot - given;
  return { champ, rows, payees: pot > 0 ? payees : [], pay: pot > 0 ? pay : {}, share: n && pot > 0 ? Math.floor(pot / n) : 0, pot };
}

/** (device) this scene is the Golden Temple: everyone's skills show and sound (world/others.ts) */
export const arenaFlag = { on: false };
