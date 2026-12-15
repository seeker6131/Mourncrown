import { describe, it, expect } from 'vitest';
import { SKILL_BY_ID } from '../src/data/skills';
import { ASN_AMB_MS } from '../src/systems/assassin';

// (bug 15 Dec) the 1.5 s of sure crits after the ambush belongs to n5_vanish only — the lower vanish levels never said so
describe('assassin vanish', () => {
  it('only n5_vanish has the window after the ambush', () => {
    for (const id of ['n2_vanish', 'n3_vanish', 'n4_vanish']) { expect(SKILL_BY_ID[id].stealth?.next ?? 0).toBe(0); expect(SKILL_BY_ID[id].desc).not.toContain('1.5 วินาทีหลัง'); }
    expect(SKILL_BY_ID.n5_vanish.stealth?.next).toBe(ASN_AMB_MS);
    expect(SKILL_BY_ID.n5_vanish.desc).toContain(`${ASN_AMB_MS / 1000} วินาทีหลัง`);
  });
  it('the ambush % in the text = amb', () => {
    for (const id of ['n2_vanish', 'n3_vanish', 'n4_vanish', 'n5_vanish']) { const q = SKILL_BY_ID[id]; expect(q.desc).toContain(`แรงขึ้น ${Math.round(q.stealth!.amb * 100)}%`); }
  });
});
