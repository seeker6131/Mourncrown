import { describe, it, expect } from 'vitest';
import { newBook, lobbyMake, lobbyJoin, lobbySet, lobbyStart, invite, answer, leave, view } from '../src/systems/party';

describe('team room (lobby)', () => {
  it('make → room number, join by number, the leader picks the stage', () => {
    const b = newBook(), now = 1e12;
    const r = lobbyMake(b, 'A', 562, now, () => 0.5); expect('ok' in r).toBe(true);
    const code = view(b, b.parties.values().next().value)!.lobby!.code; expect(code).toMatch(/^\d{4}$/);
    expect(lobbyJoin(b, 'B', '0000')).toEqual({ refused: 'code' });
    expect('ok' in lobbyJoin(b, 'B', code)).toBe(true);
    expect(lobbySet(b, 'B', { n: 563 })).toEqual({ refused: 'leader' });
    expect('ok' in lobbySet(b, 'A', { n: 563 })).toBe(true);
    expect(lobbySet(b, 'A', { n: 9 })).toEqual({ refused: 'map' });
    lobbySet(b, 'B', { fk: 'kn<script>' }); expect(view(b, b.parties.values().next().value)!.lobby!.fk.B).toBe('knscript');
  });
  it('the leader starts at once (no ready needed), 2+ heroes, leader only', () => {
    const b = newBook(), now = 1e12;
    lobbyMake(b, 'A', 561, now, () => 0.1);
    expect(lobbyStart(b, 'A')).toEqual({ refused: 'few' });
    const code = [...b.parties.values()][0].lobby!.code; lobbyJoin(b, 'B', code);
    expect(lobbyStart(b, 'B')).toEqual({ refused: 'leader' });
    const r = lobbyStart(b, 'A'); expect('ok' in r && r.n).toBe(561);
  });
  it('an invite joins the room; a full room / someone in another party is refused', () => {
    const b = newBook(), now = 1e12;
    lobbyMake(b, 'A', 561, now); invite(b, 'A', 'B', now); answer(b, 'B', true, now);
    expect([...b.parties.values()][0].members).toEqual(['A', 'B']);
    const code = [...b.parties.values()][0].lobby!.code;
    lobbyJoin(b, 'C', code); lobbyJoin(b, 'D', code); expect(lobbyJoin(b, 'E', code)).toEqual({ refused: 'full' });
    lobbyMake(b, 'X', 561, now); expect(lobbyJoin(b, 'X', code)).toEqual({ refused: 'inparty' });
    leave(b, 'A'); const p = [...b.parties.values()].find(q => q.members.includes('B'))!; expect(p.leader).toBe('B'); expect(p.lobby?.code).toBe(code);
  });
});
