import { describe, it, expect } from 'vitest';
import { moveCheck, MOVE_CAP, MOVE_BURST, type MoveMem } from '../src/server/moveCheck';

/** walk at `speed` px/s, a spot every `every` ms, for `secs` s; follows the room's answer like the game does */
function walk(me: MoveMem, speed: number, secs: number, every = 200, t0 = 0, x0 = 100) {
  let cuts = 0, x = x0, t = t0;
  for (let i = 1; i <= (secs * 1000) / every; i++) { t = t0 + i * every; x += speed * every / 1000; const r = moveCheck(me, x, 100, t); if (r.cut) { cuts++; x = r.x; } }
  return { cuts, x, t };
}
const fresh = () => { const me: MoveMem = {}; moveCheck(me, 100, 100, 0); return me; };

describe('normal play is NEVER pulled back (director 24 Nov)', () => {
  it('the dragon (162 px/s) for 10 minutes: busy room (5 spots a second) and alone (a spot every 3 s)', () => {
    expect(walk(fresh(), 162, 600).cuts).toBe(0);
    expect(walk(fresh(), 162, 600, 3000).cuts).toBe(0);
  });
  it('a lag: 9 s of silence, then the spots come all at once', () => {
    const me = fresh(); walk(me, 162, 5);
    expect(moveCheck(me, 100 + 162 * 14, 100, 14000).cut).toBe(false);
  });
  it('dash / leap skills as often as their cooldown allows, while walking at the dragon\'s pace', () => {
    const me = fresh(); let x = 100, cuts = 0;
    // (the quickest dash / leap: every 3.1 s at the top attack speed)
    for (let i = 1; i <= 1000; i++) { x += 162 * 0.2 + (i % 16 === 0 ? 170 : 0); if (moveCheck(me, x, 100, i * 200).cut) cuts++; }
    expect(cuts).toBe(0);
  });
  it('respawns, warps and the stuck rescue — even two quickly — are never pulled back', () => {
    const me = fresh();
    expect(moveCheck(me, 1500, 1500, 1000).cut).toBe(false);
    expect(moveCheck(me, 100, 100, 3000).cut).toBe(false);   // (a second odd step soon after: accepted, only noted)
    expect(moveCheck(me, 900, 100, 6000).cut).toBe(false);
  });
});
describe('a speed hack gets nowhere', () => {
  it('350 px/s keeps going → held to the rule: over 60 s it covers about what the cap allows', () => {
    const me = fresh(), r = walk(me, 350, 60);
    expect(r.cuts).toBeGreaterThan(50);
    expect(r.x - 100).toBeLessThanOrEqual(MOVE_CAP * 60 + MOVE_BURST * 2 + 400);
  });
  it('alone (a spot every 3 s) at 350 px/s is held too', () => {
    expect(walk(fresh(), 350, 120, 3000).cuts).toBeGreaterThan(5);
  });
});
it('🚀 the cap follows the fastest thing in the game: riding the rocket flat out is never pulled back, a 270 px/s hack still is', async () => {
  const { MOUNTS } = await import('../src/data/mounts');
  const { HERO_PX, FASTEST } = await import('../src/server/moveCheck');
  expect(FASTEST).toBe(MOUNTS.rocket.speed); expect(MOVE_CAP).toBe(259);
  const run = (pxs: number) => { const me: MoveMem = {}; let x = 0, cut = 0; for (let t = 0; t <= 120000; t += 200) { x += pxs * 0.2; if (moveCheck(me, x, 0, t).cut) cut++; } return cut; };
  expect(run(HERO_PX * MOUNTS.rocket.speed)).toBe(0);
  expect(run(270)).toBeGreaterThan(0);
});
