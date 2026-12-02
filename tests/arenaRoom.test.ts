import { it, expect, vi, afterEach } from 'vitest';
import { Room, __arenaSet } from '../server/worker';
import { ARENA_PREP_MS, ARENA_FIGHT_MS, ARENA_RESPAWN_MS, ARENA_POT } from '../src/systems/arena';
import { PVP_MIN_HITS, PVP_MAX_HITS } from '../src/systems/pvp';

// the same fake Durable Object world as tests/brRoom.test.ts
function world() {
  const socks: FakeWS[] = [], calls: { path: string; id: string; body: string }[] = [], store = new Map<string, unknown>();
  const state = { getWebSockets: (tag?: string) => socks.filter(w => !w.closed && (!tag || w.att?.id === tag)), acceptWebSocket() {}, waitUntil() {}, storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async (k: string) => store.delete(k), getAlarm: async () => null, setAlarm: async () => undefined } };
  const stat = { pw: 3000, atk: 3000, matk: 3000, def: 100, hp: 6000, crit: 0, iv: 700, cls: 'sword', lv: 50 };
  const env = { PLAYER: { idFromName: (x: string) => x, get: (id: string) => ({ fetch: async (r: Request) => { const u = new URL(r.url); calls.push({ path: u.pathname, id, body: r.method === 'POST' ? await r.text() : '' }); return new Response(JSON.stringify(u.pathname === '/pvpstat' ? stat : {})); } }) } };
  return { socks, calls, store, room: new Room(state as never, env as never) };
}
class FakeWS { att: Record<string, unknown> | undefined; out: Record<string, unknown>[] = []; closed = false;
  send(t: string) { this.out.push(JSON.parse(t)); } serializeAttachment(a: Record<string, unknown>) { this.att = JSON.parse(JSON.stringify(a)); } deserializeAttachment() { return this.att; } close() { this.closed = true; }
  got(t: string) { return this.out.filter(m => m.t === t); } }
afterEach(() => { vi.useRealTimers(); __arenaSet(null); });

