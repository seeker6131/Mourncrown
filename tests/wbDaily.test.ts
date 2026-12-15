import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { dailyEv, pickWbEv, giveWb, isDaily, rankReward, WBD, WB_EV_3, WB_EV_NEXT, wbOpen } from '../src/systems/worldBoss';
import { mailOf } from '../src/systems/mail';
import { titlesOf } from '../src/data/achievements';
import { ITEMS } from '../src/data/items';

const T = (s: string) => Date.parse(s + '+07:00');

describe('🌅 the daily world boss', () => {
  it('opens 20:00-00:00 Bangkok every day, stays today\'s until an hour after it ends', () => {
    const e = dailyEv(T('2026-12-16T10:00:00'));
    expect(e.from).toBe(T('2026-12-16T20:00:00')); expect(e.to).toBe(T('2026-12-17T00:00:00')); expect(e.daily).toBe(true); expect(isDaily(e.id)).toBe(true);
    expect(dailyEv(T('2026-12-17T00:59:00')).id).toBe(e.id);
    const n = dailyEv(T('2026-12-17T01:01:00')); expect(n.from).toBe(T('2026-12-17T20:00:00')); expect(n.id).not.toBe(e.id);
    expect(wbOpen(e, T('2026-12-16T20:10:00'))).toBe(true); expect(wbOpen(e, T('2026-12-17T00:01:00'))).toBe(false);
    expect(WBD.h).toBe(20);
  });
  it('the big rounds come first: running, paying out, or when the daily would overlap them', () => {
    expect(pickWbEv(WB_EV_NEXT, T('2026-12-15T19:30:00'))?.id).toBe('wb2');   // (wb2's hour of payouts)
    expect(pickWbEv(WB_EV_3, T('2026-12-15T20:00:00'))?.daily).toBe(true);   // (the first daily boss: 15 Dec 20:00)
    expect(pickWbEv(WB_EV_3, T('2026-12-17T12:00:00'))?.daily).toBe(true);
    expect(pickWbEv(WB_EV_3, T('2026-12-17T22:00:00'))?.daily).toBe(true);
    expect(pickWbEv(WB_EV_3, T('2026-12-18T12:00:00'))?.id).toBe('wb3');   // (18 Dec's daily would overlap wb3 → wb3's countdown)
    expect(pickWbEv(WB_EV_3, T('2026-12-20T20:10:00'))?.id).toBe('wb3');
    expect(pickWbEv(WB_EV_3, T('2026-12-23T19:30:00'))?.id).toBe('wb3');   // (wb3 pays out until 20:00, then the 23rd's daily boss)
    expect(pickWbEv(WB_EV_3, T('2026-12-23T20:00:00'))?.daily).toBe(true);
    expect(pickWbEv(WB_EV_3, T('2026-12-24T12:00:00'))?.daily).toBe(true);
    expect(pickWbEv(null)).toBeNull();
  });
  it('pays the small daily tables once, never titles / wings / goals / the grand prizes', () => {
    const s = newGameState(), id = dailyEv(T('2026-12-16T10:00:00')).id;
    expect(giveWb(s, id, 'rank', 1)).toBe(true); expect(giveWb(s, id, 'rank', 1)).toBe(false);
    expect(giveWb(s, id, 'top', 1)).toBe(false); expect(giveWb(s, id, 'mile', 0)).toBe(false);
    expect(giveWb(s, id, 'kill', 0)).toBe(true); expect(giveWb(s, id, 'last', 0)).toBe(true);
    expect(titlesOf(s).length).toBe(titlesOf(newGameState()).length);
    expect(mailOf(s).some(m => m.loot?.length)).toBe(false);
    expect(mailOf(s).every(m => !(m as { dia?: number }).dia)).toBe(true);
    expect(rankReward(100, true)).toBeTruthy(); expect(rankReward(101, true)).toBeNull();
    for (let r = 1; r <= 100; r++) for (const it of rankReward(r, true)!.gift.items ?? []) expect(ITEMS[it.id], it.id).toBeTruthy();
    expect(giveWb(s, dailyEv(T('2026-12-17T10:00:00')).id, 'rank', 2)).toBe(true);   // (a new day: a new letter)
  });
});

// (director 15 Dec: "the daily boss pays very well — but under the weekly boss") every daily rank pays less gold than the weekly's
import { WB_RANKS as WR, WBD_RANKS as DR } from '../src/systems/worldBoss';
it('the daily boss pays under the weekly boss at every rank', () => {
  for (const d of DR) for (let r = d.lo; r <= d.hi; r++) { const w = WR.find(x => r >= x.lo && r <= x.hi)!; expect(d.r.gift.gold ?? 0, `rank ${r}`).toBeLessThan(w.r.gift.gold ?? 0); expect(d.r.sl ?? 0).toBe(0); expect(d.r.title).toBeUndefined(); }
});
