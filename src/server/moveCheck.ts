// 🏃 The map room's walking rule (24 Nov: speed hacks). Director: "a normal player must NEVER be pulled back" — so nothing is
// cut on a single odd step (a lag burst, a respawn, a warp, the stuck rescue): such a step is simply accepted. Only a hero
// who keeps moving faster than the game allows (MOVE_STRIKES odd steps within MOVE_STRIKE_MS) is held to the rule for
// MOVE_HOLD_MS: then a step beyond what was allowed is cut back and the game is put there.
//   allowed = the store (≤ MOVE_BURST, for a dash / leap) + MOVE_CAP × the time since the last spot (no limit, so a long
//   silence followed by a batch of spots always fits). The fastest real hero (the 🚀 rocket, 1.65) is ~178 px/s; MOVE_CAP follows it (below).
import { MOUNTS } from '../data/mounts';
import { WINGS, wingSpeed } from '../data/wings';
/** the hero's walking pace, px a second (src/scenes/TopDownScene.ts: 108 × the mount / wing / VIP multiplier) */
export const HERO_PX = 108;
/** the fastest the game itself lets a hero go: the fastest mount, or VIP walking with the fastest wing (they never add up) */
export const FASTEST = Math.max(...Object.values(MOUNTS).map(m => m.speed), 1.15 * Math.max(...WINGS.map(w => wingSpeed(w))));
/** (director 30 Nov: "move the anti-cheat up — the rocket will be sold") the cap follows the fastest thing in the game by
 *  itself: 45% over it, never under 250 (the 🚀 rocket 1.65 → 259; a faster mount later raises it with no code change).
 *  Speed hacks caught so far ran 270-360 px/s: at 259 a 270 one is still held within about a minute (the 700 px store runs dry) — 1.5 (268) let it run ~6 min. */
export const MOVE_CAP = Math.max(250, Math.ceil(HERO_PX * FASTEST * 1.45));
export const MOVE_BURST = 700, MOVE_JUMP = 800, MOVE_JUMP_MS = 30000;
export const MOVE_STRIKES = 3, MOVE_STRIKE_MS = 10000, MOVE_HOLD_MS = 60000;
export interface MoveMem { tx?: number; ty?: number; tT?: number; bk?: number; jT?: number; sk?: number[]; hold?: number }
/** a reported spot → the spot to use (cut = it was cut back: tell the game); the memory is updated */
export function moveCheck(me: MoveMem, x: number, y: number, now: number): { x: number; y: number; cut: boolean } {
  if (me.tx === undefined || me.ty === undefined || me.tT === undefined) { me.tx = x; me.ty = y; me.tT = now; me.bk = MOVE_BURST; return { x, y, cut: false }; }
  const allowed = Math.min(MOVE_BURST, me.bk ?? MOVE_BURST) + MOVE_CAP * Math.max(0, now - me.tT) / 1000;
  const dx = x - me.tx, dy = y - me.ty, d = Math.hypot(dx, dy);
  let cut = false;
  if (d <= allowed) me.bk = allowed - d;
  else if (d > MOVE_JUMP && (me.jT === undefined || now - me.jT > MOVE_JUMP_MS)) { me.jT = now; me.bk = 0; }   // (a respawn / rescue / warp)
  else {
    me.sk = [...(me.sk ?? []).filter(t => now - t < MOVE_STRIKE_MS), now];
    if (me.sk.length >= MOVE_STRIKES) me.hold = now + MOVE_HOLD_MS;   // (keeps going too fast: held to the rule a while)
    if (me.hold && now < me.hold) { const k = allowed / d; x = Math.round(me.tx + dx * k); y = Math.round(me.ty + dy * k); cut = true; }
    me.bk = 0;   // (an odd step that is not held: accepted as it came — never a pull back)
  }
  me.tx = x; me.ty = y; me.tT = now;
  return { x, y, cut };
}
