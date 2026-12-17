// 🦊 What the spirit fox does (director 22 Nov: "abilities about monsters — hunting meat and more"; it comes from the paid
// season pass, so nothing that fights or makes the hero stronger — no pay-to-win):
//  🍖 hunt: on a monster map it runs off now and then and brings back a little meat (food) — counted by the SERVER here,
//     a short wait between hunts and a daily number;
//  🐾 fetch: it runs to drops a bit beyond the hero's own reach and carries them back (src/world/tdCombat.ts — the same
//     pickup as walking there, nothing extra);
//  👃 sniff: it yips and points when a golden monster or the roaming boss is near (src/scenes/TopDownScene.ts, looks only).
import type { GameState } from '../core/state';
import { STAGES, WILD } from '../world/stages';
import { activeFox } from './cosmetics';
import { clampRes } from './economy';
import { dayKey } from './daily';

/** time between hunts */
export const FOX_HUNT_MS = 180000;
/** hunts a day */
export const FOX_HUNT_DAY = 20;
/** meat from one hunt on map n */
export const foxMeat = (n: number) => 3 + Math.floor(n / 10);
/** 🌿 the Deepwild (director 22 Nov: "the fox hunts better in the jungle"): more meat, a shorter wait — by the hero's level */
export const FOX_HUNT_WILD_MS = 120000;
export const foxMeatWild = (level: number) => 2 * (3 + Math.floor(level / 10));
/** time between hunts on this map */
export const foxWait = (map: number) => map === WILD ? FOX_HUNT_WILD_MS : FOX_HUNT_MS;
/** drops it fetches: up to this far from the hero (the hero's own reach is tdCombat LOOT_REACH) */
export const FOX_REACH = 320;

type FS = GameState & { foxHunt?: { day: string; n: number; t: number } };
export function foxHuntState(s: GameState, now: number) {
  const f = s as FS, day = dayKey(now);
  if (!f.foxHunt || f.foxHunt.day !== day) f.foxHunt = { day, n: 0, t: f.foxHunt?.t ?? 0 };
  return f.foxHunt;
}
/** (server) the fox brings back meat; map = where the server knows the hero is */
export function foxHunt(s: GameState, map: number, now: number): { ok: true; food: number; left: number } | { refused: string } {
  if (!activeFox(s)) return { refused: 'fox' };
  if (!(map >= 1 && map <= STAGES.length) && map !== WILD) return { refused: 'map' };
  const h = foxHuntState(s, now);
  if (now - h.t < foxWait(map) - 5000) return { refused: 'wait' };   // (a few seconds' slack for the device's timer)
  if (h.n >= FOX_HUNT_DAY) return { refused: 'day' };
  const food = map === WILD ? foxMeatWild(s.level) : foxMeat(map); s.res.food += food; clampRes(s); h.n++; h.t = now;
  return { ok: true, food, left: FOX_HUNT_DAY - h.n };
}
