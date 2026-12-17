import { describe, it, expect } from 'vitest';
import { takeMove } from '../src/core/moveIn';
// the same packing as public/move.js (the old address)
const pack = (p: unknown) => '#mig=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(p)))));
const store = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const A = { id: 'guest1', token: 'tok1', rev: 7, name: 'ปลาชะโด' };

describe('🔗 moving from the old address keeps a guest hero (24 Nov)', () => {
  it('a new device here takes the moved account (rev 0: the server save loads), Thai names survive', () => {
    const s = store(); expect(takeMove(pack({ a: A, lang: 'th' }), s)).toBe('took');
    expect(JSON.parse(s.m.get('mc_cloud')!)).toEqual({ ...A, rev: 0 }); expect(s.m.get('lang')).toBe('th');
  });
  it('the same account already here: nothing changes', () => {
    const s = store({ mc_cloud: JSON.stringify({ ...A, rev: 9 }) }); expect(takeMove(pack({ a: A }), s)).toBe('same');
    expect(JSON.parse(s.m.get('mc_cloud')!).rev).toBe(9);
  });
  it('a device that already plays another hero here keeps it; the moved one is in "heroes played before"', () => {
    const s = store({ mc_cloud: JSON.stringify({ id: 'g2', token: 't2', rev: 3, google: true }), eldergrove_save_v1: '{}' });
    expect(takeMove(pack({ a: A, h: { name: 'ปลาชะโด', level: 22 } }), s)).toBe('kept');
    expect(JSON.parse(s.m.get('mc_cloud')!).id).toBe('g2');
    const prev = JSON.parse(s.m.get('mc_cloud_prev')!); expect(prev[0].acc.id).toBe('guest1'); expect(prev[0].hero.level).toBe(22);
  });
  it('a broken or missing link changes nothing', () => {
    const s = store(); expect(takeMove('#mig=%%%bad', s)).toBe('none'); expect(takeMove('', s)).toBe('none'); expect(s.m.size).toBe(0);
  });
});
