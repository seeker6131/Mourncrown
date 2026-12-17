import { describe, it, expect } from 'vitest';
import { newGameState } from '../src/core/state';
import { giveWb, topReward, WB_TOP, WB_EV_NEXT } from '../src/systems/worldBoss';
import { titlesOf, SPECIAL_TITLES } from '../src/data/achievements';
import { mailOf } from '../src/systems/mail';
import { plateLook } from '../src/systems/seasonPass';
import { WINGS } from '../src/data/wings';
import { TOK_WINGS } from '../src/data/items';

// 👑 (director 10 Dec) the grand prizes by the whole server's rank
describe('👑 world boss grand prizes', () => {
  it('1: 💎100 + Limited wing + title + rocket · 2: 💎50 + wing + title · 3: wing + title · 4: SL box', () => {
    const r1 = topReward(1)!, r2 = topReward(2)!, r3 = topReward(3)!, r4 = topReward(4)!;
    expect(r1.gift.diamonds).toBe(100); expect(r1.mount).toBe('rocket'); expect(WINGS.find(w => w.id === r1.wing)?.tier).toBe('X');
    expect(r2.gift.diamonds).toBe(50); expect(r2.wing).toBeTruthy(); expect(r2.title).toBeTruthy();
    expect(r3.wing).toBeTruthy(); expect(r3.title).toBeTruthy(); expect(r4.sl).toBe(1);
    expect(topReward(30)).toBeTruthy(); expect(topReward(31)).toBeNull();
    const ws = WB_TOP.map(x => x.r.wing).filter(Boolean), ts = WB_TOP.map(x => x.r.title).filter(Boolean);
    expect(new Set(ws).size).toBe(ws.length); expect(new Set(ts).size).toBe(ts.length);
    for (const t of ts) expect(SPECIAL_TITLES[t!]).toBeTruthy();
  });
  it('the prize wings are never in a box / wheel / deed', () => {
    for (const x of WB_TOP) if (x.r.wing) { expect(WINGS.find(w => w.id === x.r.wing)?.wb).toBe(true); expect(TOK_WINGS).not.toContain(x.r.wing); }
  });
  it('rank 1 pays once: wing worn, rocket, title worn with its grand plate, diamonds in the letter, SL box', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { wings?: string[]; wingOn?: string; mounts?: string[]; title?: string };
    expect(giveWb(s, 'wb2', 'top', 1)).toBe(true); expect(giveWb(s, 'wb2', 'top', 1)).toBe(false);
    expect(s.wings).toContain('x_conq'); expect(s.wingOn).toBe('x_conq'); expect(s.mounts).toContain('rocket');
    expect(titlesOf(s)).toContain('wb2_1'); expect(s.title).toBe('wb2_1'); expect(plateLook(s)).toBe(6);
    const box = mailOf(s); expect(box.some(m => m.diamonds === 100)).toBe(true); expect(box.some(m => m.loot?.[0]?.rar === 5)).toBe(true);
  });
  it('rank 4 / 5: no wing, no plate', () => {
    const s = newGameState() as ReturnType<typeof newGameState> & { wings?: string[] };
    expect(giveWb(s, 'wb2', 'top', 4)).toBe(true); expect(s.wings ?? []).toEqual([]); expect(plateLook(s)).toBe(0);
    expect(giveWb(s, 'wb2', 'top', 7)).toBe(true); expect(titlesOf(s)).toContain('wb2_10');
  });
  it('the next event: 10 Dec 19:00 Bangkok, 5 days', () => {
    expect(new Date(WB_EV_NEXT.from).toISOString()).toBe('2026-12-10T12:00:00.000Z'); expect(WB_EV_NEXT.to - WB_EV_NEXT.from).toBe(5 * 864e5);
  });
});
