import { it, expect } from 'vitest';
import { bossDps } from './gearBalance.test';
import { heroDps, DPS_K } from '../src/server/hitCap';
import type { ClassId } from '../src/data/classes';

// ⚔ (director 15 Dec: "the world boss — damage shown but not taken?") the room lets a hero through DPS_K × heroDps a
// second (a store of 4 s for bursts). A real hero's damage on one boss — basic hits + every skill on cooldown + buffs,
// a boss with NO defence (the worst case) — must stay well inside it for every class, or hits shown on screen are dropped.
for (const cls of ['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]) it(`${cls}: real damage on a boss stays inside the room's cap`, () => {
  const r = bossDps(cls, false), cap = heroDps(r.s as never) * DPS_K;
  if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SHOW) console.log('CAP', cls.padEnd(8), 'real', Math.round(r.dps), 'cap', cap, 'use', (r.dps / cap).toFixed(2));
  expect(r.dps / cap).toBeLessThan(0.85);   // (15 Dec: sword / mage 0.77 at worst — the 4 s store takes the bursts)
});
