import { it, expect, vi, afterEach } from 'vitest';
import { Room } from '../server/worker';

// (player ผัดไข่เค็ม 2 Dec) a shared map's kill pay reaches the player's server object within 0.25 s, the kills of one area
//  skill together in one call; ten waiting go at once
afterEach(() => { vi.useRealTimers(); });
it('💨 the Fallen Heaven pays a kill within 0.25 s, kills close together in one call', async () => {
  vi.useFakeTimers();
  const calls: { id: string; n: number }[] = [];
  const env = { PLAYER: { idFromName: (x: string) => x, get: (id: string) => ({ fetch: async (r: Request) => { calls.push({ id, n: (JSON.parse(await r.text()) as { list: unknown[] }).list.length }); return new Response('{}'); } }) } };
  const state = { getWebSockets: () => [], acceptWebSocket() {}, waitUntil() {}, storage: { get: async () => undefined, put: async () => undefined, delete: async () => true, getAlarm: async () => null, setAlarm: async () => undefined } };
  const room = new Room(state as never, env as never);
  room.queuePay('A', { sid: 1 }); room.queuePay('A', { sid: 2 }); room.queuePay('B', { sid: 2 });
  await vi.advanceTimersByTimeAsync(100); expect(calls.length).toBe(0);   // (still gathering the same blast)
  await vi.advanceTimersByTimeAsync(200);
  expect(calls).toEqual(expect.arrayContaining([{ id: 'A', n: 2 }, { id: 'B', n: 1 }])); expect(calls.length).toBe(2);
  for (let i = 0; i < 10; i++) room.queuePay('C', { sid: 10 + i });
  await vi.advanceTimersByTimeAsync(0); expect(calls.slice(-1)[0]).toEqual({ id: 'C', n: 10 });   // (ten waiting: at once)
  await vi.advanceTimersByTimeAsync(1000); expect(calls.length).toBe(3);   // (nothing left: no empty call)
});
