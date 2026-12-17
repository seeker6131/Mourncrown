import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem, DIS_NET_SKIP } from '../src/systems/inventory';
import { useClassTicket, ctView, CT_PRICE, CT_WEEK } from '../src/systems/classTicket';
import { pointsSpent, resetPoints, splitPassives } from '../src/systems/passives';
import { createChar, switchChar } from '../src/systems/chars';
import type { GameState } from '../src/core/state';
type S = GameState & { diamonds?: number; passive?: Record<string, number>; pUnl?: string[]; alts?: Record<string, Record<string, unknown>> };
const T0 = Date.UTC(2026, 11, 20, 12);   // (after the 16 Dec cooldown reset — a change before it no longer waits)
function hero(): S {
  const s = startNewGame() as S; s.level = 60; s.cls = 'sword'; s.tier = 3; s.useTier = 3; s.diamonds = 1000; s.skillPts = 2;
  s.skillLv = { s3_charge: 4, s3_valor: 3 }; s.passive = { ps_might: 3, ps_fury: 2 }; s.pUnl = ['ps_fury', 'ps_pierce'];
  addItem(s, 'flame_saber', 1, 7, { rar: 3, aff: [{ k: 'atk', v: 20 }, { k: 'crit', v: 4 }, { k: 'leech', v: 2 }] });
  s.equip.weapon = s.inventory[s.inventory.length - 1].uid;
  return s;
}
it('📜 class ticket: level / form / items stay, every point back, form passives carried — weapons untouched', () => {
  const s = hero(), spent = pointsSpent(s), pts = s.skillPts, inv = JSON.stringify(s.inventory), eq = { ...s.equip };
  expect(spent).toBeGreaterThan(0);
  const r = useClassTicket(s, 'mage', T0) as { ok: true; refund: number };
  expect(r).toEqual({ ok: true, refund: spent, gift: false });
  expect(s).toMatchObject({ cls: 'mage', tier: 3, level: 60, diamonds: 1000 - CT_PRICE, skillPts: pts + spent, skillLv: {} });
  expect(Object.keys(s.passive ?? {})).toEqual([]);
  expect(s.pUnl).toEqual(expect.arrayContaining(['ps_fury', 'ps_pierce', 'pm_flow', 'pm_echo']));   // (forms 2 and 3 unlocked again, free)
  expect(s.pUnl).not.toContain('pm_mshield');
  expect(JSON.stringify(s.inventory)).toBe(inv); expect(s.equip).toEqual(eq);   // (director: the weapon is the player's choice)
  expect(DIS_NET_SKIP.has('classTicket')).toBe(true);   // (the VIP dismantle net never runs on it)
});
it('📜 refusals: villager, same class, no diamonds, once a week', () => {
  const v = startNewGame() as S; v.diamonds = 999; expect(useClassTicket(v, 'mage', T0)).toEqual({ refused: 'novice' });
  const s = hero(); expect(useClassTicket(s, 'sword', T0)).toEqual({ refused: 'same' });
  expect(useClassTicket(s, 'pirate', T0)).toEqual({ refused: 'bad' });
  s.diamonds = CT_PRICE - 1; expect(useClassTicket(s, 'mage', T0)).toEqual({ refused: 'diamonds' }); expect(s.cls).toBe('sword');
  s.diamonds = 1000; expect('ok' in useClassTicket(s, 'mage', T0)).toBe(true);
  (s as S & { ctPass?: number }).ctPass = 1;   // (the 10 Dec one-time pass already spent)
  expect(useClassTicket(s, 'archer', T0 + CT_WEEK - 1000)).toEqual({ refused: 'week' });
  expect(ctView(s, T0 + CT_WEEK - 1000).why).toBe('week');
  expect(s.diamonds).toBe(1000 - CT_PRICE);
  expect('ok' in useClassTicket(s, 'archer', T0 + CT_WEEK + 1)).toBe(true);
  expect(s.diamonds).toBe(1000 - 2 * CT_PRICE);
});
it('🐞 passive levels belong to one character: split by class once; a reset takes back only its own', () => {
  const s = hero(); s.name = 'A'; createChar(s, 'B'); const alt = s.alts!['2']; alt.cls = 'archer'; alt.tier = 2; delete alt.passive;
  s.passive = { ps_might: 3, pa_eye: 4 }; delete (s as { pSplit?: number }).pSplit;   // (a save from before the fix: the account's one map)
  expect(pointsSpent(s)).toBe(5 + 3);   // (its own skills 3+2 and ps_might 1+1+1 — never the archer's)
  const before = s.skillPts, r = resetPoints(s) as { ok: true; back: number };
  expect(r.back).toBe(8); expect(s.skillPts).toBe(before + 8);
  expect(s.passive).toEqual({}); expect(alt.passive).toEqual({ pa_eye: 4 });   // (the archer's went to the archer)
  switchChar(s, 2); expect(s.cls).toBe('archer'); expect(s.passive).toEqual({ pa_eye: 4 });
  switchChar(s, 1); expect(s.cls).toBe('sword'); expect(s.passive).toEqual({});
  const n = startNewGame() as S; n.passive = { ps_might: 1 }; splitPassives(n); expect(n.passive).toEqual({ ps_might: 1 });   // (no other characters: nothing moves)
});
it('📜 the server: only in the village (never in the Golden Temple, a dungeon or on a map)', async () => {
  const { handlers, newMem, useMem } = await import('../src/server/handlers');
  useMem(newMem()); const c = { now: T0, rnd: () => 0.5 };
  const s = hero(); s.level = 60;
  handlers.enterMap(s, { n: 5 }, c);
  expect(handlers.classTicket(s, { cls: 'mage' }, c)).toEqual({ refused: 'away' }); expect(s.cls).toBe('sword');
  handlers.enterMap(s, { n: 0 }, c);
  expect('ok' in handlers.classTicket(s, { cls: 'mage' }, c)).toBe(true); expect(s.cls).toBe('mage');
});
