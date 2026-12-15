import { it, expect } from 'vitest';
import { pvpEvade, PVP_EVADE_MAX } from '../src/systems/pvp';
import { newGameState } from '../src/core/state';
import { derive } from '../src/systems/stats';
import { PASSIVES, FORM_PASSIVES } from '../src/systems/passives';

// 🌀 (director 15 Dec: "dodge must really work") PvP takes the target's dodge: swings miss by it (at most 40%), skills half
it('PvP dodge: by the hero\'s own dodge, capped, skills half', () => {
  expect(pvpEvade({ ev: 0.3 }, false)).toBeCloseTo(0.3); expect(pvpEvade({ ev: 0.3 }, true)).toBeCloseTo(0.15);
  expect(pvpEvade({ ev: 0.9 }, false)).toBe(PVP_EVADE_MAX); expect(pvpEvade({}, false)).toBe(0);
  const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>;
  s.level = 100; s.cls = 'assassin'; s.tier = 4; s.useTier = 4; s.passive = {}; s.pUnl = [];
  for (const p of PASSIVES) if (p.cls === 'assassin') s.passive[p.id] = 10;
  for (const p of FORM_PASSIVES) if (p.cls === 'assassin') { s.passive[p.id] = 10; s.pUnl.push(p.id); }
  expect(derive(s).evade).toBeGreaterThan(0.2);   // (a full assassin dodges a fifth or more of the swings)
});
