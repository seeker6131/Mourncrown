// 💎 The skin gacha (director 24 Nov): the guarantees always hold, the tickets add up and buy a skin, a duplicate turns into
// tickets, diamonds are spent only by the server's roll, a skin is worn only by its own class.
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { sgRoll, sgSpark, skinWear, skinOn, sgView, SG_RATE, SG_PRICE, SG_PRICE10, SG_SPARK, SG_TICKET_DUP } from '../src/systems/skinGacha';

const hero = (dia = 1e6) => { const s = startNewGame(); s.cls = 'sword'; (s as { diamonds?: number }).diamonds = dia; return s; };
const never = () => 0.999999;   // (the worst luck every roll: only the guarantees give a skin)

it('the guarantees hold with the worst luck: SL by roll 50, Limited by roll 120', () => {
  const s = hero(); let firstSl = 0, firstLt = 0;
  for (let i = 1; i <= SG_RATE.lt.hard; i++) {
    const r = sgRoll(s, 'sword', 1, never); if (typeof r === 'string') throw new Error(r);
    if (r.prizes[0].tier === 'sl' && !firstSl) firstSl = i;
    if (r.prizes[0].tier === 'lt' && !firstLt) firstLt = i;
  }
  expect(firstSl).toBeGreaterThan(0); expect(firstSl).toBeLessThanOrEqual(SG_RATE.sl.hard);
  expect(firstLt).toBeGreaterThan(SG_RATE.lt.soft); expect(firstLt).toBeLessThanOrEqual(SG_RATE.lt.hard);
  expect((s as { skins?: string[] }).skins).toEqual(expect.arrayContaining(['sk_s_sl2', 'sk_s_lt2']));
});

it('costs diamonds, 10 rolls at the 10-price, refuses without diamonds or for an unknown class', () => {
  const s = hero(SG_PRICE10 + SG_PRICE - 1);
  expect(sgRoll(s, 'sword', 10, never)).toMatchObject({ cost: SG_PRICE10 });
  expect((s as { diamonds?: number }).diamonds).toBe(SG_PRICE - 1);
  expect(sgRoll(s, 'sword', 1, never)).toBe('diamonds');
  expect(sgRoll(s, 'novice', 1, never)).toBe('cls');
  expect(sgRoll(s, 'sword', 3, never)).toBe('n');
});

it('every roll is a ticket, a duplicate gives tickets, tickets buy a skin outright', () => {
  const s = hero();
  sgRoll(s, 'sword', 1, () => 0); expect(sgView(s, 'sword').tickets).toBe(1);   // (0 = the best luck: a Limited)
  sgRoll(s, 'sword', 1, () => 0); expect(sgView(s, 'sword').tickets).toBe(2 + SG_TICKET_DUP.lt);
  expect(sgSpark(s, 'sk_a_lt2')).toBe('tickets');
  sgView(s, 'archer'); (s as unknown as { sg: { tickets: number } }).sg.tickets = SG_SPARK.sl;   // (enough saved up)
  expect(sgSpark(s, 'sk_a_sl2')).toMatchObject({ ok: true });
  expect(sgSpark(s, 'sk_a_sl2')).toBe('owned'); expect(sgView(s, 'archer').tickets).toBe(0);
});

it('the counters are per class and a skin is worn only by its own class', () => {
  const s = hero();
  for (let i = 0; i < 20; i++) sgRoll(s, 'sword', 1, never);
  expect(sgView(s, 'sword').sl.left).toBe(SG_RATE.sl.hard - 20);
  expect(sgView(s, 'mage').sl.left).toBe(SG_RATE.sl.hard);
  expect(skinWear(s, 'sword', 'sk_s_sl2')).toBe('owned');
  sgRoll(s, 'sword', 1, () => 0);
  expect(skinWear(s, 'sword', 'sk_s_lt2')).toBe(true); expect(skinOn(s)).toBe('sk_s_lt2');
  expect(skinWear(s, 'archer', 'sk_s_lt2')).toBe('skin');
  s.cls = 'archer'; expect(skinOn(s)).toBeNull();   // (another class: its own skin or none)
});

it('closed to players until the director opens it: the server refuses rolls and spark for everyone but the admin', async () => {
  const { handlers } = await import('../src/server/handlers');
  const { SKIN_OPEN } = await import('../src/systems/skinGacha');
  const s = hero(), ctx = (admin: boolean) => ({ now: Date.now(), rnd: never, admin }) as never;
  const r = handlers.sgRoll(s, { cls: 'sword', n: 1 }, ctx(false)) as { refused?: string };
  if (!SKIN_OPEN) { expect(r.refused).toBe('closed'); expect((handlers.sgSpark(s, { id: 'sk_s_sl2' }, ctx(false)) as { refused?: string }).refused).toBe('closed'); }
  expect((handlers.sgRoll(s, { cls: 'sword', n: 1 }, ctx(true)) as { refused?: string }).refused).toBeUndefined();
});
