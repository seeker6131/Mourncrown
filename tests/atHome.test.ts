import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';

const ctx = { now: 1_800_000_000_000, rnd: () => 0.5, admin: false };
describe('🏠 village-only actions after walking home (player report 13 Dec: "can\'t fuse — village only")', () => {
  it('a late kill pay on the old map does not make the server think the hero is away', () => {
    const s = startNewGame(); s.level = 50; const m = newMem(); useMem(m);
    expect((handlers.enterMap(s, { n: 1 }, ctx) as { ok?: boolean }).ok).toBe(true);
    expect((handlers.enterMap(s, { n: 0 }, ctx) as { ok?: boolean }).ok).toBe(true);
    handlers.kill(s, { sid: 999, kind: 'slime' as never, key: 'slime', name: 'x', size: 1, boss: false, n: 1 }, ctx);   // (paid late — the room / a slow answer)
    expect(m.map).toBe(1);
    expect((handlers.gearFuse(s, { uids: [], slot: 'weapon' }, ctx) as { refused?: string }).refused).not.toBe('away');
    expect((handlers.enterMap(s, { n: 1 }, ctx) as { ok?: boolean }).ok).toBe(true);
    expect((handlers.gearFuse(s, { uids: [], slot: 'weapon' }, ctx) as { refused?: string }).refused).toBe('away');   // (really away: still refused)
  });
});
