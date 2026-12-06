import { it, expect, vi } from 'vitest';
// 🗼 (llSJllSJ 30 Nov) a monster that appears while the connection is down is told to the server once it is back
const sent: { name: string; args: { list: { sid: number }[] } }[] = [];
const link = { online: false, send: (name: string, args: unknown) => { sent.push({ name, args: args as never }); return Promise.resolve({ r: { list: [] }, own: {} }); } };
vi.mock('../src/net/play', () => ({ play: link }));
vi.mock('../src/net/cloud', () => ({ isAdmin: () => false }));
const ev = vi.hoisted(() => { const on = new Map<string, ((...a: unknown[]) => void)[]>(); const st = { s: null as unknown };
  return { st, bus: { on: (k: string, f: (...a: unknown[]) => void) => { on.set(k, [...(on.get(k) ?? []), f]); }, off: () => {}, emit: (k: string, ...a: unknown[]) => { for (const f of on.get(k) ?? []) f(...a); } } }; });
vi.mock('../src/core/events', () => ({ S: () => ev.st.s, bus: ev.bus, EV: { TOAST: 'toast', STATE_CHANGED: 'st' }, runtime: { get state() { return ev.st.s; } } }));
it('spawn notes made offline wait, then go out on net:ready', async () => {
  const { newGameState } = await import('../src/core/state');
  ev.st.s = newGameState(); const bus = ev.bus;
  const { spawnNote, flushSpawns } = await import('../src/net/client');
  spawnNote({ key: 'slime', boss: false }); spawnNote({ key: 'slime', boss: false });
  flushSpawns(); expect(sent.length).toBe(0);   // (still offline: kept, not dropped)
  link.online = true; bus.emit('net:ready');
  expect(sent.length).toBe(1); expect(sent[0].name).toBe('spawns'); expect(sent[0].args.list.length).toBe(2);
  bus.emit('net:ready'); expect(sent.length).toBe(1);   // (nothing left to send)
});
