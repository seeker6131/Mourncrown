import { it, expect, vi, afterEach } from 'vitest';
import { Room } from '../server/worker';

// 👻 (director 6 Dec: "a hero seen in 2 maps") a socket that went silent (Wi-Fi ⇄ 4G, a game in the background) is dropped
//  from the map room, so the others stop seeing a frozen hero and newcomers are never shown one.
class FakeWS { att: Record<string, unknown> | undefined; out: Record<string, unknown>[] = []; closed = false; pong = 0;
  send(t: string) { this.out.push(JSON.parse(t)); } serializeAttachment(a: Record<string, unknown>) { this.att = JSON.parse(JSON.stringify(a)); } deserializeAttachment() { return this.att; } close() { this.closed = true; }
  got(t: string) { return this.out.filter(m => m.t === t); } }
function world() {
  const socks: FakeWS[] = [], store = new Map<string, unknown>();
  const state = { getWebSockets: (tag?: string) => socks.filter(w => !w.closed && (!tag || w.att?.id === tag)), acceptWebSocket() {}, waitUntil() {},
    getWebSocketAutoResponseTimestamp: (w: FakeWS) => (w.pong ? new Date(w.pong) : null),
    storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => { store.set(k, v); }, delete: async () => true, getAlarm: async () => null, setAlarm: async () => undefined } };
  const env = { PLAYER: { idFromName: (x: string) => x, get: () => ({ fetch: async () => new Response('{}') }) }, DB: { prepare: () => ({ bind: () => ({ first: async () => null, all: async () => ({ results: [] }), run: async () => ({}) }) }) } };
  return { socks, room: new Room(state as never, env as never) };
}
afterEach(() => { vi.useRealTimers(); });

it('👻 a hero whose game went silent is dropped from the map; one that only pings stays', async () => {
  const S = Date.UTC(2026, 11, 6, 10, 0); vi.useFakeTimers(); vi.setSystemTime(S);
  const w = world(), room = 'm1';
  const join = (id: string) => { const s = new FakeWS(); s.att = { id, room, name: 'P' + id, n: 0, win: 0, chatT: 0, join: S, bud: 0, budT: S }; w.socks.push(s); return s; };
  const pos = (s: FakeWS) => { s.att!.n = 0; return w.room.webSocketMessage(s as never, JSON.stringify({ t: 'c', text: 'hi' })); };
  const a = join('A'), ghost = join('G'), quiet = join('Q');
  for (const s of [a, ghost, quiet]) await pos(s);
  // 2 minutes on: A keeps playing, Q only pings (Cloudflare answers), G is gone without a goodbye
  for (let t = 15000; t <= 120000; t += 15000) { vi.setSystemTime(S + t); quiet.pong = S + t; await pos(a); }
  expect(ghost.closed).toBe(true);
  expect(a.got('bye').map(m => m.id)).toContain('G');
  expect(quiet.closed).toBe(false);
  expect(a.closed).toBe(false);
});
