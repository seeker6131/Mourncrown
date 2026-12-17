import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { ptPack, ptUse, ptMark, PT_WAIT_DAYS } from '../src/systems/petTrade';
import { TOK_WINGS, TOK_MOUNTS, ITEMS } from '../src/data/items';
import { WINGS } from '../src/data/wings';
import { tradeFee } from '../src/systems/trade';

type P = ReturnType<typeof newGameState> & { wings?: string[]; wingOn?: string; mounts?: string[]; mount?: string | null };
const day = 864e5, T0 = Date.parse('2026-11-26T00:00:00Z');
const hero = (lv = 30) => { const s = newGameState() as P; s.level = lv; return s; };

describe('📜 wing / mount transfer deeds', () => {
  it('only Legend / SL slot wings and 4 slot mounts — never Limited, box, season', () => {
    expect(TOK_WINGS.length).toBeGreaterThan(0);
    for (const id of TOK_WINGS) { const w = WINGS.find(x => x.id === id)!; expect(['L', 'SL']).toContain(w.tier); expect(w.box).toBeFalsy(); expect(w.season).toBeFalsy(); }
    expect(WINGS.filter(w => (w.tier as string) === 'LT').every(w => !TOK_WINGS.includes(w.id))).toBe(true);
    expect(TOK_MOUNTS).toEqual(['wolf', 'bear', 'stag', 'panther']);
  });
  it('pack → trade → use moves the wing to the new owner', () => {
    const id = TOK_WINGS[0], a = hero(); a.wings = [id]; a.wingOn = id; ptMark(a, 'w', id, T0);
    expect(ptPack(a, 'w', id, T0 + day)).toBe('new');                         // 3-day wait
    const r = ptPack(a, 'w', id, T0 + PT_WAIT_DAYS * day + 1) as { ok: true; item: string };
    expect(r.ok).toBe(true); expect(a.wings).not.toContain(id); expect(a.wingOn).toBe('none');
    const it = a.inventory.find(i => i.id === r.item)!; expect(it).toBeTruthy();
    const b = hero(10); b.inventory.push({ ...it }); const u = ptUse(b, it.uid, T0 + 4 * day) as { ok: true };
    expect(u.ok).toBe(true); expect(b.wings).toContain(id); expect(b.inventory.some(i => i.id === r.item)).toBe(false);
    expect(ptPack(b, 'w', id, T0 + 5 * day)).toBe('lv');                      // Lv30 to pack again
  });
  it('refuses: not owned, untradable mount, low level, already owned deed', () => {
    const s = hero(); expect(ptPack(s, 'm', 'wolf')).toBe('own');
    s.mounts = ['horse' as never]; expect(ptPack(s, 'm', 'horse')).toBe('kind');
    const low = hero(20); low.mounts = ['wolf']; expect(ptPack(low, 'm', 'wolf')).toBe('lv');
    const m = hero(); m.mounts = ['bear']; m.mount = 'bear'; const r = ptPack(m, 'm', 'bear') as { ok: true; item: string };
    expect(r.ok).toBe(true); expect(m.mount).toBeNull();
    m.mounts = ['bear']; const uid = m.inventory.find(i => i.id === r.item)!.uid; expect(ptUse(m, uid)).toBe('owned');
  });
  it('deed trades pay the 10% fee', () => {
    const id = 'tok_m_wolf'; expect(ITEMS[id]?.tok).toEqual({ k: 'm', id: 'wolf' });
    expect(tradeFee({ gold: 1000, items: [{ uid: 1, id, qty: 1 }] } as never)).toBe(100 + 20);
    expect(tradeFee({ gold: 1000, items: [] } as never)).toBe(50);
  });
});
describe('📜 deeds on the market', () => {
  it('a deed has a real market price range (not the 10-gold junk floor)', async () => {
    const { priceRange } = await import('../src/systems/market');
    const r = priceRange({ id: 'tok_m_wolf', qty: 1, upg: 0 } as never, 1); expect(r.max).toBeGreaterThan(100000);
  });
});
