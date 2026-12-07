import { describe, it, expect } from 'vitest';
import { newBook, invite, answer, leave, partyOf, sweep, view, bookJson, bookFrom, partyExpBonus, nearFriends, PARTY_MAX, PARTY_IDLE_MS, INVITE_MS, hamAura } from '../src/systems/party';
import { derive } from '../src/systems/stats';
import { startNewGame } from '../src/core/save';
import { handlers, useMem, newMem } from '../src/server/handlers';
import { STAGES } from '../src/world/stages';

const ok = (r: unknown) => !!r && typeof r === 'object' && 'ok' in (r as object);
const why = (r: unknown) => (r as { refused?: string }).refused ?? null;

describe('👥 party: invite, answer, leave, kick', () => {
  it('the leader invites, the friend joins; up to 4; only the leader invites; nobody joins two parties', () => {
    const b = newBook();
    expect(ok(invite(b, 'a', 'b', 0))).toBe(true);
    expect(partyOf(b, 'a')?.members).toEqual(['a']);           // (a party of one waits for the answer)
    expect(ok(answer(b, 'b', true, 10))).toBe(true);
    expect(partyOf(b, 'b')?.members).toEqual(['a', 'b']);
    expect(why(invite(b, 'b', 'c', 20))).toBe('leader');
    invite(b, 'a', 'c', 20); answer(b, 'c', true, 21); invite(b, 'a', 'd', 22); answer(b, 'd', true, 23);
    expect(partyOf(b, 'a')?.members.length).toBe(PARTY_MAX);
    expect(why(invite(b, 'a', 'e', 30))).toBe('full');
    const b2 = newBook(); invite(b2, 'x', 'y', 0); answer(b2, 'y', true, 1);
    expect(why(invite(b2, 'x', 'x', 2))).toBe('self');
    expect(why(invite(b, 'a', 'b', 50))).toBe('busy');
  });
  it('an invite runs out; saying no breaks up the waiting party of one', () => {
    const b = newBook(); invite(b, 'a', 'b', 0);
    expect(why(answer(b, 'b', true, INVITE_MS + 1))).toBe('gone');
    invite(b, 'a', 'b', 0); answer(b, 'b', false, 5);
    expect(partyOf(b, 'a')).toBeNull();
  });
  it('a leaving leader hands over; a party left with one member is broken up; only the leader kicks', () => {
    const b = newBook(); invite(b, 'a', 'b', 0); answer(b, 'b', true, 1); invite(b, 'a', 'c', 2); answer(b, 'c', true, 3);
    expect(why(leave(b, 'c', 'b'))).toBe('leader');
    leave(b, 'a'); expect(partyOf(b, 'b')?.leader).toBe('b');
    expect(ok(leave(b, 'c', 'b'))).toBe(true);
    expect(partyOf(b, 'b')).toBeNull(); expect(partyOf(b, 'c')).toBeNull();
  });
  it('members gone long ago leave by themselves; the book survives a restart', () => {
    const b = newBook(); invite(b, 'a', 'b', 0); answer(b, 'b', true, 1); invite(b, 'a', 'c', 2); answer(b, 'c', true, 3);
    const now = PARTY_IDLE_MS + 1000;
    b.info.set('a', { name: 'เอ', lv: 10, room: 'm5', seen: now }); b.info.set('b', { name: 'บี', lv: 9, room: 'm5', seen: now }); b.info.set('c', { name: 'ซี', lv: 8, room: '', seen: 0 });
    const out = sweep(b, now); expect(out.map(o => o.who)).toEqual(['c']);
    const b2 = bookFrom(JSON.parse(JSON.stringify(bookJson(b))));
    expect(view(b2, partyOf(b2, 'b'))?.members.map(m => m.name)).toEqual(['เอ', 'บี']);
  });
});

describe('👥 party EXP bonus: friends near (counted by the map room), on your own kills only', () => {
  it('+10 / +15 / +20%', () => {
    expect([0, 1, 2, 3, 9].map(partyExpBonus)).toEqual([0, 10, 15, 20, 20]);
    expect(nearFriends(['a', 'b', 'c'], 'a', ['b', 'x'])).toBe(1);
  });
  it('a kill with 2 friends near gives 15% more EXP; the count runs out after 30 s', () => {
    const mob = STAGES[0].land.mobs[0], args = (sid: number) => ({ sid, kind: mob.kind, key: mob.key, name: mob.name, size: mob.size, boss: false, share: 1, n: 1 });
    const m = newMem(); useMem(m); const s = startNewGame(); s.level = 5;
    const plain = handlers.kill(s, args(11), { now: 1000, rnd: () => 0.5 }) as { exp: number; partyExp: number };
    expect(plain.partyExp).toBe(0);
    m.pnear = 2; m.pnearT = 1000;
    const r = handlers.kill(s, args(12), { now: 2000, rnd: () => 0.5 }) as { exp: number; partyExp: number };
    expect(r.partyExp).toBe(Math.round(r.exp * 0.15));
    const late = handlers.kill(s, args(13), { now: 40000, rnd: () => 0.5 }) as { partyExp: number };
    expect(late.partyExp).toBe(0);
  });
  it('🔨 a hammer near: +10% more EXP on top (the room says so), and the DEF / boss damage in derive', () => {
    const mob = STAGES[0].land.mobs[0], args = (sid: number) => ({ sid, kind: mob.kind, key: mob.key, name: mob.name, size: mob.size, boss: false, share: 1, n: 1 });
    const m = newMem(); useMem(m); const s = startNewGame(); s.level = 5;
    m.pnear = 1; m.pham = true; m.pnearT = 1000;
    const r = handlers.kill(s, args(21), { now: 2000, rnd: () => 0.5 }) as { exp: number; partyExp: number };
    expect(r.partyExp).toBe(Math.round(r.exp * 0.2));
    const d0 = derive(s); hamAura.until = Date.now() + 30000; const d1 = derive(s); hamAura.until = 0;
    expect(d1.bossDmg - d0.bossDmg).toBeCloseTo(0.1); expect(d1.def).toBeGreaterThan(d0.def);
  });
});

import { pvpDamage } from '../src/systems/pvp';
import { setBonus, fxText } from '../src/data/sets';
describe('❄ the frost set: damage taken −5% / −10% (monsters and PvP)', () => {
  it('2 pieces 5%, 3 pieces 10%; PvP hits land softer', () => {
    expect(setBonus(['frost', 'frost']).dr).toBe(5); expect(setBonus(['frost', 'frost', 'frost']).dr).toBe(10);
    expect(fxText({ dr: 10 })).toBe('ลดดาเมจที่โดน 10%');
    const a = { pw: 1000, cls: 'sword' }, b = { pw: 1000, hp: 10000, cls: 'mage' }, o = { skill: false, dist: 50, crit: false };
    expect(pvpDamage(a, { ...b, dr: 0.1 }, o)).toBe(Math.round(pvpDamage(a, b, o) * 0.9));
  });
});
