import { it, expect, afterEach } from 'vitest';
import { startNewGame } from '../src/core/save';
import { sgRoll, sgSpark, setSkinEv, sgSync, XMAS_END } from '../src/systems/skinGacha';
import { boxSkins } from '../src/data/skins';
afterEach(() => setSkinEv(null));
const rich = () => { const s = startNewGame() as ReturnType<typeof startNewGame> & { diamonds?: number; skins?: string[] }; s.diamonds = 99999; return s; };
it('🎄 the Christmas box holds only the Christmas Limited; no theme = the usual box', () => {
  expect(boxSkins('sword', 'xmas').map(k => k.id).sort()).toEqual(['sk_s_xm']);   // (director 2 Dec: only the Christmas skin in the Christmas box)
  expect(boxSkins('sword', null).map(k => k.id).sort()).toEqual(['sk_s_lt2', 'sk_s_sl2']);
  expect(boxSkins('mage', 'other').map(k => k.id).sort()).toEqual(['sk_m_lt2', 'sk_m_sl2']);
  expect(XMAS_END).toBe(Date.parse('2026-12-26T00:00:00+07:00'));
});
it('🎄 a roll that hits the Limited during the Christmas box gives the Christmas skin; outside it, the usual one', () => {
  setSkinEv({ id: 'x1', from: 0, to: XMAS_END, theme: 'xmas' });
  const s = rich(); sgSync(s, 'x1');
  const r = sgRoll(s, 'archer', 1, () => 0) as { prizes: { skin?: string; tier?: string }[] };   // (0 = the Limited)
  expect(r.prizes[0]).toMatchObject({ skin: 'sk_a_xm', tier: 'lt' });
  setSkinEv({ id: 'e9', from: 0, to: XMAS_END });
  const t = rich(); sgSync(t, 'e9');
  expect((sgRoll(t, 'archer', 1, () => 0) as { prizes: { skin?: string }[] }).prizes[0].skin).toBe('sk_a_lt2');
});
it('🎄 a Christmas skin is bought with tickets only while the Christmas box runs', () => {
  const s = rich() as ReturnType<typeof rich> & { sg?: { tickets: number } };
  setSkinEv({ id: 'e9', from: 0, to: XMAS_END }); sgSync(s, 'e9'); s.sg!.tickets = 999;
  expect(sgSpark(s, 'sk_m_xm')).toBe('skin');
  setSkinEv({ id: 'x1', from: 0, to: XMAS_END, theme: 'xmas' });
  expect(sgSpark(s, 'sk_m_xm')).toMatchObject({ ok: true, skin: 'sk_m_xm' });
});
it('🚀🎄 the admin account gets the rocket and the 4 Christmas skins (once; nothing worn changes); the rocket is never a deed', async () => {
  const { adminTestGifts } = await import('../src/systems/adminKit');
  const { ptPack } = await import('../src/systems/petTrade');
  const s = rich() as ReturnType<typeof rich> & { mounts?: string[]; skinOn?: object };
  expect(adminTestGifts(s)).toBe(true);
  expect(s.skins).toEqual(expect.arrayContaining(['sk_s_xm', 'sk_a_xm', 'sk_m_xm', 'sk_t_xm'])); expect(s.mounts).toContain('rocket');
  expect(adminTestGifts(s)).toBe(false); expect(s.skinOn).toBeUndefined();
  s.level = 100; expect(ptPack(s, 'm', 'rocket')).toBe('kind');
});

it('🎄 the Christmas box: no SL ever, the Christmas skin sure within 30, its own prizes (gold 10k, a dungeon ticket…)', async () => {
  const { SG_RATE_XMAS } = await import('../src/systems/skinGacha');
  setSkinEv({ id: 'x2', from: 0, to: XMAS_END, theme: 'xmas' });
  const s = rich() as ReturnType<typeof rich> & { skins?: string[] }; sgSync(s, 'x2');
  let got = 0, sl = 0; const items = new Set<string>(); let gold = 0;
  for (let i = 0; i < SG_RATE_XMAS.hard; i++) { const r = sgRoll(s, 'mage', 1, () => 0.999) as { prizes: { skin?: string; tier?: string; item?: { id: string }; gold?: number }[] };
    for (const p of r.prizes) { if (p.skin === 'sk_m_xm') got++; if (p.tier === 'sl') sl++; if (p.item) items.add(p.item.id); if (p.gold) gold = p.gold; } if (got) break; }
  expect(got).toBe(1); expect(sl).toBe(0);
  let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 200; i++) { const r = sgRoll(s, 'sword', 1, rnd) as { prizes: { item?: { id: string }; gold?: number; tier?: string }[] }; for (const p of r.prizes) { if (p.item) items.add(p.item.id); if (p.gold) gold = p.gold; if (p.tier === 'sl') sl++; } }
  expect(sl).toBe(0); expect(items.has('dng_ticket')).toBe(true); expect(gold).toBe(10000);
});
