// 🏆 The weekly boards: the week turns Monday 00:00 Bangkok, last week's numbers are kept for the payout, a place pays once
// (title for 7 days + a letter), the title is taken back when it runs out; the counters move with kills / levels / battle wins.
import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { weekId, weekEnd, wkOf, wkAdd, wkValue, wkPay, wkExpire } from '../src/systems/weekly';
import { gainExp, expToNext } from '../src/systems/stats';
import { brPay } from '../src/systems/br';
import { titlesOf, titleOf } from '../src/data/achievements';
import { mailOf } from '../src/systems/mail';

const bkk = (iso: string) => Date.parse(iso + '+07:00');
it('weeks start Monday 00:00 Bangkok', () => {
  const sun = bkk('2026-11-29T23:59:00'), mon = bkk('2026-11-30T00:00:00');
  expect(weekId(mon)).toBe(weekId(sun) + 1);
  expect(weekId(bkk('2026-12-06T23:59:59'))).toBe(weekId(mon));
  expect(weekEnd(weekId(sun))).toBe(mon);
});
it('counts levels and battle wins; a new week keeps last week for the payout', () => {
  const s = startNewGame(), t = bkk('2026-11-27T12:00:00');
  gainExp(s, expToNext(1) + expToNext(2));   // (two levels)
  expect(wkOf(s).lv).toBeGreaterThanOrEqual(2);
  brPay(s, { win: true, mvp: false }); expect(wkOf(s).pvp).toBe(1);
  wkAdd(s, 'kills', 5, t); const w = weekId(t);
  wkAdd(s, 'kills', 1, t + 7 * 86400000);   // (next week)
  expect(wkValue(s, w, 'kills')).toBeGreaterThanOrEqual(5); expect(wkValue(s, w + 1, 'kills')).toBe(1);
});
it('a place pays once, the title lasts 7 days and is taken off after', () => {
  const s = startNewGame(), t = bkk('2026-11-30T01:00:00'), w = weekId(t) - 1;
  expect(wkPay(s, w, 'kills', 1, t)).toBe(true); expect(wkPay(s, w, 'kills', 1, t)).toBe(false);
  expect(titlesOf(s)).toContain('wk_kills'); expect(mailOf(s)[0].gold).toBe(100000);
  expect(wkPay(s, w, 'lv', 4, t)).toBe(false);   // (only the top 3)
  (s as { title?: string }).title = 'wk_kills'; expect(titleOf(s)).toContain('นักล่า');
  expect(wkExpire(s, t + 6 * 86400000)).toBe(false);
  expect(wkExpire(s, t + 7 * 86400000)).toBe(true); expect(titlesOf(s)).not.toContain('wk_kills'); expect((s as { title?: string | null }).title).toBeNull();
});
