import { FPK_GATE as FPK_GATE_T } from '../src/systems/fpk';
FPK_GATE_T.closed = false;   // (the map's own rules — it is closed for players since 2 Dec: tests/fpk.test.ts checks the gate)
import { it, expect, vi, afterEach } from 'vitest';
import { Room } from '../server/worker';
import { FPK_SHIELD_MS, FPK_REPEAT } from '../src/systems/fpk';

// the same fake Durable Object world as tests/arenaRoom.test.ts; the fallen hero's object gives back its war bag
function world(lost: { gold: number; items: { id: string; qty: number; gear?: Record<string, unknown> }[] }, bagFull = false) {
  const socks: FakeWS[] = [], calls: { path: string; id: string; body: string }[] = [], store = new Map<string, unknown>();
  const state = { getWebSockets: (tag?: string) => socks.filter(w => !w.closed && (!tag || w.att?.id === tag)), acceptWebSocket() {}, waitUntil() {}, storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async (k: string) => store.delete(k), getAlarm: async () => null, setAlarm: async () => undefined } };
  const stat = { pw: 3000, atk: 3000, matk: 3000, def: 100, hp: 6000, crit: 0, iv: 700, cls: 'sword', lv: 50 };
  const env = { PLAYER: { idFromName: (x: string) => x, get: (id: string) => ({ fetch: async (r: Request) => { const u = new URL(r.url); calls.push({ path: u.pathname, id, body: r.method === 'POST' ? await r.text() : '' });
    return new Response(JSON.stringify(u.pathname === '/pvpstat' ? stat : u.pathname === '/pvpdie' ? lost : u.pathname === '/pvpgain' ? (bagFull ? { error: 'bag' } : { ok: true }) : {})); } }) } };
  return { socks, calls, room: new Room(state as never, env as never) };
}
class FakeWS { att: Record<string, unknown> | undefined; out: Record<string, unknown>[] = []; closed = false;
  send(t: string) { this.out.push(JSON.parse(t)); } serializeAttachment(a: Record<string, unknown>) { this.att = JSON.parse(JSON.stringify(a)); } deserializeAttachment() { return this.att; } close() { this.closed = true; }
  got(t: string) { return this.out.filter(m => m.t === t); } }
afterEach(() => { vi.useRealTimers(); });

function setup(w: ReturnType<typeof world>, S: number) {
  const room = 'm900';
  const join = (id: string, at = S - 60000) => { const s = new FakeWS(); s.att = { id, room, name: 'P' + id, n: 0, win: 0, chatT: 0, join: at, bud: 0, budT: S }; w.socks.push(s); return s; };
  const msg = (s: FakeWS, m: Record<string, unknown>) => { s.att!.n = 0; return w.room.webSocketMessage(s as never, JSON.stringify(m)); };
  const pos = (s: FakeWS, x = 500, y = 500) => msg(s, { t: 'p', x, y, d: 0, hp: 100, lv: 50 });
  const fell = async (a: FakeWS, b: FakeWS) => { const n0 = b.got('pkill').length; for (let i = 0; i < 80 && b.got('pkill').length === n0; i++) { vi.setSystemTime(Date.now() + 800); await pos(b, 510, 500); await msg(a, { t: 'pa', to: b.att!.id, k: 'atk' }); } return b.got('pkill').length > n0; };
  return { join, msg, pos, fell };
}