it('👑 the Golden Temple event on the server: no hits while getting ready, the room counts KOs, respawn, the end pays everyone and sends them home', async () => {
  const S = Date.UTC(2026, 10, 29, 13, 0); vi.useFakeTimers(); vi.setSystemTime(S); __arenaSet({ start: S, pot: ARENA_POT });
  const w = world(), room = 'm800';
  const join = (id: string) => { const s = new FakeWS(); s.att = { id, room, name: 'P' + id, n: 0, win: 0, chatT: 0, join: S - 60000, bud: 0, budT: S }; w.socks.push(s); return s; };
  const msg = (s: FakeWS, m: Record<string, unknown>) => { s.att!.n = 0; return w.room.webSocketMessage(s as never, JSON.stringify(m)); };
  const pos = (s: FakeWS, x = 500, y = 500) => msg(s, { t: 'p', x, y, d: 0, hp: 100, lv: 50 });
  const a = join('A'), b = join('B'), c = join('C');
  for (const s of [a, b, c]) await pos(s);
  expect(a.got('ascore').length).toBeGreaterThan(0);
  // getting ready: no hits
  vi.setSystemTime(S + 60000); await msg(a, { t: 'pa', to: 'B', k: 'atk' }); expect(b.got('php').length).toBe(0);
  // the fight: A beats B (B keeps saying full HP: the room keeps the real count)
  vi.setSystemTime(S + ARENA_PREP_MS + 1000);
  let hits = 0;
  for (let i = 0; i < 80 && !b.got('pkill').length; i++) { vi.setSystemTime(Date.now() + 800); await pos(b, 510, 500); await pos(c, 900, 900); await msg(a, { t: 'pa', to: 'B', k: 'atk' }); hits = b.got('php').length; }
  expect(b.got('pkill').slice(-1)[0]).toMatchObject({ id: 'B', by: 'A', arena: 1 });
  expect(hits).toBeGreaterThanOrEqual(PVP_MIN_HITS); expect(hits).toBeLessThanOrEqual(PVP_MAX_HITS);   // (never one-shot, never endless: systems/pvp.ts pvpDamage)
  const dmg = b.got('php').map(p => p.dmg as number); expect(Math.max(...dmg)).toBeLessThanOrEqual(6000 / PVP_MIN_HITS + 1);   // (no hit above 1/8 of the HP)
  // the score
  const sc = a.got('ascore').slice(-1)[0] as { rows: { id: string; k: number; d: number }[] };
  expect(sc.rows.find(r => r.id === 'A')).toMatchObject({ k: 1, d: 0 }); expect(sc.rows.find(r => r.id === 'B')).toMatchObject({ k: 0, d: 1 });
  // B is down: cannot hit, cannot be hit again
  const n0 = a.got('php').length; await msg(b, { t: 'pa', to: 'A', k: 'atk' }); expect(a.got('php').length).toBe(n0);
  const n1 = b.got('php').length; vi.setSystemTime(Date.now() + 900); await msg(a, { t: 'pa', to: 'B', k: 'atk' }); expect(b.got('php').length).toBe(n1);
  // back in after 5 s, shielded a moment, then fair game again
  vi.setSystemTime(Date.now() + ARENA_RESPAWN_MS); await msg(b, { t: 'ares' });
  await msg(a, { t: 'pa', to: 'B', k: 'atk' }); expect(b.got('php').length).toBe(n1);   // (the 3 s shield)
  vi.setSystemTime(Date.now() + 3500); await pos(b, 510, 500); await msg(a, { t: 'pa', to: 'B', k: 'atk' }); expect(b.got('php').length).toBe(n1 + 1);
  // the end: the crown, everyone paid by mail (once), everyone sent home
  vi.setSystemTime(S + ARENA_PREP_MS + ARENA_FIGHT_MS + 1000); await pos(a);
  for (let i = 0; i < 10; i++) await Promise.resolve();
  const end = a.got('aend').find(m => m.r) as { champ: { name: string; k: number }; share: number; n: number; home: number };
  expect(end).toMatchObject({ champ: { name: 'PA', k: 1 }, n: 3, home: 1 });
  expect(c.got('aend').filter(m => m.r).length).toBe(1);   // (everyone in the room is told, not only the one who moved)
  const pays = w.calls.filter(q => q.path === '/arenapay'); expect(pays.map(p => p.id).sort()).toEqual(['A', 'B', 'C']);
  const golds = pays.map(p => JSON.parse(p.body).gold as number); expect(golds.reduce((x, y) => x + y, 0)).toBe(ARENA_POT);
  expect(JSON.parse(pays.find(p => p.id === 'A')!.body)).toMatchObject({ champ: true, rank: 1, k: 1 }); expect(JSON.parse(pays.find(p => p.id === 'A')!.body).gold).toBe(Math.max(...golds));
  // after the end: anyone still moving is sent home, nobody is paid twice
  await pos(b); for (let i = 0; i < 10; i++) await Promise.resolve();
  expect(b.got('aend').slice(-1)[0]).toMatchObject({ home: 1 }); expect(w.calls.filter(q => q.path === '/arenapay').length).toBe(3);
});

it('🧪 a test round (prize 0): the score and the end as usual, nobody paid', async () => {
  const S = Date.UTC(2026, 10, 29, 15, 0); vi.useFakeTimers(); vi.setSystemTime(S); __arenaSet({ start: S, pot: 0 });
  const w = world(), room = 'm800';
  const join = (id: string) => { const s = new FakeWS(); s.att = { id, room, name: 'P' + id, n: 0, win: 0, chatT: 0, join: S - 60000, bud: 0, budT: S }; w.socks.push(s); return s; };
  const pos = (s: FakeWS) => { s.att!.n = 0; return w.room.webSocketMessage(s as never, JSON.stringify({ t: 'p', x: 500, y: 500, d: 0, hp: 100, lv: 50 })); };
  const a = join('A'), b = join('B'); await pos(a); await pos(b);
  vi.setSystemTime(S + ARENA_PREP_MS + ARENA_FIGHT_MS + 1000); await pos(a); for (let i = 0; i < 10; i++) await Promise.resolve();
  expect(a.got('aend').find(m => m.r)).toMatchObject({ pot: 0, home: 1 });
  expect(w.calls.filter(q => q.path === '/arenapay').length).toBe(0);
});
