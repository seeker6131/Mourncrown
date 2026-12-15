import { describe, it, expect } from 'vitest';
import { MapSim, DUMMY_HP, DUMMY_REFILL, type Grid, type SimPlayer } from '../src/server/mapSim';
import { RELAX, RELAX_PVP } from '../src/world/stages';
import { WB_BOSS } from '../src/systems/worldBoss';

// 🕊 (director 15 Dec) the Relax room's practice boss: the world boss's moves and blows, never falls, nothing counted or paid; PvP off
const grid = (): Grid => { const c = 8, w = 160, h = 112; return { w, h, c, bits: new Uint8Array(Math.ceil(w * h / 8)), clear: [], gate: { x: 46, y: 448 } }; };
describe('🕊 Relax room practice boss', () => {
  it('comes with a hero in, is the world boss, refills instead of falling, leaves when the room is empty', () => {
    let r = 0.37; const rnd = () => (r = (r * 9301 + 49297) % 233280 / 233280);
    const sim = new MapSim('m' + RELAX, grid(), rnd), P: SimPlayer[] = [{ id: 'A', x: 640, y: 448, hp: 100, lv: 80 }];
    sim.run(1000, P);
    const b = [...sim.mons.values()][0];
    expect(b).toBeTruthy(); expect(b.dummy).toBe(true); expect(b.wbg).toBe(true); expect(b.wb).toBe(true); expect(b.mob.key).toBe(WB_BOSS.key);
    expect(b.max).toBe(DUMMY_HP); expect(b.hp).toBe(DUMMY_HP);
    b.hp = DUMMY_HP * 0.4; sim.run(1200, P); expect(b.hp).toBe(DUMMY_HP * 0.4); expect(b.alive).toBe(true);   // (keeps the damage taken: the rage phases work)
    b.hp = DUMMY_HP * DUMMY_REFILL * 0.5; sim.run(1400, P); expect(b.hp).toBe(DUMMY_HP); expect(b.alive).toBe(true);
    let slams = 0; for (let t = 1600; t < 40000; t += 200) { const e = sim.run(t, P); slams += e.fx.filter(f => f.k === 'special').length; }
    expect(slams).toBeGreaterThan(0);   // (its ground slams, like the world boss)
    sim.run(40200, []); expect(sim.mons.size).toBe(0);
    expect(sim.quietUntil(40400)).toBe(Infinity);   // (nobody in: the room sleeps)
  });
  it('PvP is off for now', () => { expect(RELAX_PVP).toBe(false); });
});
