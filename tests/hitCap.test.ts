import { describe, it, expect } from 'vitest';
import { packK, budAfter, PACK_MS, PACK_MAX } from '../src/server/hitCap';
describe('⚔ the room hit budget grows with the pack', () => {
  it('one monster hit again and again counts once', () => {
    const tg: [number, number][] = [];
    for (let i = 0; i < 20; i++) expect(packK(tg, 7, i * 100).k).toBe(1);
  });
  it('an area skill on 8 monsters → 8, capped at PACK_MAX, forgotten after PACK_MS', () => {
    const tg: [number, number][] = [];
    let k = 0; for (let s = 1; s <= 8; s++) k = packK(tg, s, 1000).k;
    expect(k).toBe(8);
    for (let s = 9; s <= 30; s++) k = packK(tg, s, 1000).k;
    expect(k).toBe(PACK_MAX);
    expect(packK(tg, 99, 1000 + PACK_MS + 1).k).toBe(1);
  });
  it('a rain on 8 monsters is no longer clipped (SL hero ~88k/s, cap ×3)', () => {
    const cap = 88714 * 3, tg: [number, number][] = [];
    let bud = 0, budT = 0, clipped = 0;
    const hit = (sid: number, want: number, now: number) => { bud = budAfter(bud, budT, now, cap, packK(tg, sid, now)); budT = now; if (want > bud + 1) clipped++; bud -= Math.min(want, bud); };
    // 30 s: a normal swing on one foe every 0.5 s, and every 5 s a rain that crits 8 foes for 200k each (a real crit rain is ~0.5 s of the cap per foe = ~135k)
    for (let t = 1000; t < 31000; t += 500) { hit(1, 60000, t); if (t % 5000 === 0 && t) for (let s = 1; s <= 8; s++) hit(s, 200000, t + 1); }
    expect(clipped).toBe(0);
  });
  it('a hack hitting a new monster every time gets at most 1 s of cap per new one', () => {
    const cap = 10000 * 3, tg: [number, number][] = [];
    let bud = 0, budT = 0, taken = 0;
    for (let t = 0, sid = 1; t <= 60000; t += 100, sid++) { bud = budAfter(bud, budT, t, cap, packK(tg, sid, t)); budT = t; const n = Math.min(1e6, bud); bud -= n; taken += n; }
    // (spread over ever-new monsters it is no more than a real area hero on a full pack of PACK_MAX: never unlimited)
    expect(taken / 60).toBeLessThan(cap * PACK_MAX * 2);
  });
  it('a damage hack on one monster is still held to the cap', () => {
    const cap = 10000 * 3, tg: [number, number][] = [];
    let bud = 0, budT = 0, taken = 0;
    for (let t = 0; t <= 60000; t += 100) { bud = budAfter(bud, budT, t, cap, packK(tg, 1, t)); budT = t; const n = Math.min(1e6, bud); bud -= n; taken += n; }
    expect(taken).toBeLessThanOrEqual(cap * 61);
  });
});
