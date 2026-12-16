import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { newGameState } from '../src/core/state';
import { useClassTicket } from '../src/systems/classTicket';
import { asnWelcome, ASN_SKIN } from '../src/systems/assassin';
import { derive, ASN_TANK } from '../src/systems/stats';
import { hamAura } from '../src/systems/party';
import { FORM_LEVEL, type ClassId } from '../src/data/classes';
import type { GameState } from '../src/core/state';
type S = GameState & { diamonds?: number; skins?: string[]; skinOn?: Record<string, string>; asnGift?: number };
const T0 = Date.UTC(2026, 11, 16, 17);   // (17 Dec 00:00 Bangkok: after the 16 Dec cooldown reset, the one-time pass still open)

// 🗡 director 10 Dec: "a free skin for whoever moves to the assassin" — once, worn at once, never a second copy
it('🗡 the welcome skin: given once on the class ticket, worn, never twice', () => {
  const s = startNewGame() as S; s.level = 60; s.cls = 'sword'; s.tier = 3; s.useTier = 3; s.diamonds = 1000;
  const r = useClassTicket(s, 'assassin', T0) as { ok: true; gift: boolean };
  expect(r.ok).toBe(true); expect(r.gift).toBe(true);
  expect(s.skins).toEqual([ASN_SKIN]); expect(s.skinOn?.assassin).toBe(ASN_SKIN); expect(s.asnGift).toBe(T0);
  expect(asnWelcome(s)).toBe(false); expect(s.skins).toEqual([ASN_SKIN]);
  // away and back: no second skin
  s.cls = 'mage'; s.skins = []; expect(asnWelcome(s)).toBe(false);
  s.cls = 'assassin'; expect(asnWelcome(s)).toBe(false); expect(s.skins).toEqual([]);
  const v = startNewGame() as S; expect(asnWelcome(v)).toBe(false);   // (a villager gets nothing)
});

// thin body, harder hits, faster; with a tank in the party (ham) much tougher
it('🗡 assassin: more ATK / crit / speed than the sword, less HP / DEF; tank party adds HP and DEF', () => {
  for (const tier of [2, 3, 4]) {
    const mk = (cls: ClassId, ham = false) => { const s = newGameState() as S & { cls: ClassId; tier: number; useTier: number; ham?: boolean };
      s.level = FORM_LEVEL[tier]; s.cls = cls; s.tier = tier; s.useTier = tier; hamAura.until = ham ? Date.now() + 60000 : 0; const d = derive(s); hamAura.until = 0; return d; };
    const sw = mk('sword'), n = mk('assassin'), nt = mk('assassin', true);
    expect(n.atk).toBeGreaterThan(sw.atk); expect(n.crit).toBeGreaterThan(sw.crit);
    expect(n.attackInterval).toBeLessThan(sw.attackInterval); expect(n.critMul).toBeGreaterThan(sw.critMul);
    expect(n.maxHp).toBeLessThan(sw.maxHp); expect(n.def).toBeLessThan(sw.def);
    expect(nt.maxHp).toBeGreaterThan(n.maxHp); expect(nt.def).toBeGreaterThan(n.def);
  }
  expect(ASN_TANK.hp).toBeGreaterThan(0);
});

// 🗡 10 Dec audit: every assassin passive really raises its number; the skin box refuses the assassin before any diamond
it('🗡 assassin passives apply in derive (ATK, crit, speed, evade, crit dmg, pierce, boss dmg)', async () => {
  const { sgRoll } = await import('../src/systems/skinGacha');
  const mk = () => { const s = newGameState() as S & { passive?: Record<string, number>; pUnl?: string[] }; s.level = 90; s.cls = 'assassin'; s.tier = 4; s.useTier = 4; return s; };
  const base = derive(mk());
  const w = (p: Record<string, number>) => { const s = mk(); s.passive = p; s.pUnl = Object.keys(p).filter(k => ['pn_step', 'pn_vein', 'pn_pierce', 'pn_reaper'].includes(k)); return derive(s); };
  expect(w({ pn_blade: 5 }).atk).toBeGreaterThan(base.atk);
  expect(w({ pn_vital: 5 }).crit).toBeGreaterThan(base.crit);
  expect(w({ pn_swift: 5 }).attackInterval).toBeLessThan(base.attackInterval);
  expect(w({ pn_shadow: 5 }).critMul).toBeGreaterThan(base.critMul);   // (16 Dec: dodge out — กายเงา gives crit damage, ก้าวเงา became เงาอมตะ)
  expect(w({ pn_step: 5 }).evade).toBeGreaterThan(base.evade);   // (16 Dec evening: dodge back in place of เงาอมตะ)
  expect(w({ pn_vein: 5 }).critMul).toBeGreaterThan(base.critMul);
  expect(w({ pn_pierce: 5 }).pierce).toBeGreaterThan(base.pierce);
  expect(w({ pn_reaper: 5 }).bossDmg).toBeGreaterThan(base.bossDmg);
  const s = mk(); s.diamonds = 5000;
  expect(sgRoll(s, 'assassin', 1, () => 0)).toBe('cls'); expect(s.diamonds).toBe(5000);
});

// 🗡 director 10 Dec: "more life steal" — the class itself steals life, more each form
it('🗡 assassin life steal grows with the form; the sword has none of it', () => {
  const lv = (cls: ClassId, t: number) => { const s = newGameState() as S & { cls: ClassId; tier: number; useTier: number }; s.level = FORM_LEVEL[t]; s.cls = cls; s.tier = t; s.useTier = t; return derive(s).leech; };
  expect(lv('assassin', 1)).toBeGreaterThan(lv('sword', 1));
  expect(lv('assassin', 4)).toBeGreaterThan(lv('assassin', 1));
  expect(lv('assassin', 4)).toBeLessThanOrEqual(0.3);
});

// 📜 director 10 Dec: "lift the week limit — this once only": a hero who changed this week may change once more (paid), never twice
it('📜 the one-time week pass: once, paid, then the week rule again', () => {
  const s = startNewGame() as S & { clsT?: unknown; ctPass?: number; freeCt?: number }; s.level = 60; s.cls = 'sword'; s.tier = 3; s.useTier = 3; s.diamonds = 1000; s.freeCt = 0;
  expect((useClassTicket(s, 'mage', T0) as { ok?: boolean }).ok).toBe(true); expect(s.diamonds).toBe(700); expect(s.ctPass).toBeUndefined();
  expect((useClassTicket(s, 'assassin', T0 + 3600e3) as { ok?: boolean }).ok).toBe(true); expect(s.diamonds).toBe(400); expect(s.ctPass).toBe(T0 + 3600e3);
  expect(useClassTicket(s, 'sword', T0 + 7200e3)).toEqual({ refused: 'week' }); expect(s.diamonds).toBe(400);
});
