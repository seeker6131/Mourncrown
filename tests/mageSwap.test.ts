import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { derive, skillCd } from '../src/systems/stats';

describe('🔮 mage: attack speed → cooldown cut, life steal → mana steal (player request 13 Dec)', () => {
  const mk = (cls: string) => { const s = startNewGame(); s.cls = cls as never; s.level = 50;
    s.inventory.push({ uid: 7001, id: 'iron_sword', qty: 1, upg: 0, rar: 3, aff: [{ k: 'aspd', v: 20 }, { k: 'leech', v: 5 }] } as never); s.equip.weapon = 7001; return s; };
  it('the mage gets mana steal and a cooldown cut; others keep life steal and the old cooldown rule', () => {
    const m = mk('mage'), w = mk('sword'), dm = derive(m), dw = derive(w);
    expect(dm.leech).toBe(0); expect(dm.mleech).toBeGreaterThan(0); expect(dm.aspdCdr).toBeGreaterThanOrEqual(20);
    expect(dw.mleech).toBe(0); expect(dw.leech).toBeGreaterThan(0); expect(dw.aspdCdr).toBe(0);
    expect(skillCd(m, { cooldown: 10000 })).toBeLessThanOrEqual(8000);
    expect(skillCd(m, { cooldown: 10000 })).toBeGreaterThanOrEqual(6000);   // (at most -40%)
  });
});
