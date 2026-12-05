import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { PASS_FLAGS, passAdd, passClaim, passBuy, passOf, passLevel, PASS_FREE, PASS_PREM, PASS_DAY_CAP, PASS_PER_LV, PASS_LEVELS, type PassSeason } from '../src/systems/seasonPass';
import { packOf } from '../src/systems/topup';

const z: PassSeason = { id: 's1', name: 'test', from: 1000, to: 1e15 };
const now = 1_800_000_000_000;
describe('🎟 season pass (real money)', () => {
  it('closed for players for now (director 22 Nov): no points, no claims', () => {
    PASS_FLAGS.open = false; const s = startNewGame();
    expect(passAdd(s, z, 'kill', now)).toBe(0); expect((passClaim(s, z, 1, 'f', now) as { refused: string }).refused).toBe('closed');
    PASS_FLAGS.open = true;
  });
  it('50 levels, a free and a premium reward each; looks + comfort + a few diamonds, no gear', () => {
    expect(PASS_FREE.length).toBe(PASS_LEVELS); expect(PASS_PREM.length).toBe(PASS_LEVELS);
    const dia = PASS_PREM.reduce((a, r) => a + (r.dia ?? 0), 0); expect(dia).toBeLessThanOrEqual(200);
    for (const r of [...PASS_FREE, ...PASS_PREM]) for (const it of r.items ?? []) expect(it.id.startsWith('pick_')).toBe(false);
    expect(PASS_PREM.some(r => r.wing === 'x_time') && PASS_PREM.some(r => r.pet === 'fox') && PASS_PREM.some(r => r.plate === 's1')).toBe(true);
    expect(packOf('pass')?.thb).toBe(199);
  });
  it('points come only inside the season, capped a day', () => {
    const s = startNewGame();
    expect(passAdd(s, null, 'kill', now)).toBe(0); expect(passAdd(s, { ...z, to: now - 1 }, 'kill', now)).toBe(0);
    let n = 0; for (let i = 0; i < 1000; i++) n += passAdd(s, z, 'kill', now);
    expect(n).toBe(PASS_DAY_CAP); expect(passAdd(s, z, 'login', now + 86400000)).toBe(30);
  });
  it('claim a reached level once; premium needs the pass; a new season starts over', () => {
    const s = startNewGame(); passOf(s, z).pts = PASS_PER_LV * 20;
    expect(passLevel(passOf(s, z).pts)).toBe(20);
    expect('ok' in passClaim(s, z, 1, 'f', now)).toBe(true);
    expect((passClaim(s, z, 1, 'f', now) as { refused: string }).refused).toBe('claimed');
    expect((passClaim(s, z, 21, 'f', now) as { refused: string }).refused).toBe('locked');
    expect((passClaim(s, z, 20, 'p', now) as { refused: string }).refused).toBe('premium');
    expect(passBuy(s, z)).toBe(true); expect(passBuy(s, z)).toBe(false);
    expect('ok' in passClaim(s, z, 20, 'p', now)).toBe(true);
    expect((s as { pets?: string[] }).pets).toContain('fox');
    expect('ok' in passClaim(s, z, 1, 'p', now)).toBe(true); expect((s as { plateOn?: string }).plateOn).toBe('s1');
    expect(passOf(s, { ...z, id: 's2' }).pts).toBe(0);
  });
});