it('🩸 Free PK room: anyone hits anyone, a fall drops the war bag on the ground, the first to reach it takes it', async () => {
  const S = Date.UTC(2026, 11, 1, 14, 0); vi.useFakeTimers(); vi.setSystemTime(S);
  const w = world({ gold: 1234, items: [{ id: 'slime_gel', qty: 2 }, { id: 'slime_gel', qty: 3 }, { id: 'sw_2', qty: 1, gear: { id: 'sw_2', uid: 9, rarity: 2 } }] });
  const { join, msg, pos, fell } = setup(w, S);
  const a = join('A'), b = join('B'), c = join('C');
  for (const s of [a, b, c]) await pos(s);
  expect(await fell(a, b)).toBe(true);
  expect(b.got('pkill').slice(-1)[0]).toMatchObject({ id: 'B', by: 'A', kname: 'PA' });
  expect(w.calls.filter(q => q.path === '/pvpdie').map(q => q.id)).toEqual(['B']);
  expect(c.got('fking').slice(-1)[0]).toMatchObject({ id: 'A', name: 'PA', n: 1 });   // (👑 A holds the throne)
  { const d = join('D'); await pos(d); expect(d.got('fking')[0]).toMatchObject({ id: 'A', n: 1 }); d.closed = true; }   // (told on arrival)
  await w.room.webSocketClose(a as never); expect(c.got('fking').slice(-1)[0]).toMatchObject({ id: '', n: 0 }); a.closed = false;   // (left the map: the throne is empty)
  const drop = c.got('pdrop').slice(-1)[0] as { a: { did: number; x: number; y: number; gold?: number; id?: string; qty?: number }[] };
  expect(drop.a.find(d => d.gold)?.gold).toBe(1234);
  expect(drop.a.filter(d => d.id === 'slime_gel')).toEqual([expect.objectContaining({ qty: 5 })]);   // (one pile)
  expect(drop.a.some(d => d.id === 'sw_2')).toBe(true);
  // B is down: cannot be hit again, cannot strike
  const n0 = a.got('php').length; await msg(b, { t: 'pa', to: 'A', k: 'atk' }); expect(a.got('php').length).toBe(n0);
  // C walks onto the gold: C gets it (into C's own war bag), everyone sees it go; A comes too late
  const g = drop.a.find(d => d.gold)!;
  await pos(c, g.x, g.y); await msg(c, { t: 'ppick', did: g.did });
  const gain = w.calls.filter(q => q.path === '/pvpgain'); expect(gain.map(q => q.id)).toEqual(['C']); expect(JSON.parse(gain[0].body).gold).toBe(1234);
  expect(a.got('pgone').some(m => m.did === g.did)).toBe(true);
  await pos(a, g.x, g.y); await msg(a, { t: 'ppick', did: g.did }); expect(w.calls.filter(q => q.path === '/pvpgain').length).toBe(1);
  // too far away: nothing
  const it2 = drop.a.find(d => d.id === 'sw_2')!; await pos(a, it2.x + 300, it2.y); await msg(a, { t: 'ppick', did: it2.did }); expect(w.calls.filter(q => q.path === '/pvpgain').length).toBe(1);
  await pos(a, it2.x, it2.y); await msg(a, { t: 'ppick', did: it2.did });
  expect(JSON.parse(w.calls.filter(q => q.path === '/pvpgain').slice(-1)[0].body).item).toMatchObject({ id: 'sw_2', gear: { rarity: 2 } });
  // a minute later the rest is gone from everyone's screen
  vi.setSystemTime(Date.now() + 61000); await pos(c);
  const rest = drop.a.filter(d => d.did !== g.did && d.did !== it2.did).map(d => d.did);
  expect(rest.every(did => a.got('pgone').some(m => m.did === did))).toBe(true);
});

it('🛡 just arrived: shielded and cannot strike; the same pair again and again stops dropping loot; a full bag leaves it on the ground', async () => {
  const S = Date.UTC(2026, 11, 1, 15, 0); vi.useFakeTimers(); vi.setSystemTime(S);
  const w = world({ gold: 10, items: [] }, true);
  const { join, msg, pos, fell } = setup(w, S);
  const a = join('A'), n = join('N', S);   // (N has just come in)
  await pos(a); await pos(n, 510, 500);
  await msg(a, { t: 'pa', to: 'N', k: 'atk' }); await msg(n, { t: 'pa', to: 'A', k: 'atk' });
  expect(n.got('php').length + a.got('php').length).toBe(0);
  vi.setSystemTime(S + FPK_SHIELD_MS + 100); await pos(n, 510, 500); await msg(a, { t: 'pa', to: 'N', k: 'atk' }); expect(n.got('php').length).toBe(1);
  // A fells B over and over: after FPK_REPEAT falls, B's bag is no longer taken
  for (let i = 0; i < FPK_REPEAT + 1; i++) {
    const b = join('B', Date.now() - 60000); await pos(b, 510, 500);
    expect(await fell(a, b)).toBe(true);
    b.closed = true; vi.setSystemTime(Date.now() + 7000);
  }
  expect(w.calls.filter(q => q.path === '/pvpdie').length).toBe(FPK_REPEAT);
  // a full bag: the gold stays on the ground for someone else
  const d = (a.got('pdrop').slice(-1)[0] as { a: { did: number; x: number; y: number }[] }).a[0];
  await pos(a, d.x, d.y); await msg(a, { t: 'ppick', did: d.did });
  expect(a.got('pgone').some(m => m.did === d.did)).toBe(false);
});

it('🏹 a fast archer: every shot at its own speed lands, a skill right after a swing too, and a target a step past the screen reach still counts', async () => {
  const S = Date.UTC(2026, 11, 1, 16, 0); vi.useFakeTimers(); vi.setSystemTime(S);
  const w = world({ gold: 0, items: [] });
  const fast = { pw: 3000, atk: 500, matk: 500, def: 100, hp: 600000, crit: 0, iv: 320, cls: 'archer', lv: 50 };
  (w.room as unknown as { env: { PLAYER: { get: (id: string) => { fetch: (r: Request) => Promise<Response> } } } }).env.PLAYER.get = () => ({ fetch: async (r: Request) => new Response(JSON.stringify(new URL(r.url).pathname === '/pvpstat' ? fast : {})) });
  const { join, msg, pos } = setup(w, S);
  const a = join('A'), b = join('B');
  await pos(a, 500, 500); await pos(b, 700, 500);   // (200 px: past the 170 a bow reaches on screen — the target was shown 330 ms behind)
  for (let i = 0; i < 10; i++) { vi.setSystemTime(S + i * 320); await pos(b, 700, 500); await msg(a, { t: 'pa', to: 'B', k: 'atk' }); }
  expect(b.got('php').length).toBe(10);
  vi.setSystemTime(Date.now() + 20); await msg(a, { t: 'pa', to: 'B', k: 'sk' });
  expect(b.got('php').length).toBe(11);
});
