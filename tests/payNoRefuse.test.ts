import { FPK_GATE as FPK_GATE_T } from '../src/systems/fpk';
FPK_GATE_T.closed = false;   // (the map's own rules — it is closed for players since 2 Dec: tests/fpk.test.ts checks the gate)
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { giveTestKit } from '../src/systems/testKit';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { FPK, FPK_LAND, STAGES } from '../src/world/stages';
import { FPK_BOSS } from '../src/systems/fpk';
it('🛟 normal play is never refused: a low hero on the Free PK boss, kills after the server forgot, a stale map', () => {
  // a Lv30 hero helps on the Free PK boss right after entering
  const s = startNewGame(); s.level = 30; giveTestKit(s, 3, () => 0.5); useMem(newMem()); const t0 = 1796170000000;
  handlers.enterMap(s, { n: FPK }, { now: t0, rnd: Math.random } as never);
  const b = FPK_LAND.boss, r = handlers.wbKill(s, { sid: 1, key: b.key, kind: b.kind, lv: FPK_BOSS.lv, share: 0.4, killer: false }, { now: t0 + 2000, rnd: Math.random } as never) as { refused?: string };
  expect(r.refused, 'boss').toBeUndefined();
  // the server restarted (memory lost): a kill of a monster it never saw, any number, on the map the game names
  useMem(newMem()); const m = FPK_LAND.mobs[0];
  const k = handlers.kill(s, { sid: 987654, kind: m.kind, key: m.key, name: m.name, size: m.size, boss: false, share: 1, n: FPK }, { now: t0 + 60000, rnd: Math.random } as never) as { refused?: string };
  expect(k.refused, 'unknown sid').toBeUndefined();
  // the server still thinks map 5, the game is on map 7 (an entry's answer lost)
  const h = startNewGame(); h.level = 20; useMem(newMem()); handlers.enterMap(h, { n: 5 }, { now: t0, rnd: Math.random } as never);
  const m7 = STAGES[6].land.mobs[2], k7 = handlers.kill(h, { sid: 55, kind: m7.kind, key: m7.key, name: m7.name, size: m7.size, boss: false, share: 1, n: 7 }, { now: t0 + 60000, rnd: Math.random } as never) as { refused?: string };
  expect(k7.refused, 'stale map').toBeUndefined();
});
