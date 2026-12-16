import { it, expect } from 'vitest';
import { dailyEv, pickWbEv, WB_EV_3, isDaily } from '../src/systems/worldBoss';
import { ctView, useClassTicket, CT_RESET_AT, CT_WEEK } from '../src/systems/classTicket';
import { newGameState } from '../src/core/state';

// 🔄 (director 16 Dec 22:00) today's daily boss starts over (new id = full HP, empty board) and runs to 03:00; the class
// change cooldown is reset for every change made before the reset
const at = (s: string) => Date.parse(s);
it('16 Dec: a new daily boss id, open until 03:00, then the 17th is the usual 20:00-00:00', () => {
  const e = dailyEv(at('2026-12-16T22:10:00+07:00'));
  expect(e.id).toBe('wbd20803r'); expect(isDaily(e.id)).toBe(true); expect(e.to).toBe(at('2026-12-17T03:00:00+07:00')); expect(e.hp).toBe(1e9);
  expect(dailyEv(at('2026-12-17T02:59:00+07:00')).id).toBe('wbd20803r');
  const n = dailyEv(at('2026-12-17T04:30:00+07:00')); expect(n.id).toBe('wbd20804'); expect(n.from).toBe(at('2026-12-17T20:00:00+07:00')); expect(n.to).toBe(at('2026-12-18T00:00:00+07:00'));
  expect(pickWbEv(WB_EV_3, at('2026-12-16T22:10:00+07:00'))?.id).toBe('wbd20803r');   // (the big round 3 starts the 18th: no overlap)
  expect(dailyEv(at('2026-12-15T21:00:00+07:00')).id).toBe('wbd20802');   // (other days untouched)
});
it('class change: a change before the reset no longer waits; one after it waits the week; diamonds still paid', () => {
  const mk = (t: number) => { const s = newGameState() as ReturnType<typeof newGameState> & Record<string, any>; s.level = 100; s.cls = 'mage'; s.tier = 4; s.useTier = 4; s.diamonds = 1000; s.ctPass = 1; s.clsT = { at: t, from: 'archer', to: 'mage' }; return s; };
  const now = CT_RESET_AT + 3600e3;
  const old = mk(CT_RESET_AT - 864e5); expect(ctView(old, now).can).toBe(true);
  expect(useClassTicket(old, 'assassin', now)).toMatchObject({ ok: true }); expect(old.diamonds).toBe(700);
  expect(ctView(old, now + 1000).why).toBe('week'); expect(ctView(old, now + CT_WEEK + 1000).can).toBe(true);
  const fresh = mk(CT_RESET_AT + 60e3); expect(ctView(fresh, now).why).toBe('week');
});
