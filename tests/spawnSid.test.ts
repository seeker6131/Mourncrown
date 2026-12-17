// @ts-nocheck — (player report 23 Nov: "kills give no EXP") the game and the server must name every monster with the same
// number: one number the server took on its own (the bounty lord) used to push every later one a step, and kills were
// refused as "another monster" until the map changed
import { it, expect } from 'vitest';
import { handlers, newMem, useMem } from '../src/server/handlers';
import { startNewGame } from '../src/core/save';
it('a bounty lord never shifts the monster numbers', () => {
  const cs = startNewGame('x', 'warrior'), ss = structuredClone(cs); cs.level = ss.level = 20;
  const cm = newMem(), sm = newMem(), ctx = { now: Date.now(), rnd: Math.random, admin: false };
  const C = (n, a) => { useMem(cm); return handlers[n](cs, a, ctx); }, Sv = (n, a) => { useMem(sm); return handlers[n](ss, a, ctx); };
  C('enterMap', { n: 5 }); Sv('enterMap', { n: 5 });
  const keys = ['a', 'b', 'c'], live = [];
  const spawn = k => { const r = C('spawn', { key: k, boss: false }); Sv('spawn', { key: k, boss: false, sid: r.sid }); live.push({ sid: r.sid, k }); };
  for (let i = 0; i < 6; i++) spawn(keys[i % 3]);
  const b = Sv('bountySpawn', { n: 5 });   // (the server alone, as online)
  let bad = 0;
  for (let i = 0; i < 40; i++) { spawn(keys[i % 3]); const m = live.shift(); const sp = sm.spawns.get(m.sid); if (!sp || sp.key !== m.k) bad++; sm.spawns.delete(m.sid); }
  expect(bad).toBe(0);
  if (b.sid) expect(sm.spawns.get(b.sid)?.bounty).toBeDefined();   // (the lord is still there to be paid)
});
